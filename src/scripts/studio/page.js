import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

/* Páginas interiores: scroll suave, titulares que suben enfocándose, imágenes que entran, reproductor de YouTube sin
   salir de la página (sin cookies) y vídeos que solo se reproducen mientras se ven. */
(function(){
  const root=document.documentElement, $=(s,c=document)=>c.querySelector(s), $$=(s,c=document)=>[...c.querySelectorAll(s)];

  /* Miniaturas de YouTube: si no existe la de máxima resolución, la de alta */
  $$("img[data-ytthumb]").forEach(img=>{const swap=()=>{const f=+(img.dataset.f||0);if(f>1)return;img.dataset.f=f+1;img.src="https://i.ytimg.com/vi/"+img.dataset.ytthumb+(f?"/hqdefault.jpg":"/sddefault.jpg")};img.addEventListener("error",swap);img.addEventListener("load",()=>{if(img.naturalWidth<=120)swap()})});

  /* Colaboradores: cada tarjeta despliega su ficha debajo; solo una abierta a la vez. Cerrada, la ficha es inert (el
     teclado no entra). Al cambiar de alto se recalculan los ScrollTrigger de lo que viene debajo. */
  const colabBtns=$$("[data-colab]");
  const setColab=(btn,o)=>{const p=document.getElementById(btn.getAttribute("aria-controls"));if(!p)return;btn.setAttribute("aria-expanded",String(o));p.classList.toggle("open",o);p.inert=!o};
  colabBtns.forEach(b=>{setColab(b,false);b.addEventListener("click",()=>{const o=b.getAttribute("aria-expanded")!=="true";colabBtns.forEach(x=>x!==b&&setColab(x,false));setColab(b,o);
    clearTimeout(window.__colabT);window.__colabT=setTimeout(()=>ScrollTrigger.refresh(),420)})});

  /* Reproductor */
  const dlg=document.createElement("dialog");dlg.className="player";dlg.setAttribute("aria-label","Reproductor de vídeo");
  dlg.innerHTML='<button class="x" type="button" aria-label="Cerrar el vídeo"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14"/></svg></button><div class="frame"></div>';
  document.body.appendChild(dlg);
  const frame=$(".frame",dlg);
  /* Dentro de un iframe (p. ej. un artefacto) no se pueden incrustar vídeos: el enlace abre YouTube en otra pestaña */
  let framed=false;try{framed=window.self!==window.top}catch(e){framed=true}
  document.addEventListener("click",e=>{const b=e.target.closest("[data-yt]");if(!b||!dlg.showModal||framed)return;e.preventDefault();
    const f=document.createElement("iframe");f.src="https://www.youtube-nocookie.com/embed/"+b.dataset.yt+"?autoplay=1&rel=0&playsinline=1";f.title=b.dataset.title||"Vídeo";f.allow="autoplay; fullscreen; picture-in-picture";f.allowFullscreen=true;
    frame.replaceChildren(f);dlg.showModal()});
  dlg.addEventListener("close",()=>frame.replaceChildren());
  $(".x",dlg).onclick=()=>dlg.close();
  dlg.addEventListener("click",e=>{if(e.target===dlg)dlg.close()});

  /* Vídeos en bucle: solo mientras se ven, y nunca solos con «reducir movimiento» (WCAG 2.2.2): se queda el póster */
  if("IntersectionObserver" in window&&!matchMedia("(prefers-reduced-motion: reduce)").matches){const io=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(e.isIntersecting){v.preload="auto";const p=v.play();p&&p.catch(()=>{})}else v.pause()}),{rootMargin:"120px"});$$("video[data-auto]").forEach(v=>io.observe(v))}

    gsap.registerPlugin(ScrollTrigger);
  const splitWords=el=>{const out=[];const wrap=n=>{const o=document.createElement("span");o.className="fw";const i=document.createElement("i");o.appendChild(i);n.parentNode.insertBefore(o,n);i.appendChild(n);out.push(i)};
    [...el.childNodes].forEach(n=>{if(n.nodeType===3){n.textContent.split(/(\s+)/).forEach(t=>{if(!t)return;const tn=document.createTextNode(t);n.parentNode.insertBefore(tn,n);if(!/^\s+$/.test(t))wrap(tn)});n.remove()}else if(n.nodeType===1)wrap(n)});return out};

  const mm=gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)",()=>{
    const lenis=new Lenis({lerp:.09,wheelMultiplier:.95});
    lenis.on("scroll",ScrollTrigger.update);
    const raf=t=>lenis.raf(t*1000);gsap.ticker.add(raf);gsap.ticker.lagSmoothing(0);
    const h1=$("[data-h1]");
    if(h1&&!h1.dataset.done){h1.dataset.done=1;gsap.from(splitWords(h1),{yPercent:110,filter:"blur(8px)",stagger:.06,duration:1.1,ease:"expo.out",clearProps:"filter"})}
    /* Una sola vez y por tiempo: atado al scroll podía quedarse a medias con medidas viejas */
    $$("[data-split]").forEach(h=>gsap.fromTo(splitWords(h),{yPercent:110,filter:"blur(6px)"},{yPercent:0,filter:"blur(0px)",stagger:.06,duration:.9,ease:"expo.out",clearProps:"filter",scrollTrigger:{trigger:h,start:"top 90%",once:true}}));
    /* fromTo + once (no from): al refrescar ScrollTrigger, un from se vuelve a grabar y el bloque parpadea */
    $$("[data-up]").forEach(el=>gsap.fromTo(el.children.length&&el.hasAttribute("data-kids")?el.children:el,{opacity:0,y:30,filter:"blur(8px)"},{opacity:1,y:0,filter:"blur(0px)",stagger:.07,duration:1,ease:"expo.out",clearProps:"filter",scrollTrigger:{trigger:el,start:"top 88%",once:true}}));
    /* Radio de las fotos grandes (12 px, escala de la ronda 13) */
    $$("[data-zoom]").forEach(m=>{const x=$("img,video",m);if(!x)return;
      gsap.fromTo(m,{clipPath:"inset(10% 0% 0% 0% round 12px)"},{clipPath:"inset(0% 0% 0% 0% round 12px)",ease:"none",scrollTrigger:{trigger:m,start:"top 96%",end:"top 50%",scrub:true}});
      gsap.fromTo(x,{scale:1.14},{scale:1,ease:"none",scrollTrigger:{trigger:m,start:"top bottom",end:"bottom 40%",scrub:true}})});
    return()=>{lenis.destroy();gsap.ticker.remove(raf)};
  });
  addEventListener("load",()=>ScrollTrigger.refresh());
})();
