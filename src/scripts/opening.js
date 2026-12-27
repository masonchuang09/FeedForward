// The opening on computers (Mason 2026-11-29): after the cover, the logo plate leaves the lockup and travels through
// the space like a real object: it has thickness, catches light, casts a shadow and never sits perfectly still.
// It stops three times; at each stop real photos fly in from depth with a piece of the statement. Then it tips over
// and drops away into the marquee. Phones (under 760px) keep the photo reveal in main.js.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { calm, motion } from "./motion.js";

(function(){
  const hero = document.querySelector('.hero2'), op = document.querySelector('.op');
  if(!hero || !op || innerWidth < 760) return;
  gsap.registerPlugin(ScrollTrigger);
  const stage = hero.querySelector('.stage'), disc = hero.querySelector('.disc'), orbit = hero.querySelector('.orbit');
  const shadow = hero.querySelector('.op-shadow'), stops = [...op.querySelectorAll('.op-stop')];

  /* the traveling plate is its own copy of the logo, built at its biggest size (BIG px) and only ever scaled down, so it
     stays sharp (scaling the small cover logo up made it grainy). It takes over from the cover logo on the first scroll,
     at the exact same size and spot. A stack of dark discs behind the face gives it a rim when it turns. No gradient. */
  const BIG = 640, view = document.createElement('div'); view.className = 'opv'; stage.appendChild(view);
  const plate = document.createElement('div'); plate.className = 'oplate'; view.appendChild(plate);
  /* the rim: 16 stacked discs 3px apart; lite mode (slow computers) uses 6, the same 48px deep, about half the drawing work */
  const rim = n => { plate.querySelectorAll('.pedge').forEach(e => e.remove()); const f = plate.firstChild;
    for(let i = n; i >= 1; i--){ const e = document.createElement('i'); e.className = 'pedge'; e.style.transform = `translateZ(${(-i*48/n).toFixed(1)}px)`; plate.insertBefore(e, f); } };
  rim(motion.lite ? 6 : 16); addEventListener('ff-lite', () => rim(6));
  const face = disc.querySelector('.mark').cloneNode(true); face.removeAttribute('role'); face.setAttribute('aria-hidden', 'true'); plate.appendChild(face);
  face.querySelectorAll('.mk-f, .mk-k').forEach(g => { g.removeAttribute('style'); g.removeAttribute('transform'); });   /* copied before the fork and knife finish sliding in; show them in place */

  /* plate state, in px from the middle of the screen */
  const P = {x:0, y:0, z:0, rx:0, ry:0, rz:0, s:1, o:1, live:.35, go:0};
  let W = stage.clientWidth, H = stage.clientHeight, ox = 0, oy = 0, R = 100, K = 1;
  function measure(){
    W = stage.clientWidth; H = stage.clientHeight;
    const s = stage.getBoundingClientRect(), d = disc.getBoundingClientRect();
    ox = d.left + d.width/2 - (s.left + W/2); oy = d.top + d.height/2 - (s.top + H/2); R = d.width/2;
    if(!P.go){ P.x = ox; P.y = oy; }
    /* shorter screens (school laptops): the plate grows less, so it never crowds the words and photos */
    K = Math.max(.62, Math.min(1, H/(W*.6)));
    const mission = op.querySelector('.op-mission'); if(mission) mission.style.top = Math.round(H/2 - H*.03 + R*1.35*K + 28) + 'px';
    /* lay out each stop: the plate on one side, the words and photo cards on the other */
    stops.forEach(st => {
      const side = +st.dataset.side, line = st.querySelector('.op-line'), cards = [...st.querySelectorAll('.op-card')];
      if(side){
        const cx = side*W*.2;
        /* the step text sits below the tab bar; the photos sit below the text, never under it */
        const top = Math.max(H*.1, 84); Object.assign(line.style, {left:(W/2 + cx - W*.17) + 'px', top:top + 'px', textAlign:'left'});
        const ch = cards[0] ? cards[0].offsetHeight : 0, cy = Math.max(H*.64, top + line.offsetHeight + ch*.5 + 24);
        const spots = [[-.12, .02, 40, -6], [.02, .08, -90, 4], [.14, 0, 10, 7]];
        cards.forEach((c, i) => (c.dataset.z = spots[i][2], gsap.set(c, {left:W/2 + cx + spots[i][0]*W*side, top:Math.min(cy + spots[i][1]*H, H - ch*.5 - 12), xPercent:-50, yPercent:-50, rotation:spots[i][3]*side, z:spots[i][2]})));
      } else Object.assign(line.style, {left:'50%', top:(H*.69) + 'px', transform:'translateX(-50%)', textAlign:'center'});
    });
  }
  measure();

  function render(){
    /* P.x/P.y start at the cover logo's own spot (ox, oy), so the hand-off is seamless and the lockup stays as designed */
    const t = performance.now()/1000, L = calm ? 0 : P.live*P.go;   /* calm: no idle wobble, it only moves with scrolling */
    const rx = P.rx + Math.sin(t*1.1)*3*L, ry = P.ry + Math.sin(t*.8 + 1)*5*L, y = P.y + Math.sin(t*1.3)*7*L;
    plate.style.transform = `translate3d(${P.x.toFixed(1)}px,${y.toFixed(1)}px,${P.z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${P.rz.toFixed(2)}deg) scale(${(P.s*R*2/BIG).toFixed(4)})`;
    const out = P.go > 0;   /* before the first scroll the cover logo itself shows; after it, the sharp copy */
    plate.style.opacity = out ? P.o.toFixed(3) : 0; disc.style.opacity = out ? 0 : 1;
    /* the shadow sits under the plate, smaller and softer the higher it floats */
    const r = R*P.s, lift = 1 - Math.min(1, Math.max(0, (P.s - 1)*.3));
    shadow.style.width = (r*1.7) + 'px'; shadow.style.height = (r*.32) + 'px';
    shadow.style.transform = `translate(${(W/2 + P.x - r*.85).toFixed(1)}px,${(H/2 + P.y + r*1.15).toFixed(1)}px)`;
    shadow.style.opacity = (P.o*(.35 + .35*lift)).toFixed(3);
  }
  let on = true; new IntersectionObserver(es => { on = es[0].isIntersecting; }).observe(hero);
  /* the loop starts once the cover's intro has finished, so it never fights the plate spinning in */
  const run = () => (function loop(){ requestAnimationFrame(loop); if(on) render(); })();

  function build(){
    measure();
    gsap.set(op.querySelectorAll('.op-card'), {opacity:0}); gsap.set(op.querySelectorAll('.op-line'), {opacity:0, y:40});
    const tl = gsap.timeline({defaults:{ease:'sine.inOut'}, scrollTrigger:{trigger:hero, start:'top top', end:'bottom bottom', scrub:1, invalidateOnRefresh:true, onRefreshInit:measure}});
    const cardsIn = (st, at, side) => tl.fromTo(st.querySelectorAll('.op-card'), {opacity:0, z:-900, rotationY:-35*side, y:80}, {opacity:1, z:(i, el) => +el.dataset.z, rotationY:0, y:0, duration:1, stagger:.16, ease:'power3.out', immediateRender:false}, at);
    const cardsOut = (st, at, side) => tl.to(st.querySelectorAll('.op-card'), {opacity:0, z:600, rotationY:25*side, duration:.7, stagger:.08, ease:'power2.in'}, at);
    const lineIn = (st, at) => tl.to(st.querySelector('.op-line'), {opacity:1, y:0, duration:.7, ease:'power3.out'}, at);
    const lineOut = (st, at) => tl.to(st.querySelector('.op-line'), {opacity:0, y:-40, duration:.5, ease:'power2.in'}, at);
    /* 1. the words part and the plate lifts off the page, tilting like it was picked up */
    tl.fromTo('.l1 > span', {xPercent:0, opacity:1}, {xPercent:-70, opacity:0, ease:'power2.in', duration:.8}, 0)
      .fromTo('.l2 > span', {xPercent:0, opacity:1}, {xPercent:70, opacity:0, ease:'power2.in', duration:.8}, 0)
      .fromTo('.tag, .hero2 .hero-foot', {autoAlpha:1}, {autoAlpha:0, duration:.4}, 0)
      .to(orbit, {opacity:0, duration:.4}, 0)
      .to(P, {go:1, duration:.01}, 0)
      .to(P, {s:1.35*K, rx:20, x:0, y:-H*.03, live:1, duration:1}, 0);
    /* 1b. while the plate floats in the middle, the mission line: what FeedForward is, before the steps (Mason 2026-11-30) */
    const mission = op.querySelector('.op-mission');
    gsap.set(mission, {xPercent:-50, opacity:0, y:24});
    tl.to(mission, {opacity:1, y:0, duration:.7, ease:'power3.out'}, .6).to(mission, {opacity:0, y:-24, duration:.5, ease:'power2.in'}, 2.2);
    /* 2. 01 Recover: it glides left and turns toward the first step; the bagels, the Bruegger's pickup and the cafeteria crew fly in */
    tl.to(P, {x:-W*.27, y:H*.02, s:1.75*K, rx:8, ry:30, rz:-10, duration:1.5}, 2.4);
    lineIn(stops[0], 3.1); cardsIn(stops[0], 3.2, 1);
    /* 3. 02 Package: it spins across to the right as those fly past */
    cardsOut(stops[0], 5.1, 1); lineOut(stops[0], 5.1);
    tl.to(P, {x:W*.27, y:H*.01, ry:-330, rz:10, rx:6, duration:1.6}, 5.2);
    lineIn(stops[1], 6.0); cardsIn(stops[1], 6.1, -1);
    /* 4. 03 Deliver: it spins back to the left */
    cardsOut(stops[1], 8.0, -1); lineOut(stops[1], 8.0);
    tl.to(P, {x:-W*.27, y:H*.02, ry:-690, rz:-10, rx:8, duration:1.6}, 8.1);
    lineIn(stops[2], 8.9); cardsIn(stops[2], 9.0, 1);
    /* 5. it comes to the middle, biggest, facing you, for the line that leads into the coalition */
    cardsOut(stops[2], 10.9, 1); lineOut(stops[2], 10.9);
    tl.to(P, {x:0, y:-H*.11, s:2.05*K, ry:-720, rz:0, rx:10, duration:1.6}, 11.0);
    lineIn(stops[3], 11.8);
    /* 6. it tips over and drops away into the marquee */
    lineOut(stops[3], 13.4);
    tl.to(P, {rx:84, s:.55, y:H*.62, duration:1.4, ease:'power2.in'}, 13.4).to(P, {o:0, duration:.4}, 14.4).to({}, {duration:.3});
    ScrollTrigger.refresh(); run();
  }
  const intro = window.__intro;
  if(!intro || intro.progress() === 1) build(); else intro.eventCallback('onComplete', build);
  addEventListener('resize', measure);
})();
