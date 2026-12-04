import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

(function(){
  const root=document.documentElement, $=(s,c=document)=>c.querySelector(s), $$=(s,c=document)=>[...c.querySelectorAll(s)];
  if("scrollRestoration" in history) history.scrollRestoration="manual";
  if(!location.hash) scrollTo(0,0);


  /* Reel del hero: versión vertical en pantallas verticales; con «reducir movimiento» o ahorro de datos se queda el póster */
  const reel=$("[data-reel]"), rt=$("[data-reel-toggle]");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches, saveData=navigator.connection&&navigator.connection.saveData;
  let reelWanted=!(reduce||saveData);
  if(reel){
    const tall=matchMedia("(max-aspect-ratio: 4/5)").matches;
    if(tall) reel.poster=reel.dataset.posterM;
    const setBtn=()=>{if(!rt)return;rt.setAttribute("aria-pressed",String(reelWanted));rt.setAttribute("aria-label",reelWanted?"Pausar el reel":"Reproducir el reel")};
    const play=()=>{if(!reel.src){reel.src=tall?reel.dataset.srcM:reel.dataset.src;reel.preload="auto"}const p=reel.play();p&&p.catch(()=>{})};
    if(reelWanted) play();
    setBtn();
    rt&&rt.addEventListener("click",()=>{reelWanted=!reelWanted;reelWanted?play():reel.pause();setBtn()});
    if("IntersectionObserver" in window) new IntersectionObserver(([e])=>{if(!reelWanted)return;e.isIntersecting?play():reel.pause()},{threshold:.05}).observe(reel);
  }

  /* Colaboradores: cada tarjeta despliega su ficha debajo; solo una abierta a la vez. Cerrada, la ficha es inert (el
     teclado no entra). Al cambiar de alto se recalculan los ScrollTrigger de lo que viene debajo. */
  const colabBtns=$$("[data-colab]");
  const setColab=(btn,o)=>{const p=document.getElementById(btn.getAttribute("aria-controls"));if(!p)return;btn.setAttribute("aria-expanded",String(o));p.classList.toggle("open",o);p.inert=!o};
  colabBtns.forEach(b=>{setColab(b,false);b.addEventListener("click",()=>{const o=b.getAttribute("aria-expanded")!=="true";colabBtns.forEach(x=>x!==b&&setColab(x,false));setColab(b,o);
    clearTimeout(window.__colabT);window.__colabT=setTimeout(()=>ScrollTrigger.refresh(),420)})});

  /* Vídeos de los casos: entran fundidos sobre su póster cuando de verdad arrancan (sin el tirón del primer fotograma) */
  $$(".case.f .cbg video").forEach(v=>v.addEventListener("playing",()=>v.classList.add("on"),{once:true}));

  /* Vídeos: solo se reproducen mientras se ven, y con «reducir movimiento» no arrancan solos (WCAG 2.2.2): queda el póster */
  if("IntersectionObserver" in window&&!reduce){const io=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(e.isIntersecting){v.preload="auto";const p=v.play();p&&p.catch(()=>{})}else v.pause()}),{rootMargin:"120px"});$$("video[data-auto]").forEach(v=>io.observe(v))}

  /* Timecode del visor: corre como una cámara grabando mientras el hero está a la vista */
  const tc=$("#tc"), hero=$(".hero"); let recOn=true; const t0=performance.now();
  const tick=()=>{if(recOn){const f=Math.floor((performance.now()-t0)/40),s=Math.floor(f/25),m=Math.floor(s/60);tc.textContent="00:"+String(m%60).padStart(2,"0")+":"+String(s%60).padStart(2,"0")+":"+String(f%25).padStart(2,"0")}requestAnimationFrame(tick)};
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(tick);
  if("IntersectionObserver" in window) new IntersectionObserver(([e])=>{recOn=e.isIntersecting;document.body.classList.toggle("at-hero",e.intersectionRatio>.5)},{threshold:[0,.5,1]}).observe(hero);

    gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.clearScrollMemory("manual");
  if(!location.hash) scrollTo(0,0);
  const rand=(a,b)=>a+Math.random()*(b-a);

  /* Parte un titular en palabras (cada una en su ventana); la cursiva cuenta como una palabra. Solo una vez. */
  const splitWords=el=>{if(el.dataset.splitDone)return $$(".fw>i",el);el.dataset.splitDone=1;const out=[];const wrap=n=>{const o=document.createElement("span");o.className="fw";const i=document.createElement("i");o.appendChild(i);n.parentNode.insertBefore(o,n);i.appendChild(n);out.push(i)};
    [...el.childNodes].forEach(n=>{if(n.nodeType===3){n.textContent.split(/(\s+)/).forEach(t=>{if(!t)return;const tn=document.createTextNode(t);n.parentNode.insertBefore(tn,n);if(!/^\s+$/.test(t))wrap(tn)});n.remove()}else if(n.nodeType===1)wrap(n)});return out};
  const splitPlain=el=>{if(!el.dataset.splitDone){el.dataset.splitDone=1;[...el.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(t=>{if(/^\s+$/.test(t)||!t)f.appendChild(document.createTextNode(t));else{const s=document.createElement("span");s.className="w";s.textContent=t;f.appendChild(s)}});c.replaceWith(f)}else if(c.nodeType===1)c.classList.add("w")})}return $$(".w",el)};

  /* Un solo contexto, todo en el orden de la página; se rehace entero si cambia el tamaño o la preferencia */
  const mm=gsap.matchMedia();
  mm.add({motion:"(prefers-reduced-motion: no-preference)",stack:"(min-width: 701px) and (min-height: 640px) and (orientation: landscape)",fine:"(hover: hover) and (pointer: fine)"},ctx=>{
    const {motion,stack,fine}=ctx.conditions, off=[];
    if(motion){
      root.classList.add("motion");
      const lenis=new Lenis({lerp:.09,wheelMultiplier:.95});
      lenis.on("scroll",ScrollTrigger.update);window.__lenis=lenis;
      const raf=t=>lenis.raf(t*1000);gsap.ticker.add(raf);gsap.ticker.lagSmoothing(0);
      const onAnchor=e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const t=$(a.getAttribute("href"));if(t){e.preventDefault();lenis.scrollTo(t,{offset:t.classList.contains("case")?-80:0,duration:1.4})}};
      document.addEventListener("click",onAnchor);
      off.push(()=>{lenis.destroy();gsap.ticker.remove(raf);document.removeEventListener("click",onAnchor)});

      /* Desenfoque en movimiento según la velocidad del scroll */
      /* Se lee la velocidad real de Lenis en cada frame (0 cuando está parado) y se suaviza; solo se escribe si cambia */
      const vb=$$("[data-vblur]"); let vv=0, last=-1;
      const vtick=()=>{const target=gsap.utils.clamp(-1,1,(lenis.velocity||0)/45);vv+=(target-vv)*.16;if(Math.abs(vv)<.004)vv=0;
        const key=Math.round(vv*100);if(key===last)return;last=key;const a=Math.abs(vv);
        vb.forEach(el=>{el.style.filter=a>.04?`blur(${(a*2.6).toFixed(2)}px)`:"";el.style.transform=a>.01?`skewX(${(-vv*5).toFixed(2)}deg)`:""})};
      gsap.ticker.add(vtick);off.push(()=>gsap.ticker.remove(vtick));
      off.push(()=>vb.forEach(el=>{el.style.filter="";el.style.transform=""}));

      /* 1 · Hero: la foto se enfoca al cargar y entra el titular palabra a palabra; luego respira y se aleja con el scroll */
      const hm=$("[data-hero-media]"), himg=$("video",hm), hcopy=$(".hero .copy"), hvf=$(".hero .vf"), hlogo=$(".dock");
      const hw=splitWords($("[data-hero-title]"));
      if(!hero.dataset.intro){hero.dataset.intro=1;
        const it=gsap.timeline({defaults:{ease:"expo.out"}});
        it.fromTo(himg,{scale:1.16,filter:"blur(18px)"},{scale:1.04,filter:"blur(0px)",duration:1.8,clearProps:"filter"},0)
          .fromTo(hw,{y:26,opacity:0,filter:"blur(10px)"},{y:0,opacity:1,filter:"blur(0px)",stagger:.07,duration:1,clearProps:"filter,transform"},.35)
          .from($(".hero .label"),{y:18,opacity:0,filter:"blur(6px)",duration:.9,clearProps:"filter"},.5)
          .from([hlogo,hvf],{opacity:0,duration:.8},.5);
      }
      gsap.to(hm,{scale:1.06,duration:16,ease:"sine.inOut",yoyo:true,repeat:-1});
      gsap.to(hm,{yPercent:14,ease:"none",scrollTrigger:{trigger:hero,start:"top top",end:"bottom top",scrub:true}});
      gsap.to([hcopy,hvf],{y:-60,opacity:0,ease:"none",scrollTrigger:{trigger:hero,start:"55% top",end:"bottom top",scrub:true}});

      /* Prueba */
      /* Hero: la sub y los botones entran después del titular */
      if(hero.dataset.intro==="1"){hero.dataset.intro="2";gsap.from([$(".hero .sub"),$(".hero .ctas"),$(".sound")],{y:16,opacity:0,filter:"blur(6px)",stagger:.08,duration:.9,ease:"expo.out",delay:.75,clearProps:"filter"})}

      /* 2 · Declaración palabra a palabra */
      const wp=$(".words");
      gsap.fromTo(splitPlain(wp),{opacity:.12},{opacity:1,stagger:.1,ease:"none",scrollTrigger:{trigger:wp,start:"top 80%",end:"bottom 45%",scrub:true}});

      /* Titulares de sección: cada palabra sube desde su línea y se enfoca */
      /* Una sola vez y por tiempo, no atado al scroll: atado al scroll se quedaba a medias si ScrollTrigger tenía medidas
         viejas (al cambiar el tamaño de la ventana o abrir una ficha) y el titular se veía cortado */
      $$("[data-split]").forEach(h=>gsap.fromTo(splitWords(h),{yPercent:110,rotate:4,filter:"blur(6px)"},{yPercent:0,rotate:0,filter:"blur(0px)",stagger:.06,duration:.9,ease:"expo.out",clearProps:"filter",scrollTrigger:{trigger:h,start:"top 90%",once:true}}));

      /* 3 · Tarjetas apiladas: la de abajo se aleja y se desenfoca cuando llega la siguiente */
      /* Las tarjetas son sticky y ScrollTrigger las mide mal: se calcula desde el contenedor con su posición natural.
         El filtro parte de valores explícitos (desde «none», GSAP empezaría en brightness(0) y la tarjeta saldría negra). */
      const stackEl=$(".stack"), cards=$$(".scard",stackEl);
      const at=i=>{const H=cards[0].offsetHeight,G=parseFloat(getComputedStyle(stackEl).rowGap)||0;return i*(H+G)};
      if(stack) cards.forEach((c,i)=>{if(!cards[i+1])return;
        gsap.fromTo(c,{scale:1,filter:"blur(0px) brightness(1)"},{scale:.93,filter:"blur(4px) brightness(.55)",ease:"none",scrollTrigger:{trigger:stackEl,start:()=>"top+="+at(i+1)+" bottom",end:()=>"top+="+at(i+1)+" "+(innerHeight*.12+(i+1)*16)+"px",scrub:true,invalidateOnRefresh:true}})});
      if(stack&&cards.length){const last=cards[cards.length-1];
        gsap.fromTo(last,{scale:1,filter:"blur(0px) brightness(1)"},{scale:.93,filter:"blur(4px) brightness(.55)",ease:"none",scrollTrigger:{trigger:stackEl,start:"bottom 135%",end:"bottom 55%",scrub:true,invalidateOnRefresh:true}});
        gsap.fromTo(stackEl,{opacity:1},{opacity:0,ease:"none",scrollTrigger:{trigger:stackEl,start:"bottom 100%",end:"bottom 30%",scrub:true,invalidateOnRefresh:true}});}
      /* Zoom de cámara: la composición de cada tarjeta se acerca de 1,08 a 1 mientras la tarjeta llega (ligado al scroll) */
      cards.forEach((c,i)=>{const m=$(".art",c);if(m)gsap.fromTo(m,{scale:1.08},{scale:1,ease:"none",scrollTrigger:{trigger:stackEl,start:()=>"top+="+at(i)+" bottom",end:()=>"top+="+at(i)+" 20%",scrub:true,invalidateOnRefresh:true}})});

      /* Colaboradores: entrada coreografiada (skill choreograph + MOTION.md, sensación «premium»). La etiqueta se funde;
         el titular entra por palabras (bloque general de [data-split]); el texto sube con foco; las tarjetas llegan una tras
         otra (90 ms: son grandes, la mirada necesita un respiro) y la pegatina de Monochrome se pega la última, con un
         rebote corto porque es un objeto pequeño. Una sola vez, no ligado al scroll. */
      const colab=$(".colab");
      if(colab){const cc=$$(".ccard",colab), stk=$(".ccard-sticker",colab);
        gsap.fromTo([$(".colab-head .label",colab),$(".colab-lead",colab)],{y:18,opacity:0,filter:"blur(8px)"},{y:0,opacity:1,filter:"blur(0px)",duration:.7,stagger:.12,ease:"expo.out",clearProps:"filter,transform",scrollTrigger:{trigger:colab,start:"top 78%",once:true}});
        const tl=gsap.timeline({scrollTrigger:{trigger:".cards",start:"top 82%",once:true}});
        tl.fromTo(cc,{y:46,scale:.96,filter:"blur(10px)"},{y:0,scale:1,filter:"blur(0px)",duration:.9,stagger:.09,ease:"expo.out",clearProps:"filter,transform"},0)
          .fromTo(cc,{opacity:0},{opacity:1,duration:.45,stagger:.09,ease:"power2.out"},0);
        if(stk) tl.fromTo(stk,{opacity:0,scale:.6,y:-14},{opacity:1,scale:1,y:0,duration:.5,ease:"back.out(2)",clearProps:"transform"},.55);
      }

      /* 4 · Casos a pantalla completa. Son sticky y se apilan: ScrollTrigger mide mal lo sticky, así que cada tramo se
         calcula desde el contenedor (caso i en i × alto). Al llegar, el medio se acerca y la ficha entra; cuando llega el
         siguiente, el anterior se aleja y se apaga (opacidad sobre fondo negro, más barato que un filtro). */
      const casesEl=$(".cases.full"), fc=casesEl?$$(".case.f",casesEl):[];
      const cAt=i=>{if(!fc[0])return i*innerHeight;const H=fc[0].offsetHeight,M=parseFloat(getComputedStyle(fc[0]).marginBottom)||0;return i*(H+M)};
      fc.forEach((c,i)=>{
        const st=(off,pos)=>()=>"top+="+(cAt(i)+off)+" "+pos;
        const media=c.matches(".web")?null:$(".cbg",c);
        if(media) gsap.fromTo(media,{scale:1.22},{scale:1,ease:"none",scrollTrigger:{trigger:casesEl,start:st(0,"bottom"),end:st(0,"top"),scrub:true,invalidateOnRefresh:true}});
        gsap.fromTo($(".ci",c).children,{opacity:0,y:30,filter:"blur(8px)"},{opacity:1,y:0,filter:"blur(0px)",stagger:.07,duration:1,ease:"expo.out",clearProps:"filter",scrollTrigger:{trigger:casesEl,start:st(0,"55%"),once:true}});
        if(fc[i+1]) gsap.fromTo($(".cin",c),{scale:1,opacity:1},{scale:.9,opacity:.35,ease:"none",scrollTrigger:{trigger:casesEl,start:()=>"top+="+cAt(i+1)+" bottom",end:()=>"top+="+cAt(i+1)+" top",scrub:true,invalidateOnRefresh:true}});
      });
      /* Weddings: la web se recorre dentro del navegador mientras el caso está a la vista; los móviles suben a ritmos distintos */
      const web=$("[data-web]");
      if(web){const wi=fc.indexOf(web.closest(".case.f")),tour=$("[data-tour]",web),page=$(".page",web);
        gsap.fromTo(tour,{y:0},{y:()=>-(tour.offsetHeight-page.offsetHeight),ease:"none",scrollTrigger:{trigger:casesEl,start:()=>"top+="+cAt(wi)+" 40%",end:()=>"top+="+cAt(wi+1)+" top",scrub:.4,invalidateOnRefresh:true}});
        gsap.fromTo($(".p-a",web),{yPercent:18},{yPercent:0,ease:"none",scrollTrigger:{trigger:casesEl,start:()=>"top+="+cAt(wi)+" bottom",end:()=>"top+="+cAt(wi)+" top",scrub:true,invalidateOnRefresh:true}});
        gsap.fromTo($(".p-b",web),{yPercent:26},{yPercent:0,ease:"none",scrollTrigger:{trigger:casesEl,start:()=>"top+="+cAt(wi)+" bottom",end:()=>"top+="+cAt(wi)+" top",scrub:true,invalidateOnRefresh:true}});
        gsap.fromTo($(".browser",web),{y:40},{y:0,ease:"none",scrollTrigger:{trigger:casesEl,start:()=>"top+="+cAt(wi)+" bottom",end:()=>"top+="+cAt(wi)+" top",scrub:true,invalidateOnRefresh:true}});
      }

      /* Banda IA ligada al scroll */
      /* Composiciones de «Qué hacemos»: cada pieza se monta al llegar la tarjeta (las piezas llegan de sitios distintos) */
      $$("[data-art]").forEach(art=>{
        const card=art.closest(".scard"), parts=$$("figure,.mob,.swatches,.chip,.by,.art-web>.win",art);
        const ci=cards.indexOf(card);
        const tl=gsap.timeline({scrollTrigger:{trigger:stackEl,start:()=>"top+="+at(ci)+" 85%",end:()=>"top+="+at(ci)+" 30%",scrub:.6,invalidateOnRefresh:true}});
        parts.forEach((el,i)=>tl.fromTo(el,{y:60+i*14,opacity:0,filter:"blur(6px)"},{y:0,opacity:1,filter:"blur(0px)",ease:"power2.out",duration:1},i*.12));
        const trail=$(".trail",art); if(trail) tl.fromTo(trail,{clipPath:"inset(0 100% 0 0)"},{clipPath:"inset(0 0% 0 0)",ease:"none",duration:1.4},0);
      });
      /* Hitos del estudio */
      gsap.from("[data-hitos] li",{opacity:0,y:24,filter:"blur(8px)",stagger:.1,duration:1,ease:"expo.out",clearProps:"filter",scrollTrigger:{trigger:"[data-hitos]",start:"top 85%"}});

      /* 5 · Cómo trabajamos: las fotos llegan desde el fondo, flotan y dos salen hacia ti */
      const mh=$("[data-mhead]"), floats=$$(".float",mh);
      floats.forEach((f,i)=>{
        const tl=gsap.timeline({scrollTrigger:{trigger:mh,start:"top bottom",end:"bottom top",scrub:true}});
        tl.fromTo(f,{z:rand(-1300,-800),rotationY:rand(-24,24),opacity:0},{z:0,rotationY:0,opacity:1,ease:"power1.out",duration:.45})
          .to(f,{z:i%2===0?520:120,opacity:i%2===0?0:1,ease:"power1.in",duration:.35},.65);
      });
      $$("[data-bob]").forEach((el,i)=>{const face=!!el.closest(".contact"),base=parseFloat(getComputedStyle(el).getPropertyValue("--rot"))||0;gsap.set(el,{rotation:base});gsap.to(el,{y:face?"-6%":rand(10,18),rotation:face?rand(-8,8):base+rand(-2.5,2.5),duration:rand(2.8,4.2),ease:"sine.inOut",yoyo:true,repeat:-1,delay:i*.3})});
      if(fine){
        const movers=floats.map(f=>({d:+f.dataset.depth||1,x:gsap.quickTo(f,"x",{duration:1.2,ease:"power3.out"}),y:gsap.quickTo(f,"y",{duration:1.2,ease:"power3.out"})}));
        const move=e=>movers.forEach(m=>{m.x((e.clientX/innerWidth-.5)*-44*m.d);m.y((e.clientY/innerHeight-.5)*-24*m.d)});
        addEventListener("pointermove",move,{passive:true});off.push(()=>removeEventListener("pointermove",move));
      }
      const ko=$("[data-kickoff]");
      if(ko) gsap.fromTo(ko,{y:24,opacity:0,filter:"blur(8px)"},{y:0,opacity:1,filter:"blur(0px)",duration:.7,ease:"expo.out",clearProps:"filter,transform",scrollTrigger:{trigger:ko,start:"top 88%",once:true}});
      gsap.fromTo("#rail",{scaleX:0},{scaleX:1,ease:"none",scrollTrigger:{trigger:".steps",start:"top 80%",end:"bottom 60%",scrub:true}});
      gsap.from(".step",{opacity:0,y:24,filter:"blur(6px)",stagger:.1,duration:.9,ease:"expo.out",clearProps:"filter",scrollTrigger:{trigger:".steps",start:"top 80%"}});

      /* 6 · Reseñas: las citas suben y se enfocan */
      gsap.from("[data-quote]",{opacity:0,y:40,filter:"blur(10px)",stagger:.12,duration:1.1,ease:"expo.out",clearProps:"filter",scrollTrigger:{trigger:".quotes",start:"top 82%"}});

      /* Estudio: la foto de dirección crece de recuadro a ancho completo (clip-path + acercamiento suave, ligado al scroll) */
      const sm=$("[data-grow]");
      if(sm){gsap.fromTo(sm,{clipPath:"inset(7% 12% 7% 12% round 16px)"},{clipPath:"inset(0% 0% 0% 0% round 16px)",ease:"none",scrollTrigger:{trigger:sm,start:"top 92%",end:"center 55%",scrub:true}});
        gsap.fromTo($("img",sm),{scale:1.14},{scale:1,ease:"none",scrollTrigger:{trigger:sm,start:"top bottom",end:"bottom 40%",scrub:true}})}

      /* 8 · Contacto: la palabra entra de lado; el logo del pie sube */
      gsap.fromTo("#big",{xPercent:16},{xPercent:-4,ease:"none",scrollTrigger:{trigger:"#big",start:"top bottom",end:"bottom 30%",scrub:true}});
      gsap.fromTo("[data-footlogo]",{yPercent:60,opacity:.2},{yPercent:0,opacity:1,ease:"none",scrollTrigger:{trigger:"footer",start:"top bottom",end:"bottom bottom",scrub:true}});
    }

    /* Siempre y al final: pasos, índice y sala oscura */
    $$(".step").forEach(s=>ScrollTrigger.create({trigger:s,start:"top 75%",end:"bottom 25%",toggleClass:"on"}));
    $$("[data-sec-id]").forEach(s=>ScrollTrigger.create({trigger:s,start:"top 55%",end:"bottom 55%",onToggle:self=>{if(self.isActive)$$(".index a").forEach(a=>a.classList.toggle("on",a.dataset.sec===s.dataset.secId))}}));
    const dark=new Set();
    $$("[data-dark]").forEach(s=>ScrollTrigger.create({trigger:s,start:s.matches("footer")?"top 70%":s.id==="trabajo"?"top 66%":"top 55%",end:"bottom 40%",onToggle:self=>{self.isActive?dark.add(s):dark.delete(s);root.classList.toggle("dark",dark.size>0)}}));

    ScrollTrigger.refresh();
    return()=>{off.forEach(f=>f());root.classList.remove("motion","dark")};
  });
  addEventListener("load",()=>{if(!location.hash&&scrollY>0&&performance.now()<4000)scrollTo(0,0);ScrollTrigger.refresh()});
})();
