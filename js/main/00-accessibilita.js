
// ================= ACCESSIBILITÀ =================
const A11Y=(()=>{let a={};try{a=JSON.parse(localStorage.getItem("jh_a11y")||"{}")}catch(e){}
 if(a.still==null&&window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)a.still=true;
 if(a.hc==null&&window.matchMedia&&matchMedia("(prefers-contrast: more)").matches)a.hc=true;return a})();
function a11yApply(){const h=document.documentElement;["hc","simple","big","still"].forEach(k=>h.classList.toggle(k,!!A11Y[k]))}a11yApply();
