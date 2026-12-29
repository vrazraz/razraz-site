(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const disk = $("#disk"), ring = $("#segments"), hub = $("#hub");
  const labels = $("#labels"), leads = $("#leaders");
  const prefers = window.matchMedia("(prefers-reduced-motion: reduce)");
  const radians = a => a * Math.PI / 180;
  const xy = (r, a) => [r * Math.sin(radians(a)), -r * Math.cos(radians(a))].map(n => +n.toFixed(3));
  const size = n => (n >= 1 ? +n.toFixed(1) : Math.round(n*1024)).toLocaleString("ru-RU") + (n >= 1 ? " ГБ" : " МБ");
  const svg = (name, props) => {
    const el=document.createElementNS("http://www.w3.org/2000/svg",name);
    for(const k in props) el.setAttribute(k,props[k]);
    return el;
  };
  // Circular sides and four tangent-like corners, with a fixed gap in screen units.
  function sector(a,b,r,R,round=4.8) {
    const pad = Math.min(1.5,(b-a)*radians(1)*r*.087);
    const bend = Math.min(round,(r*radians(b-a)-pad*2)*.27,(R-r)*.35);
    const k=180/Math.PI;
    const p=a+pad*k/r,q=b-pad*k/r,u=a+pad*k/R,v=b-pad*k/R;
    const s=bend*k/r,t=bend*k/R;
    return [
      'M',xy(r,p+s),'Q',xy(r,p),xy(r+bend,p),'L',xy(R-bend,u),'Q',xy(R,u),xy(R,u+t),
      'A',R,R,0,+(v-u-2*t>180),1,xy(R,v-t),'Q',xy(R,v),xy(R-bend,v),
      'L',xy(r+bend,q),'Q',xy(r,q),xy(r,q-s),'A',r,r,0,+(q-p-2*s>180),0,xy(r,p+s),'Z'
    ].join(" ");
  }
  let seed=599;
  const rand = () => (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  // Demo hierarchy. Child sizes add up to their parent's size at every level.
  const categories = [
    ["Видео",208,12,["Съёмки","Фильмы","Клипы","Записи","Монтаж"],"mp4"],
    ["Загрузки",94,36,["Образы","Дистрибутивы","Архивы","Обновления"],"zip"],
    ["Музыка",72,92,["Альбомы","Концерты","Подкасты","Записи"],"flac"],
    ["Фото",119,166,["Путешествия","Камера","Студия","Семья","Панорамы"],"raw"],
    ["Проекты",152,218,["Дизайн","Приложения","Игры","Макеты"],"psd"],
    ["Приложения",53,251,["Разработка","Графика","Звук"],"dat"],
    ["Архив",40,274,["Работа","Резервные копии","Снимки"],"zip"],
    ["Документы",28,309,["Книги","Библиотека","Отчёты"],"pdf"],
    ["Другое",14,337,["Кэш","Временные"],"tmp"]
  ];
  const root={name:"Диск E",size:780,children:[],id:0};
  let id=0;
  function build(parent,names,depth,hue,ext,values) {
    let weights=names.map(()=>.36+rand()**1.4*1.35).sort((a,b)=>b-a);
    const total=weights.reduce((a,b)=>a+b,0);
    names.forEach((name,i) => {
      let amount=values?values[i]:parent.size*weights[i]/total;
      const h=hue+(rand()-.5)*(depth===2?21:16);
      const node={id:++id,name,size:amount,parent,children:[],hue:h,sat:78+rand()*20,light:[0,55,58,62,64,66,72,75][depth]+rand()*13-6};
      if(h>135 && h<185) node.light-=10;
      parent.children.push(node);
      const pool=[[],[],["2026","2025","2024","2023","2022"],["Лето","Осень","Зима","Весна"],["Июнь","Июль","Август"],["Исходники","Экспорт","Отбор"]][depth];
      const chance=[1,1,.88,.62,.48,.24][depth];
      if(depth<6 && amount>3.85 && rand()<chance) {
        const count=amount<14 ? (rand()<.48?1:2) : Math.min(pool.length,2+Math.floor(rand()*1.86));
        build(node,pool.slice(0,count),depth+1,h,ext);
      } else {
        node.name=depth>2?parent.name+"-"+String(i+1).padStart(2,"0")+"."+ext:name;
      }
    });
  }
  for(const [name,amount,hue,names,extension] of categories) {
    const item={id:++id,name,size:amount,parent:root,children:[],hue,sat:94,light:hue===166?40:hue===92?47:55};
    root.children.push(item);
    build(item,names,2,hue,extension,name==="Видео"?[81,59,35,20,13]:null);
  }
  function paint(n){return 'hsl('+n.hue+' '+n.sat+'% '+n.light+'%)'}
  const guide=$("#guide");
  [295,315].forEach((r,i)=>guide.appendChild(svg("circle",{cx:0,cy:0,r,opacity:i ? .6 : .48,"stroke-dasharray":i?"2 5":""})));
  for(let a=0;a<360;a+=3){
    const [x1,y1]=xy(295,a), [x2,y2]=xy(a%30?299:305,a);
    guide.appendChild(svg("line",{x1,y1,x2,y2,opacity:a%30 ? .62 : 1}));
  }
  let focus=root, highlighted=null, pin=null, elements=[], index=-1, removal;
  let solid=null;
  const points=new Map();
  try {
    solid=window.createDiskScene?.({
      disk,guide,hub,prefers,select:mark,leave:scheduleReset,enter:open,orient:placeLabels,updatePoint,
      onLost(){solid=null;render(false)}
    });
  } catch(error) {
    console.warn("3D unavailable, using SVG",error);
  }
  function describe(node) {
    const item=node||focus, isRoot=item===root, back=focus!==root && !node;
    $("#nodeName").textContent=item.name;
    $("#nodeSize").textContent=size(item.size);
    const share = n=>(100*n.size/(node?focus.size:focus.parent.size)).toLocaleString("ru-RU",{maximumFractionDigits:1})+" %";
    $("#nodeNote").textContent=isRoot?"из 931 ГБ":back?"Назад":share(item);
    hub.querySelector("use").setAttribute("href",back?"#back":isRoot?"#drive":item.children.length?"#folder":"#file");
    hub.style.color=node?paint(node):"";
    if(!prefers.matches) gsap.fromTo(hub.children,{opacity:.5,y:3},{opacity:1,y:0,overwrite:true,duration:.19,ease:"power2.out"});
  }
  function mark(node) {
    clearTimeout(removal);
    if(highlighted===node)return;
    highlighted=node;
    for(const [folder,p] of points){
      p.point.classList.toggle("active",folder===node);
      p.tag.classList.toggle("active",folder===node);
    }
    if(solid)solid.emphasis(node);
    else markFlat(node);
    describe(node);
    $("#status").textContent=(node||focus).name+" "+size((node||focus).size);
  }
  function markFlat(node){
    ring.classList.toggle("is-over",!!node);
    for(const item of elements) {
      const active=item.node===node;
      let branch=false;
      for(let v=item.node;node&&v!==focus;v=v.parent)if(v===node){branch=true;break}
      const was=item.path.classList.contains("picked");
      item.path.classList.toggle("on",branch);
      item.path.classList.toggle("picked",active);
      if(was!==active) {
        const [x,y]=xy(active?7:0,item.mid);
        if(prefers.matches) item.path.setAttribute("transform","translate("+x+" "+y+")");
        else gsap.to(item.path,{duration:.28,x,y,ease:"power3.out",overwrite:"auto"});
      }
    }
  }
  function scheduleReset(){clearTimeout(removal);removal=setTimeout(()=>mark(pin),90)}
  // Reconnect the guide lines after a font load or layout change.
  function connectLabels(){
    if(!labels.childElementCount)return;
    const area=labels.getBoundingClientRect(), scale=640/area.width;
    for(const [node,p] of points){
      const rect=p.tag.getBoundingClientRect();
      const side=rect.left>area.left+area.width/2 ? 1 : -1;
      const tx=((side>0?rect.left:rect.right)-area.left)*scale-320;
      const ty=(rect.top+rect.height/2-area.top)*scale-320;
      Object.assign(p,{side,tx,ty});
      updatePoint(node,p.x,p.y);
    }
  }
  function updatePoint(node,x,y){
    const p=points.get(node);
    if(!p)return;
    const {side,tx,ty,point,leader}=p;
    p.x=x;p.y=y;
    point.setAttribute("cx",x);
    point.setAttribute("cy",y);
    const bend=side*(tx-x)>26?tx-side*25:x;
    leader.setAttribute("d","M "+x+" "+y+" L "+bend+" "+ty+" H "+(tx+side*10));
  }
  new ResizeObserver(connectLabels).observe(labels);
  document.fonts.ready.then(connectLabels);
  function placeLabels(){
    gsap.killTweensOf([...labels.children,leads]);
    points.clear();
    labels.replaceChildren();
    leads.replaceChildren();
    if(focus!==root)return;
    const anchors=solid?solid.anchors():[
      [root.children[0],...xy(188,43)],
      [root.children[4],...xy(164,239)]
    ];
    label(75,14,...anchors[0]);
    label(23,84,...anchors[1]);
    connectLabels();
    leads.style.opacity="1";
  }
  function label(left,top,node,x,y) {
    const tag=document.createElement("button");
    tag.className="tag";
    tag.style.cssText="--swatch:"+paint(node)+";left:"+left+"%;top:"+top+"%;transform:translate("+(left<50?"-100%":"0")+",-50%)";
    tag.innerHTML="<i></i>"+node.name+"<span>"+size(node.size)+"</span>";
    tag.addEventListener("pointermove",ev=>{if(ev.pointerType==="mouse")mark(node)});
    tag.addEventListener("pointerleave",scheduleReset);
    tag.addEventListener("focus",()=>mark(node));tag.addEventListener("blur",scheduleReset);
    tag.addEventListener("click",()=>open(node));
    labels.append(tag);
    const leader=svg("path",{});
    const point=svg("circle",{cx:x,cy:y,r:5,fill:paint(node),stroke:"var(--surface)","stroke-width":2.5});
    points.set(node,{tag,leader,point,x,y});
    leads.append(leader,point);
  }
  function updateHubLabel() {
    hub.setAttribute("aria-label",pin?"Снять выделение":focus===root?"Открыть папку Видео":"Вернуться в "+focus.parent.name);
  }
  function open(node) {
    if(!node.children.length){
      pin=pin===node?null:node;mark(pin);updateHubLabel();return;
    }
    focus=node;render(false);
  }
  function back(){
    if(pin){pin=null;mark(null);updateHubLabel();return}
    if(focus.parent){focus=focus.parent;render(false)}
  }
  function render(initial) {
    clearTimeout(removal);
    const restoreFocus=$("#demo").contains(document.activeElement);
    gsap.killTweensOf([...ring.children,...labels.children,leads]);
    elements=[];pin=null;highlighted=null;index=-1;
    ring.replaceChildren();
    ring.classList.remove("is-over");
    const depth=n=>n.children.length?1+Math.max(...n.children.map(depth)):0;
    const bands=depth(focus);
    // Use the available radius even after drilling down to a small folder.
    const radii=focus===root?[94,139,178,211,239,264,285]:Array.from({length:bands+1},(_,i)=>94+186*(i/bands)**.83);
    function layout(parent,start,end,level){
      let a=start;
      for(const n of parent.children){
        const b=a+(end-start)*n.size/parent.size, mid=(a+b)/2;
        const inner=radii[level],outer=radii[level+1]-3.2;
        elements.push({node:n,mid,level,a,b,inner,outer});
        if(n.children.length)layout(n,a,b,level+1);
        a=b;
      }
    }
    layout(focus,0,360,0);
    if(solid) {
      try { solid.build(elements,initial) }
      catch(error){
        console.warn("Falling back to SVG",error);
        solid.dispose();
        solid=null;
      }
    }
    if(!solid){
      for(const item of elements){
        const {node:n,a,b,inner,outer,level}=item;
        const path=svg("path",{d:sector(a,b,inner,outer,Math.max(2.5,6-level*.72)),fill:paint(n),"data-id":n.id,"aria-label":n.name+" "+size(n.size),role:"button"});
        item.path=path;
        ring.appendChild(path);
        path.addEventListener("pointermove",e=>{if(e.pointerType==="mouse")mark(n)});
        path.addEventListener("pointerleave",scheduleReset);
        path.addEventListener("click",()=>open(n));
      }
    }
    placeLabels();
    updateHubLabel();describe(null);
    $("#status").textContent=focus.name+" "+size(focus.size);
    disk.setAttribute("aria-label",focus.name+" — "+focus.children.map(n=>n.name+" "+size(n.size)).join(", "));
    if(restoreFocus) disk.focus({preventScroll:true});
    if(prefers.matches){leads.style.opacity="1";return}
    const introTime=initial ? .72 : .46;
    if(!solid)elements.forEach(({path,level,mid})=>{
      const delay=(level*.058+mid/870)*(initial?1:.38);
      gsap.fromTo(path,{opacity:0,scale:initial ? .68 : .74,rotation:initial?-33:-14,svgOrigin:"0 0"},{opacity:1,scale:1,rotation:0,ease:"power3.out",duration:introTime,delay,clearProps:"opacity"});
    });
    if(!labels.childElementCount)return;
    gsap.fromTo(leads,{opacity:0},{opacity:1,delay:initial?1:.47,duration:.25});
    gsap.fromTo(labels.children,{opacity:0},{opacity:1,delay:initial?1.04:.53,stagger:.09,duration:.42,ease:"power3.out"});
  }
  hub.addEventListener("click",()=>focus===root&&!pin?open(root.children[0]):back());
  disk.addEventListener("keydown",event=>{
    if(["ArrowRight","ArrowLeft","ArrowUp","ArrowDown","Enter"," "].includes(event.key)){
      event.preventDefault();
      if(["Enter"," "].includes(event.key))return open(focus.children[Math.max(0,index)]);
      const delta=["ArrowRight","ArrowDown"].includes(event.key)?1:-1;
      index=(index<0?(delta===1?0:focus.children.length-1):(index+delta+focus.children.length)%focus.children.length);
      mark(focus.children[index]);
    }
  });
  disk.addEventListener('blur',scheduleReset);
  $("#demo").addEventListener("keydown",event=>{if(event.key==="Escape"){event.preventDefault();back()}});
  render(true);
})();
