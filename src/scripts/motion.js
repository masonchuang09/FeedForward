// Two switches every script on the site reads (Mason 2026-12-07, after his school laptop showed a frozen, old-looking
// site with Windows animations off, and lagged with them on).
//
// calm: the computer asks for less motion (Windows "Animation effects" off, common on school laptops). The site still
//   works fully and still moves with your scrolling; only motion that plays on its own stops (the loader count, the
//   drifting marquee and photo reel, floating and idle wobble, magnetic buttons).
// lite: a slow computer. Same site, cheaper to draw: the moving backgrounds render smaller and less often, no film
//   grain, no frosted glass, no focus blur on Our story, and the browser's own scrolling instead of smoothed scrolling.
//   It turns on from the start for low-end hardware, or later if the real frame rate drops, and stays on for the visit.
//   ?full or ?lite in the address forces one or the other (for testing).
const q = new URLSearchParams(location.search), root = document.documentElement;
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const forced = q.has('full') ? false : q.has('lite') ? true : null;
const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
export const motion = {lite: forced ?? (sessionStorage.getItem('ff-lite') === '1' || weak)};
if(motion.lite) root.classList.add('lite');
if(calm) root.classList.add('calm');

function goLite(){
  if(motion.lite) return;
  motion.lite = true; root.classList.add('lite'); sessionStorage.setItem('ff-lite', '1');
  dispatchEvent(new Event('ff-lite'));
}
/* watch the real frame rate: two checks in a row slower than about 40 frames a second means this computer can't keep up */
if(!motion.lite && forced === null){
  let last = 0, buf = [], strikes = 0;
  const tick = now => {
    if(motion.lite) return;
    if(last && !document.hidden){ const d = now - last; if(d < 250) buf.push(d); }
    last = now;
    if(buf.length >= 90){ buf.sort((a, b) => a - b); strikes = buf[45] > 24 ? strikes + 1 : 0; buf = []; if(strikes >= 2) return goLite(); }
    requestAnimationFrame(tick);
  };
  setTimeout(() => requestAnimationFrame(tick), 3000);   /* start after the loader */
}
