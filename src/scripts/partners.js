// Partners on computers: "follow the food". Sources on the left, FeedForward in the middle, destinations on the right,
// joined by ink lines that draw as the camera follows one load of food through. Built from the Partners markup.
// Phones (under 760px) skip this and keep the stacked flow from main.js.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

(function(){
  const sec = document.querySelector('.pfly'); if(!sec || innerWidth < 760) return;
  const read = li => { const img = li.querySelector('.fl img'), fn = li.querySelector('.fn');
    return {name:fn.firstChild.textContent, logo:img && img.getAttribute('src'), mono:img ? '' : li.querySelector('.fl').textContent,
      day:li.dataset.day || '', photo:li.dataset.photo || '', pos:li.dataset.pos || '50% 50%'}; };
  const SRC = [...document.querySelectorAll('.fcol.src .fnode')].map(read), DST = [...document.querySelectorAll('.fcol.dst .fnode')].map(read);
  const SX = -1500, DX = 1500, Y = [-650, 0, 650], Z = [40, -60, 20], HUB = 160, HALF = 220;
  const world = sec.querySelector('.world'), view = sec.querySelector('.view'), intro = sec.querySelector('.pf-intro');
  const hl = intro.querySelector('.hl'), hr = intro.querySelector('.hr'), line = intro.querySelector('.pf-line'), sub = intro.querySelector('p');
  const el = (cls, tag) => { const d = document.createElement(tag || 'div'); d.className = 'o ' + cls; world.appendChild(d); return d; };
  const add = (p, tag, cls, txt) => { const d = document.createElement(tag); if(cls) d.className = cls; if(txt) d.textContent = txt; p.appendChild(d); return d; };
  const place = (d, x, y, z) => d.style.transform = `translate3d(${x}px,${y}px,${z}px)`;

  /* the ink lines live on one flat sheet at the back; each has a dotted guide under it */
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'o pwires'); svg.setAttribute('width', '1'); svg.setAttribute('height', '1'); world.appendChild(svg); place(svg, 0, 0, -2);
  const curve = (x1, y1, x2, y2) => { const m = (x1 + x2)/2; return `M${x1} ${y1} C ${m} ${y1}, ${m} ${y2}, ${x2} ${y2}`; };
  const wire = (d, i) => {
    const g = document.createElementNS(NS, 'path'); g.setAttribute('d', d); g.setAttribute('class', 'pwg'); svg.appendChild(g);
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', 'pw'); p.setAttribute('pathLength', '1'); p.id = 'pw' + i;
    p.style.strokeDasharray = '1'; p.style.strokeDashoffset = '1'; svg.appendChild(p);
    const b = document.createElementNS(NS, 'circle'); b.setAttribute('r', '6'); b.setAttribute('class', 'bead'); b.style.opacity = 0;
    const m = document.createElementNS(NS, 'animateMotion'); m.setAttribute('dur', (3.4 + (i % 3)*.6) + 's'); m.setAttribute('repeatCount', 'indefinite'); m.setAttribute('begin', (-i*.5) + 's');
    const mp = document.createElementNS(NS, 'mpath'); mp.setAttribute('href', '#pw' + i); m.appendChild(mp); b.appendChild(m); svg.appendChild(b);
    return {p, b};
  };
  const ins = SRC.map((s, i) => wire(curve(SX + HALF, Y[i], -HUB, 0), i));
  const outs = DST.map((s, i) => wire(curve(HUB, 0, DX - HALF, Y[i]), i + 3));

  /* one paper pane per partner: what it is, a real photo where we have one (logo otherwise), name, and pickup day */
  const pane = (s, x, y, z, kicker) => {
    const p = el('pp'); add(p, 'span', 'pk', kicker);
    if(s.photo){ const im = add(add(p, 'figure'), 'img'); im.src = s.photo; im.alt = ''; im.style.objectPosition = s.pos; }
    else { const im = add(add(p, 'div', 'big'), 'img'); im.src = s.logo; im.alt = ''; }
    const row = add(p, 'div', 'prow'), pl = add(row, 'span', 'pl' + (s.logo ? '' : ' mono'), s.logo ? '' : s.mono);
    if(s.logo){ const im = add(pl, 'img'); im.src = s.logo; im.alt = ''; }
    const t = add(row, 'div'); add(t, 'b', '', s.name); if(s.day) add(t, 'span', 'pd', s.day);
    place(p, x, y - 222, z); return {p, x, y};
  };
  const panes = [...SRC.map((s, i) => pane(s, SX, Y[i], Z[i], 'Food comes from')), ...DST.map((s, i) => pane(s, DX, Y[i], Z[i], 'Food goes to'))];
  const hub = el('phub'); add(hub, 'img').src = '/img/logo.svg'; place(hub, 0, 0, 30);
  const stat = el('pstat3'); add(stat, 'strong', '', '2,000+ lbs'); add(stat, 'span', '', "of bagels donated by Bruegger's and New York Bagel and Deli"); place(stat, 0, 200, 30);

  /* camera: orbit a target point (same rig as Our story) */
  const WIDE = {tx:0, ty:0, tz:0, yaw:0, pitch:0, dist:2500};
  const cam = {...WIDE, intro:1, stat:0, beads:0, i0:0, i1:0, i2:0, o0:0, o1:0, o2:0};
  function render(){
    world.style.transform = `translateZ(${-cam.dist}px) rotateX(${cam.pitch}deg) rotateY(${cam.yaw}deg) translate3d(${-cam.tx}px,${-cam.ty}px,${-cam.tz}px)`;
    /* the title parts like a pair of doors (sources go left, destinations go right) and the ink line pulls in from both ends */
    const out = 1 - cam.intro; intro.style.opacity = Math.min(1, cam.intro*1.8).toFixed(3);
    hl.style.transform = `translateX(${(-out*46).toFixed(2)}vw)`; hr.style.transform = `translateX(${(out*46).toFixed(2)}vw)`;
    line.style.transform = `scaleX(${(1 - out).toFixed(3)})`; line.style.transformOrigin = '50% 50%';
    view.style.opacity = (1 - cam.intro*.85).toFixed(3);
    [cam.i0, cam.i1, cam.i2].forEach((v, i) => ins[i].p.style.strokeDashoffset = (1 - v).toFixed(4));
    [cam.o0, cam.o1, cam.o2].forEach((v, i) => outs[i].p.style.strokeDashoffset = (1 - v).toFixed(4));
    [...ins, ...outs].forEach(w => w.b.style.opacity = cam.beads.toFixed(3));
    stat.style.opacity = cam.stat.toFixed(3);
    const reach = 1700*Math.max(1, cam.dist/1100);   /* panes far from where the camera looks fade back */
    panes.forEach(q => { const d = Math.hypot(q.x - cam.tx, (q.y - cam.ty)*.6); q.p.style.opacity = Math.max(.25, Math.min(1, 1.4 - d/reach)).toFixed(3); });
  }
  render();

  const skip = sec.querySelector('.skip');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
    Object.assign(cam, {intro:0, stat:1, beads:1, i0:1, i1:1, i2:1, o0:1, o1:1, o2:1}); render(); skip.remove(); return; }
  gsap.registerPlugin(ScrollTrigger);
  /* entrance: an ink line draws left to right and writes the title as it goes, the way the lines carry the food */
  gsap.timeline({delay:.2})
    .fromTo(line, {scaleX:0, transformOrigin:'0 50%'}, {scaleX:1, duration:1.1, ease:'power3.inOut'})
    .fromTo(intro.querySelector('h2'), {clipPath:'inset(-10% 100% -20% 0)'}, {clipPath:'inset(-10% 0% -20% 0)', duration:1.1, ease:'power3.inOut'}, 0)
    .fromTo(sub, {y:16, opacity:0}, {y:0, opacity:1, duration:.8, ease:'power2.out'}, .8)
    .add(() => { line.style.transform = ''; intro.querySelector('h2').style.clipPath = 'none'; render(); });   /* unclip so the halves can slide apart */
  const tl = gsap.timeline({defaults:{ease:'sine.inOut'}, onUpdate:render,
    scrollTrigger:{trigger:sec, start:'top top', end:'+=900%', pin:true, scrub:1.6}});
  const at = (x, y, side) => ({tx:x, ty:y, tz:0, yaw:side*22, pitch:y < 0 ? 7 : y > 0 ? -5 : 2, dist:820});
  /* 1. the title clears to the whole network with only the dotted guides */
  tl.to(cam, {intro:0, duration:1, ease:'power2.in'}, .2);
  /* 2. the sources, top to bottom; as the camera leaves each one, its line draws toward FeedForward */
  tl.to(cam, {...at(SX, Y[0], 1), duration:1.8}, '>+.2');
  tl.to(cam, {...at(SX, Y[1], 1), duration:1.4}).to(cam, {i0:1, duration:1.4, ease:'power1.inOut'}, '<');
  tl.to(cam, {...at(SX, Y[2], 1), duration:1.4}).to(cam, {i1:1, duration:1.4, ease:'power1.inOut'}, '<');
  /* 3. ride the line into FeedForward; the bagel number comes up */
  tl.to(cam, {tx:0, ty:60, tz:0, yaw:0, pitch:2, dist:1350, duration:1.8}).to(cam, {i2:1, duration:1.5, ease:'power1.inOut'}, '<')
    .to(cam, {stat:1, duration:.6}, '>-.3').to({}, {duration:.4});
  /* 4. out to each place the food goes */
  DST.forEach((s, i) => tl.to(cam, {...at(DX, Y[i], -1), duration:i ? 1.4 : 1.8}).to(cam, {['o' + i]:1, duration:1.3, ease:'power1.inOut'}, '<'));
  /* 5. pull back: the whole network, food flowing along every line */
  tl.to(cam, {...WIDE, dist:2300, duration:2.2}).to(cam, {beads:1, duration:.8}, '>-.6').to({}, {duration:.8});
  skip.addEventListener('click', () => { const y = tl.scrollTrigger.end + 2; window.__lenis ? window.__lenis.scrollTo(y, {immediate:true}) : scrollTo(0, y); });
})();
ScrollTrigger.sort(); ScrollTrigger.refresh();
