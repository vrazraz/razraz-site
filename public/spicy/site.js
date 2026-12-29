(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const back=$(".portfolio-back");
  if(new URLSearchParams(location.search).get("from")==="page")back.href="../#/page/pet-projects";
  try{
    if(localStorage.getItem("lang")==="en"){
      back.lang="en";
      back.title=back.querySelector("span").textContent="Side projects";
    }
  }catch{}
  const root=document.documentElement, menu=$("#menu"), nav=$("#nav"), theme=$("#theme");
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const movie=$("#movie"),video=movie.querySelector("video");
  let mode = root.dataset.theme || "light", current=0, serial=0;
  const shots=["drive","chart","inside"];
  const descriptions=["Выбор диска в Spicy","Размер и доля папки «Видео» при наведении","Действия с папкой в Spicy"];
  const motion=()=>!reduced.matches;
  function showShot(index){
    const host=$("#shots"), next= new Image(), request=++serial;
    next.alt=descriptions[index];
    next.width=1440;next.height=995;
    next.onload=()=>{
      if(serial!==request)return;
      host.querySelectorAll("img:not(:last-child)").forEach(el=>el.remove());
      const prev=host.lastElementChild;
      host.appendChild(next);
      if(motion()){
        gsap.fromTo(next,{opacity:.04,scale:1.045,clipPath:"circle(12% at 50% 50%)"},{opacity:1,scale:1,clipPath:"circle(80% at 50% 50%)",duration:.51,ease:"power3.out",clearProps:"all",onComplete:()=>prev?.remove()});
      }else prev?.remove();
    };
    next.src="assets/"+shots[index]+"-"+mode+".webp";
  }
  function applyTheme(){
    theme.querySelector("use").setAttribute("href",mode==="dark"?"#sun":"#moon");
    theme.title=mode==="dark"?"Включить светлую тему":"Включить тёмную тему";
    theme.setAttribute("aria-label",theme.title);
    $('meta[name="theme-color"]').setAttribute("content",mode==="dark"?"#0c0c0e":"#ffffff");
    root.dataset.theme=mode;
  }
  applyTheme();
  if(mode==="dark")showShot(0);
  theme.addEventListener("click",()=>{
    mode=mode==="dark"?"light":"dark";
    try{localStorage.setItem("spicy-theme",mode)}catch(e){}
    const update=()=>{applyTheme();showShot(current)};
    if(document.startViewTransition&&motion()){
      const box=theme.getBoundingClientRect();
      const x=box.left+box.width/2, y=box.top+box.height/2;
      const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
      const trans=document.startViewTransition(update);
      trans.ready.then(()=>root.animate({clipPath:["circle(0px at "+x+"px "+y+"px)","circle("+radius+"px at "+x+"px "+y+"px)"]},{duration:550,easing:"cubic-bezier(.2,.64,.25,1)",pseudoElement:"::view-transition-new(root)"})).catch(()=>{});
    }else update();
  });
  const toggleMenu=open=>{
    menu.setAttribute("aria-expanded",String(open));
    menu.setAttribute("aria-label",open?"Закрыть меню":"Открыть меню");
    nav.classList.toggle("is-open",open);
    if(open&&motion())gsap.fromTo(nav.children,{y:-9,opacity:0},{y:0,opacity:1,duration:.3,stagger:.04,overwrite:true,clearProps:"all"});
  };
  menu.addEventListener("click",()=>toggleMenu(!nav.classList.contains("is-open")));
  document.addEventListener("click",ev=>{if(!menu.contains(ev.target)&&nav.classList.contains("is-open"))toggleMenu(false)});
  document.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&nav.classList.contains("is-open")){toggleMenu(false);menu.focus()}});
  document.addEventListener("focusin",ev=>{if(!$(".bar").contains(ev.target)&&nav.classList.contains("is-open"))toggleMenu(false)});
  window.matchMedia("(max-width:720px)").addEventListener("change",()=>toggleMenu(false));
  $("[data-watch]").addEventListener("click",()=>{
    movie.showModal();
    if(motion())gsap.fromTo(movie,{scale:.94,autoAlpha:0},{scale:1,autoAlpha:1,duration:.32,ease:"power3.out",clearProps:"all"});
    video.play().catch(()=>{});
  });
  $("#closeMovie").addEventListener("click",()=>movie.close());
  movie.addEventListener("close",()=>{video.pause();video.currentTime=0});
  movie.addEventListener("click",e=>{if(e.target===movie)movie.close()});
  movie.addEventListener("keydown",e=>{if(e.code==="Space"&&e.target===movie){e.preventDefault();if(video.paused)video.play().catch(()=>{});else video.pause()}});
  const steps=$$(".step");
  steps.forEach((step,i)=>{
    const button=step.querySelector("button");
    button.addEventListener("click",()=>{
      if(current===i)return;
      current=i;
      steps.forEach((el,n)=>{
        const content=el.querySelector(":scope > div");
        el.classList.toggle("active",i===n);
        const b=el.querySelector("button");
        b.setAttribute("aria-expanded",String(i===n));
        b.setAttribute("aria-disabled",String(i===n));
        content.hidden=i!==n;
        if(i===n&&motion())gsap.fromTo(content,{y:7,opacity:0},{y:0,opacity:1,duration:.37,ease:"power2.out",overwrite:true,clearProps:"all"});
      });
      showShot(i);
    });
    button.addEventListener("keydown",e=>{
      if(e.key==="ArrowDown"||e.key==="ArrowUp"){
        e.preventDefault();const k=(i+(e.key==="ArrowDown"?1:steps.length-1))%steps.length;
        const next=steps[k].querySelector("button");next.focus();next.click();
      }
    });
  });
  steps[0].querySelector("button").setAttribute("aria-disabled","true");
  // Lightweight original line illustrations for the three measured quantities.
  for(const host of $$(".metric-art")){
    let ink="";
    switch(host.dataset.art){
      case "memory":
        // Memory chip with contact pins and a highlighted die.
        for(let i=0;i<4;i++){
          let pins="";
          for(let n=0;n<9;n++){
            const x=24+n*5;
            pins+="M"+x+" 9v10 M"+x+" 23v4 ";
          }
          ink+='<path transform="rotate('+(i*90)+' 44 44)" d="'+pins+'" stroke="currentColor" stroke-width="1.5"/>';
        }
        ink+='<rect x="19" y="19" width="50" height="50" rx="5" stroke="currentColor" stroke-width="1.6"/>';
        ink+='<g data-memory stroke="var(--pulse)" stroke-width="1.8"><rect x="29" y="29" width="30" height="30" rx="3" fill="color-mix(in srgb,var(--pulse) 9%,var(--surface))"/><path d="M36 36h6m-6 6h6m-6 6h6m-6 6h6m5-18h5m-5 6h5m-5 6h5m-5 6h5"/></g>';
        break;
      case "scan":
        for(let n=0;n<35;n++){
          const deg=-127.5+n*7.5;
          ink+='<path transform="rotate('+deg+' 44 49)" d="M44 13v'+(n%4===1?12:6)+'" stroke="'+(n>23?'var(--pulse)':'currentColor')+'" stroke-width="1.55"/>';
        }
        ink+='<g data-needle><path d="M44 49 65 30" stroke="var(--pulse)" stroke-width="2.8"/><circle cx="44" cy="49" r="4.5" stroke="var(--pulse)" fill="var(--surface)" stroke-width="2.1"/></g>';
        break;
      case "refresh":
        for(let n=0;n<30;n++){
          const arc=30-(n%15)*.75;
          ink+='<path d="M44 8 Q 54 15 44 '+arc+'" transform="rotate('+(n*12)+' 44 44)" stroke="'+(n<9?'var(--pulse)':'currentColor')+'" stroke-width="1.65"/>';
        }
    }
    host.innerHTML='<svg viewBox="0 0 88 88" aria-hidden="true">'+ink+'</svg>';
  }
  function motionMetric(el) {
    if(!motion())return;
    const art=el.querySelector(".metric-art");
    if(art.dataset.art==="scan"){
      gsap.fromTo(art.querySelector("g"),{rotation:-164,svgOrigin:"44 49"},{rotation:0,ease:"back.out(1.35)",duration:1.1,overwrite:true});
    }else if(art.dataset.art==="refresh"){
      gsap.fromTo(art.querySelector("svg"),{rotation:-170},{rotation:0,ease:"power3.out",duration:1.18,overwrite:true});
    }else {
      gsap.fromTo(art.querySelector("g"),{scale:.45,opacity:.1,svgOrigin:"44 44"},{scale:1,opacity:1,duration:.7,ease:"back.out(1.5)",overwrite:true});
      gsap.fromTo(art.querySelectorAll("svg > path"),{opacity:.12},{opacity:1,duration:.43,stagger:.065,overwrite:true});
    }
  }
  function measure(el) {
    const value=el.querySelector(".value"), target=Number(value.dataset.value);
    const digits=Number.isInteger(target)?0:2;
    const tween={val:0};
    if(motion()){
      gsap.to(tween,{val:target,duration:.96,ease:"power3.out",onUpdate(){
        value.firstChild.nodeValue=tween.val.toFixed(digits).replace(".",",")+" ";
      }});
      motionMetric(el);
    }
    el.addEventListener("mouseenter",()=>motionMetric(el));
  }
  const visible=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
    if(!isIntersecting)return;
    visible.unobserve(target);
    if(target.matches(".number"))measure(target);
    else if(motion()){
      gsap.fromTo(target.children,{opacity:0,y:23},{opacity:1,y:0,duration:.68,stagger:.07,ease:"power3.out",clearProps:"all"});
    }
  }),{threshold:.12});
  $$(".number,.walkthrough").forEach(el=>visible.observe(el));
  if(motion()){
    gsap.fromTo($$("h1 span,.sub,.cta,.details"),{opacity:0,y:18},{opacity:1,y:0,duration:.71,ease:"power3.out",stagger:.067,clearProps:"all"});
  }
})();
