// Our story on computers: a camera flies along a glowing horizontal timeline of glass panes in a black void.
// The events come from the Timeline section on the same page, so the dates and photos live in one place.
// Phones (under 760px) skip this and keep the Timeline swipe strip from main.js.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

(function(){
  const sec = document.querySelector('.story3d'); if(!sec || innerWidth < 760) return;
  const EV = [...document.querySelectorAll('.tl2 .ev')].map(e => { const img = e.querySelector('img');
    return {t:e.querySelector('time').textContent, p:e.querySelector('p').textContent, img:img && img.getAttribute('src'), pos:img && img.style.objectPosition, next:e.classList.contains('next')}; });
  const GAP = 820, X0 = 0, LEN = GAP*(EV.length - 1) + 300, FLOOR = 700;
  const START = X0;   /* the line starts at the first moment, April 2026, with nothing before it (Mason 2026-11-29) */
  const world = sec.querySelector('.world'), hud = sec.querySelector('.hud');
  const el = (cls, tag) => { const d = document.createElement(tag || 'div'); d.className = 'o ' + cls; world.appendChild(d); return d; };
  const add = (p, tag, cls, txt) => { const d = document.createElement(tag); if(cls) d.className = cls; if(txt) d.textContent = txt; p.appendChild(d); return d; };
  const place = (d, x, y, z) => d.style.transform = `translate3d(${x}px,${y}px,${z}px)`;

  /* pure black void; depth comes from a polished floor: a pool of light under the line and faint reflections */
  const pool = el('pool'), PW = LEN + 2600, PD = 2600;
  Object.assign(pool.style, {width:PW + 'px', height:PD + 'px', marginLeft:(-PW/2) + 'px', marginTop:(-PD/2) + 'px', transform:`translate3d(${START + LEN/2}px,${FLOOR}px,0px) rotateX(90deg)`});
  const mirror = (d, x, y, z) => { d.classList.add('refl'); d.style.transformOrigin = '0 0'; d.style.transform = `translate3d(${x}px,${2*FLOOR - y}px,${z}px) scaleY(-1)`; };

  const ghost = el('ghost'); ghost.style.width = LEN + 'px'; place(ghost, START, 0, 0);
  const saber = el('saber'); saber.style.width = LEN + 'px';
  const saberR = el('saber refl'); saberR.style.width = LEN + 'px';
  /* the opening spark where the line is born, and the ending: past Next the line keeps going into the dark to a point of light */
  const EXT = 2200, TIPX = START + LEN + EXT;
  const spark = el('spark');
  const ext = el('saber'); ext.style.width = EXT + 'px';
  const tip = el('spark tip');

  /* each event: a glowing node, a stem, and a glass pane above or below the line at its own depth */
  const panes = EV.map((e, i) => {
    const x = X0 + i*GAP, up = i % 2 === 0, z = [0, -160, 90, -110, 60, -40, 120, -90][i % 8], y = up ? -680 : 90;
    const node = el('node' + (e.next ? ' next' : '')); place(node, x, 0, 0);
    const s = el('stem'); s.style.height = (up ? 120 : 90) + 'px'; s.style.setProperty('--sd', up ? '0deg' : '180deg'); place(s, x, up ? -120 : 0, z/2);
    const pane = el('pane ' + (up ? 'up' : 'down') + (e.next ? ' next' : ''));
    if(e.img){ const im = add(add(pane, 'figure'), 'img'); im.src = e.img; im.alt = ''; im.style.objectPosition = e.pos; }
    else add(pane, 'div', 'say' + (e.next ? ' nx' : '') + (e.p.length > 90 ? ' long' : ''), e.next ? 'Next' : e.p);
    if(!e.next) add(pane, 'time', '', e.t);
    if(e.img || e.next) add(pane, 'p', '', e.p);
    pane.style.marginLeft = '-235px'; place(pane, x, y, z);
    const ref = pane.cloneNode(true); ref.setAttribute('aria-hidden', 'true'); world.appendChild(ref); mirror(ref, x, y, z);
    add(hud, 'span', '', e.next ? 'Next' : e.t.slice(0, 3) + ' ’' + e.t.slice(-2));
    return {pane, ref, node, x, z, rk:up ? .1 : .36, on:.3};  /* high panes reflect faintly, low ones clearly */
  });
  const ticks = [...hud.children];

  /* the camera orbits a target point: yaw looks along the line, pitch looks down on it, dist dollies */
  /* the wide shot looks at the whole timeline head on (Mason 2026-11-29: the angled overview looked off) */
  const WIDE = {tx:START + LEN/2, ty:-70, tz:0, yaw:-7, pitch:6, dist:Math.round(LEN*.74)};
  const cam = {...WIDE, draw:0, ignite:0, tail:0, end:0, intro:1};
  const intro = sec.querySelector('.st-intro'), introH = intro.querySelector('h2'), view = sec.querySelector('.view');
  introH.setAttribute('aria-label', introH.textContent);
  const chars = [...introH.textContent].map(c => { const s = document.createElement('span'); s.className = 'ch'; s.setAttribute('aria-hidden', 'true'); s.textContent = c === ' ' ? ' ' : c; return s; });
  introH.textContent = ''; chars.forEach(c => introH.appendChild(c));
  const end = sec.querySelector('.end');
  const t0 = performance.now();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const blur = (d, wide) => Math.round(Math.min(3, Math.max(0, (d - 300)/260))*(1 - wide));  /* whole pixels only: each change repaints the pane */
  function render(){
    /* the camera floats very slightly even when you stop scrolling, so the scene never looks frozen */
    const t = (performance.now() - t0)/1000, fy = still ? 0 : Math.sin(t*.4)*.25, fp = still ? 0 : Math.sin(t*.3 + 1.3)*.18;
    world.style.transform = `translateZ(${-cam.dist}px) rotateX(${(cam.pitch + fp).toFixed(3)}deg) rotateY(${(cam.yaw + fy).toFixed(3)}deg) translate3d(${-cam.tx}px,${-cam.ty}px,${-cam.tz}px)`;
    const flash = cam.ignite < 1 ? Math.sin(cam.ignite*Math.PI)*2.6 + cam.ignite*.7 : .7;
    spark.style.transform = `translate3d(${START}px,0px,0px) scale(${flash.toFixed(3)})`; spark.style.opacity = Math.min(1, cam.ignite*3).toFixed(3);
    ext.style.transform = `translate3d(${START + LEN}px,0px,0px) scaleX(${cam.tail})`;
    tip.style.transform = `translate3d(${START + LEN + EXT*cam.tail}px,0px,0px) scale(${(1 + cam.end*.6).toFixed(3)})`; tip.style.opacity = cam.tail > .01 ? 1 : 0;
    end.classList.toggle('on', cam.end > .5);
    /* the title recedes into the dark as you scroll: it shrinks a little, its letters spread and go soft */
    const out = 1 - cam.intro; intro.style.opacity = cam.intro.toFixed(3); intro.style.transform = `scale(${(1 - out*.12).toFixed(3)})`;
    introH.style.letterSpacing = (-.045 + out*.14).toFixed(4) + 'em'; introH.style.filter = out > .01 ? `blur(${(out*8).toFixed(1)}px)` : 'none';
    view.style.opacity = (1 - cam.intro).toFixed(3);   /* on the wrapper, not .world: opacity on a 3D element flattens it */
    saber.style.transform = `translate3d(${START}px,0px,0px) scaleX(${cam.draw})`;
    saberR.style.transform = `translate3d(${START}px,${2*FLOOR}px,0px) scaleX(${cam.draw})`;
    const reach = 1500*Math.max(1, cam.dist/980);   /* fog reaches further as the camera pulls back */
    const wide = Math.min(1, Math.max(0, (cam.dist - 1300)/1400)), tipX = START + LEN*cam.draw;
    saberR.style.opacity = (.13*(1 - wide)).toFixed(3);
    panes.forEach(p => { const lit = tipX >= p.x - 4 ? 1 : 0;
      /* each moment stays dim until the laser reaches it, then brightens and its node pulses */
      p.on += ((lit ? 1 : .3) - p.on)*.1;
      const d = Math.abs(p.x - cam.tx), o = Math.max(.08, Math.min(1, 1.35 - d/reach))*p.on;
      p.pane.style.opacity = o.toFixed(3); p.ref.style.opacity = (o*p.rk*(1 - wide*.85)).toFixed(3);
      const b = blur(d, wide); if(b !== p.b){ p.b = b; p.pane.style.filter = b ? `blur(${b}px)` : 'none'; }   /* focus pull */
      if(lit !== p.lit){ p.lit = lit; p.pane.style.setProperty('--rim', lit); p.node.classList.toggle('lit', !!lit); } });
    const i = cam.draw > .99 ? EV.length - 1 : Math.max(0, Math.min(EV.length - 1, Math.round((cam.tx - X0)/GAP)));
    /* on the wide shots the dates are all lit once the line is, none before; up close they light as you pass each pane */
    ticks.forEach((t, j) => t.classList.toggle('on', cam.dist > 2500 ? cam.draw > .99 : j <= i));
  }
  render();
  /* render every frame while the section is on screen, so the float and banking keep moving between scrolls */
  let onScreen = false; new IntersectionObserver(es => { onScreen = es[0].isIntersecting; }).observe(sec);
  (function loop(){ requestAnimationFrame(loop); if(onScreen) render(); })();

  const skip = sec.querySelector('.skip');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
    Object.assign(cam, {...WIDE, draw:1, ignite:1, intro:0}); render(); skip.remove(); return; }
  gsap.registerPlugin(ScrollTrigger);
  const upTo = i => Math.min(1, (i*GAP + 40)/LEN);   /* the laser reaching pane i, plus a hair past its node */
  const tl = gsap.timeline({defaults:{ease:'power2.inOut'},
    scrollTrigger:{trigger:sec, start:'top top', end:'+=1100%', pin:true, scrub:1.6}});
  /* 1. (Mason 2026-11-29) a full-screen "Our story"; it clears to the whole timeline nearly head on with only the dotted
     path; one point of light ignites and a short burst of laser reaches the first moment; the camera zooms in on it head on,
     and only then starts moving around the panes in 3D, following the laser */
  /* the title's letters rise out of a blur when the page opens */
  gsap.fromTo(chars, {yPercent:70, opacity:0, filter:'blur(14px)'}, {yPercent:0, opacity:1, filter:'blur(0px)', duration:1.4, stagger:.06, ease:'expo.out', delay:.25});
  tl.to(cam, {intro:0, duration:1, ease:'power2.in'}, .2)
    .to(cam, {ignite:1, duration:.5, ease:'power2.out'}, 1.3)
    .to(cam, {draw:upTo(0), duration:.5, ease:'power2.out'}, 1.65)
    .to(cam, {dist:Math.round(LEN*.6), yaw:-3, pitch:4, duration:1.9, ease:'sine.inOut'}, 1.2)
    .to(cam, {tx:X0, ty:-430, tz:0, yaw:0, pitch:0, dist:1150, duration:2.2, ease:'sine.inOut'}, '>+.25');
  /* 2. the flight: glide to each event, alternating sides and heights like a drone weaving past exhibits */
  EV.forEach((e, i) => { const up = i % 2 === 0; if(!i) return;
    /* each move starts before the last one fully settles, so the camera glides through instead of stopping and starting */
    tl.to(cam, {tx:X0 + i*GAP, ty:up ? -420 : 270, tz:panes[i].z + 30, yaw:up ? -36 : 32, pitch:up ? 13 : -10, dist:1000, duration:1.7, ease:'sine.inOut'}, '-=.35');
    /* pane by pane (Mason's pick over one full sweep): the laser leads the camera, reaching each moment just before the camera settles on it */
    tl.to(cam, {draw:upTo(i), duration:1.2, ease:'power1.inOut'}, '<'); });
  /* 3. the pull back over the whole line */
  tl.to(cam, {...WIDE, dist:Math.round(LEN*.8), duration:2.6, ease:'sine.inOut'}, '-=.35');
  tl.to(cam, {draw:1, duration:1.2, ease:'power2.out'}, '<');   /* the whole line lit at once is the closing payoff */
  /* 4. the ending: the camera follows the line past Next into the dark until it ends in a point of light, and that's where you come in */
  tl.to(cam, {tx:TIPX, ty:-40, tz:0, yaw:-28, pitch:8, dist:1500, duration:2.6, ease:'sine.inOut'})
    .to(cam, {tail:1, duration:2.3, ease:'power1.inOut'}, '<+.3')
    .to(cam, {end:1, duration:.6}, '>-.2').to({}, {duration:.6});
  /* Skip jumps straight past the flight */
  skip.addEventListener('click', () => { const y = tl.scrollTrigger.end + 2; window.__lenis ? window.__lenis.scrollTo(y, {immediate:true}) : scrollTo(0, y); });
})();
/* the flight's pin is created after main.js's triggers, so put them back in page order before measuring */
ScrollTrigger.sort(); ScrollTrigger.refresh();
