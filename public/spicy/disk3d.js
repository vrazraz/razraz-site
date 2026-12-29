(() => {
  "use strict";
  const T = window.THREE;
  const rad = a => a * Math.PI / 180;
  const clamp = (x,a,b) => Math.max(a,Math.min(b,x));

  // A sector is an annular wedge. Leave a constant gap between adjacent walls
  // and round the corners in the plane before beveling the top and bottom.
  function wedge({a,b,inner,outer,level},height) {
    const r=inner, R=outer, arc=rad(b-a), width=arc*r;
    const gap=Math.min(2.05,width*.13);
    const round=Math.min(4.3-level*.46,(width-2*gap)*.27,(R-r)*.22);
    const bevel=Math.min(1.05,gap*.55,round*.55);
    const start=rad(a),end=rad(b);
    const p=start+gap/r, q=end-gap/r, u=start+gap/R, v=end-gap/R;
    const s=round/r,t=round/R;
    const at=(radius,angle)=>[radius*Math.sin(angle),radius*Math.cos(angle)];
    const shape=new T.Shape();
    const arcTo=(radius,from,to)=>{
      const steps=Math.max(2,Math.ceil(Math.abs(to-from)*radius/7));
      for(let j=1;j<=steps;j++) shape.lineTo(...at(radius,from+(to-from)*j/steps));
    };
    shape.moveTo(...at(r,p+s));
    shape.quadraticCurveTo(...at(r,p),...at(r+round,p));
    shape.lineTo(...at(R-round,u));
    shape.quadraticCurveTo(...at(R,u),...at(R,u+t));
    arcTo(R,u+t,v-t);
    shape.quadraticCurveTo(...at(R,v),...at(R-round,v));
    shape.lineTo(...at(r+round,q));
    shape.quadraticCurveTo(...at(r,q),...at(r,q-s));
    arcTo(r,q-s,p+s);
    shape.closePath();
    return new T.ExtrudeGeometry(shape,{
      depth:height,curveSegments:3,steps:1,bevelEnabled:true,
      bevelThickness:bevel*1.35,bevelSize:bevel,bevelSegments:2
    });
  }

  // Directional studio light, soft edge reflections and contact shading along
  // the walls. The category colour stays readable on both themes.
  const vertexShader = [
    "varying vec3 vNormal; varying vec3 vLocal; varying vec3 vView; varying float wallHeight;",
    "void main(){",
    "  vNormal=normalize(normalMatrix*normal);",
    "  vLocal=normal;",
    "  wallHeight=position.z;",
    "  vec4 pos=modelViewMatrix*vec4(position,1.0);",
    "  vView=pos.xyz;",
    "  gl_Position=projectionMatrix*pos;",
    "}"
  ].join("\n");
  const fragmentShader = [
    "uniform vec3 pigment; uniform float emphasis; uniform float depth;",
    "varying vec3 vNormal; varying vec3 vLocal; varying vec3 vView; varying float wallHeight;",
    "void main(){",
    "  vec3 n=normalize(vNormal);",
    "  vec3 key=normalize(vec3(-.55,.78,.82));",
    "  float diffuse=max(dot(n,key),0.0);",
    "  float cap=smoothstep(.05,1.0,vLocal.z);",
    "  float grad=clamp(.52+(vView.y-vView.x*.48)*.0015,0.0,1.0);",
    "  float rim=pow(max(dot(n,normalize(key+vec3(0.,0.,1.))),0.0),24.);",
    "  float stripe=pow(max(dot(n,normalize(vec3(.69,-.21,.68))),0.),10.);",
    "  vec3 tint=pigment*mix(.31+.43*diffuse,.78+.24*grad+.12*diffuse,cap);",
    "  tint+=vec3(.98,1.,1.)*(rim*.28+stripe*.115+.036*cap*grad);",
    "  float h=clamp(wallHeight/depth,0.0,1.0);",
    "  float bevel=4.*cap*(1.-cap);",
    "  tint*=.49+.51*smoothstep(.0,1.,h);",
    "  tint+=vec3(.13*bevel*(.36+.64*diffuse));",
    "  float saturation=.55+.57*smoothstep(.0,.75,emphasis)+.26*min(0.,emphasis);",
    "  vec3 grey=vec3(dot(tint,vec3(.26,.57,.17)));",
    "  tint=max(vec3(.0),mix(grey,tint,saturation));",
    "  tint*=.85+.23*max(0.,emphasis)+.36*min(0.,emphasis);",
    "  gl_FragColor=vec4(tint,1.);",
    "  #include <colorspace_fragment>",
    "}"
  ].join("\n");

  window.createDiskScene = function({disk,guide,hub,prefers,select,leave,enter,orient,updatePoint,onLost}) {
    if(!T) return null;
    const canvas=document.createElement("canvas");
    const gl=canvas.getContext("webgl2",{alpha:true,antialias:true,powerPreference:"low-power"});
    if(!gl) return null;
    const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
    renderer.setClearColor(0,0);
    const map=disk.parentElement;
    const scene=new T.Scene(), camera=new T.OrthographicCamera(-320,320,320,-320,1,2000);
    camera.position.z=950;
    camera.updateMatrixWorld();
    // Roll the whole object slightly. Pitch and turntable rotation are independent.
    const stand=new T.Group(), table=new T.Group();
    scene.add(stand);
    stand.add(table);
    stand.rotation.z=rad(7);
    stand.scale.setScalar(1.058);
    const ray=new T.Raycaster(),pointer=new T.Vector2();
    const meshes=[];
    let pitch=36, turn=0, drag=null, hovered=null;
    let frame=0, active=true, entrance=null;
    const bottom=-30;
    canvas.setAttribute("aria-hidden","true");
    disk.append(canvas);
    map.classList.add("solid");

    function draw(){
      frame=0;
      if(!active || document.hidden)return;
      renderer.render(scene,camera);
    }
    function requestDraw(){
      if(active && !frame) frame=requestAnimationFrame(draw);
    }
    function resize(){
      const size=Math.round(disk.clientWidth*Math.min(2.25,Math.max(1.65,devicePixelRatio)));
      if(size && canvas.width!==size){
        renderer.setSize(size,size,false);
        requestDraw();
      }
    }
    const resizeObserver=new ResizeObserver(resize);
    resizeObserver.observe(disk);
    resize();
    function visibility(){if(!document.hidden) requestDraw()}
    document.addEventListener("visibilitychange",visibility);

    // Screen coordinates in the same 640-unit frame as the vector callouts.
    function project(x,y,z){
      const v=new T.Vector3(x,y,z).applyMatrix4(table.matrixWorld);
      return [v.x,-v.y];
    }
    function applyView(){
      table.rotation.set(-rad(pitch),0,rad(turn),"XYZ");
      stand.updateMatrixWorld(true);
      const [ox,oy]=project(0,0,bottom-4);
      const [xx,xy]=project(1,0,bottom-4), [yx,yy]=project(0,-1,bottom-4);
      guide.setAttribute("transform","matrix("+[xx-ox,xy-oy,yx-ox,yy-oy,ox,oy].join(" ")+")");
      const [cx,cy]=project(0,0,38);
      hub.style.left=(50+cx/6.4)+"%";
      hub.style.top=(50+cy/6.4)+"%";
      hub.style.height=(30.3*Math.cos(rad(pitch))+.65)+"cqi";
      requestDraw();
    }
    function clear(){
      if(entrance)entrance.kill();
      for(const mesh of meshes){
        gsap.killTweensOf(mesh.userData);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      table.clear();
      meshes.length=0;
      hovered=null;
    }
    function build(items,initial){
      clear();
      turn=0;
      pitch=36;
      applyView();
      for(const item of items){
        const {node,level,mid}=item;
        const h=([64,53,44,36,29,24][level] || 22)
          +Math.sin(node.id*9.37)*3.8+Math.min(6,Math.sqrt(node.size)*.58);
        const material=new T.ShaderMaterial({
          uniforms:{
            pigment:{value:new T.Color().setHSL(node.hue/360,node.sat/100,node.light/100,T.SRGBColorSpace)},
            emphasis:{value:0},depth:{value:h}
          },
          vertexShader,fragmentShader
        });
        const mesh=new T.Mesh(wedge(item,h),material);
        mesh.userData={item,h,lift:0,emphasis:0,delay:level*.058+mid/1060};
        mesh.position.z=bottom;
        mesh.geometry.computeBoundingSphere();
        table.add(mesh);
        meshes.push(mesh);
      }
      if(prefers.matches){
        requestDraw();
        return;
      }
      const timer={value:0};
      function assemble(){
        for(const mesh of meshes){
          const d=mesh.userData;
          const t=clamp((timer.value-d.delay)/.77,0,1);
          const ease=1-(1-t)**3;
          mesh.visible=t>0;
          mesh.rotation.z=(1-ease)*rad(initial?24:11);
          mesh.scale.set(.78+.22*ease,.78+.22*ease,.04+.96*ease);
        }
        requestDraw();
      }
      assemble();
      entrance=gsap.to(timer,{value:1.43,duration:initial?1.29:.61,ease:"none",onUpdate:assemble});
    }
    function emphasis(node){
      for(const mesh of meshes){
        const d=mesh.userData;
        let related=false;
        for(let p=d.item.node;node&&p;p=p.parent){
          if(node===p){related=true;break}
        }
        const chosen=node===d.item.node;
        const lift=chosen?22:related?7:0;
        const amount=!node?0:chosen ? 1 : related ? .51 : -1;
        if(d.target===amount)continue;
        d.target=amount;
        function update(){
          mesh.position.z=bottom+d.lift;
          mesh.material.uniforms.emphasis.value=d.emphasis;
          if(d.anchor && !drag)updatePoint(d.item.node,...project(...d.anchor,bottom+d.h+d.lift+1.5));
          requestDraw();
        }
        if(prefers.matches){
          gsap.killTweensOf(d);
          d.lift=lift; d.emphasis=amount;
          update();
        } else gsap.to(d,{lift,emphasis:amount,duration:.26,ease:"power3.out",overwrite:true,onUpdate:update});
      }
    }
    // Return two visible top-level folders in opposite quadrants after a turn.
    function anchors(){
      for(const mesh of meshes)mesh.userData.anchor=null;
      return [45,239].map(direction=>{
        const theta=((direction+turn)%360+360)%360;
        const mesh=meshes.find(m=>{
          const d=m.userData.item;
          return d.level===0 && theta>=d.a && theta<d.b;
        });
        const {item,h}=mesh.userData;
        const angle=rad(clamp(theta,item.a+(item.b-item.a)*.23,item.b-(item.b-item.a)*.23));
        const r=(item.inner+item.outer)*.5;
        mesh.userData.anchor=[r*Math.sin(angle),r*Math.cos(angle)];
        return [item.node,...project(...mesh.userData.anchor,bottom+h+mesh.userData.lift+1.5)];
      });
    }
    function hit(e) {
      const box=canvas.getBoundingClientRect();
      pointer.set(2*(e.clientX-box.left)/box.width-1,1-2*(e.clientY-box.top)/box.height);
      ray.setFromCamera(pointer,camera);
      return ray.intersectObjects(meshes,false).find(hit=>hit.object.visible)?.object.userData.item.node;
    }
    function resetHover(){
      hovered=null;
      canvas.style.cursor="";
      leave();
    }
    canvas.addEventListener("pointerdown",e=>{
      if(e.button!==0||!e.isPrimary)return;
      disk.focus({preventScroll:true});
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:turn,pitch,clicked:hit(e),moving:false};
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove",e=>{
      if(!e.isPrimary)return;
      if(drag){
        const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
        if(!drag.moving && Math.hypot(dx,dy)<6)return;
        if(!drag.moving){
          drag.moving=true;
          resetHover();
          map.classList.add("dragging");
        }
        turn=drag.angle+dx*220/disk.clientWidth;
        if(e.pointerType!=="touch")pitch=clamp(drag.pitch+dy*100/disk.clientHeight,22,48);
        applyView();
        return;
      }
      if(e.pointerType==="touch")return;
      const node=hit(e);
      if(!node){if(hovered)resetHover();return}
      if(node!==hovered){
        hovered=node;
        canvas.style.cursor="pointer";
        select(node);
      }
    });
    function finish(e){
      if(!drag || drag.id!==e.pointerId)return;
      const {moving,clicked}=drag;
      drag=null;
      map.classList.remove("dragging");
      if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
      if(moving) orient();
      else if(e.type==="pointerup" && clicked){
        hovered=null;
        canvas.style.cursor="";
        enter(clicked);
      }
    }
    for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,finish);
    canvas.addEventListener("pointerleave",()=>{if(!drag)resetHover()});
    function dispose(){
      active=false;
      clear();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange",visibility);
      cancelAnimationFrame(frame);
      renderer.dispose();
      canvas.remove();
      guide.removeAttribute("transform");
      map.classList.remove("solid","dragging");
      for(const key of ["left","top","height"])hub.style.removeProperty(key);
    }
    canvas.addEventListener("webglcontextlost",()=>{dispose();onLost()},{once:true});
    return {build,emphasis,anchors,dispose};
  };
})();
