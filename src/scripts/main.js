// Site motion: smooth scroll, shaders, scroll-driven sections. Ported verbatim from the approved reference;
// the libraries now come from npm instead of the CDN, at the same versions (GSAP 3.12.5, Lenis 1.1.13).
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
window.gsap = gsap;
window.ScrollTrigger = ScrollTrigger;
window.Lenis = Lenis;

(function(){
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasG = !!window.gsap;
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));

/* split helpers */
function splitChars(el){
  el.querySelectorAll('.line > span').forEach(s => {
    const t = s.textContent; s.textContent = '';
    for (const c of t){ const e = document.createElement('span'); e.className='ch'; e.textContent = c === ' ' ? ' ' : c; s.appendChild(e); }
  });
}
function splitWords(el){
  const nodes = Array.from(el.childNodes); el.textContent = '';
  nodes.forEach(n => {
    if(n.nodeType === 3){
      n.textContent.split(/(\s+)/).forEach(part => {
        if(!part) return;
        if(/^\s+$/.test(part)){ el.appendChild(document.createTextNode(' ')); return; }
        const e = document.createElement('span'); e.className='w'; e.textContent = part; el.appendChild(e);
      });
    } else { n.classList.add('w'); el.appendChild(n); }
  });
}
splitWords($('#say'));

/* footer wordmark letters */
const wordEl = $('#word');
'FeedForward'.split('').forEach(c => { const s=document.createElement('span'); s.textContent=c; s.setAttribute('aria-hidden','true'); wordEl.appendChild(s); });

/* odometers */
$$('.odo').forEach(o => { const col=document.createElement('span'); for(let i=0;i<10;i++){const d=document.createElement('span'); d.textContent=i; col.appendChild(d);} o.appendChild(col); if(!hasG||reduce) col.style.transform='translateY(-'+(o.dataset.n*10)+'%)'; });

/* shaders: one program, two canvases (hero, sideways process) with lerped palettes */
const PAL = {
  hero:    [[.02,.06,.045],[.05,.20,.14],[.22,.50,.34],[.93,.74,.46]],
  intro:   [[.015,.035,.03],[.04,.13,.10],[.14,.34,.26],[.70,.62,.42]],
  recover: [[.06,.03,.015],[.27,.13,.05],[.58,.35,.15],[.99,.85,.60]],
  pack:    [[.015,.05,.035],[.06,.25,.16],[.30,.60,.40],[.86,.93,.70]],
  deliver: [[.01,.035,.045],[.04,.17,.20],[.17,.45,.48],[.92,.80,.55]],
  ink:     [[.008,.016,.024],[.035,.07,.10],[.13,.25,.31],[.80,.76,.60]],
  schools: [[.008,.035,.045],[.03,.15,.19],[.13,.40,.44],[.90,.86,.64]],
  policy:  [[.045,.018,.016],[.20,.075,.055],[.52,.24,.14],[.98,.82,.56]],
  commune: [[.012,.045,.028],[.055,.21,.125],[.27,.54,.35],[.90,.95,.72]],
  paper:   [[.986,.988,.976],[.87,.906,.862],[.616,.744,.66],[.946,.966,.936]]
};
const lerp=(a,b,t)=>a+(b-a)*t;
const mixPal=(A,B,t)=>A.map((c,i)=>c.map((v,j)=>lerp(v,B[i][j],t)));
let hzProg = 0;
function makeShader(c, palFn, scrollFn, activeFn, vig, speed){
  vig = vig === undefined ? .55 : vig;
  speed = speed === undefined ? 1 : speed;
  const gl = c.getContext('webgl', {antialias:false, premultipliedAlpha:false});
  if(!gl) return;
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;uniform vec2 r;uniform float t;uniform vec2 m;uniform float s;uniform vec3 c0;uniform vec3 c1;uniform vec3 c2;uniform vec3 c3;uniform float v;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
  float fbm(vec2 p){float v=0.,a=.5;mat2 R=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){v+=a*n(p);p=R*p*2.02;a*=.5;}return v;}
  void main(){
    vec2 uv=gl_FragCoord.xy/r; vec2 p=(gl_FragCoord.xy-.5*r)/r.y;
    p*=1.6+s*1.2; p.x+=s*1.4; p.y+=s*.3;
    vec2 mm=(m-.5)*vec2(r.x/r.y,1.);
    vec2 q=vec2(fbm(p+t*.045),fbm(p+vec2(5.2,1.3)-t*.035));
    float d=length(p*.9-mm); q+=.35*exp(-d*2.6)*vec2(cos(t*.7),sin(t*.7));
    vec2 w=vec2(fbm(p+3.*q+vec2(1.7,9.2)+t*.03),fbm(p+3.*q+vec2(8.3,2.8)-t*.025));
    float f=fbm(p+3.4*w);
    vec3 col=mix(c0,c1,smoothstep(.15,.62,f));
    col=mix(col,c2,smoothstep(.5,.95,length(w)*f*1.1));
    col=mix(col,c3,smoothstep(.62,.98,f*f*1.55)*.6);
    col*=1.-v*pow(length(uv-vec2(.5,.45)),1.6);
    col+=(h(gl_FragCoord.xy+fract(t))-.5)*.035;
    gl_FragColor=vec4(col,1.);
  }`;
  function sh(type, src){ const o=gl.createShader(type); gl.shaderSource(o,src); gl.compileShader(o); return o; }
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr,'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const U = n => gl.getUniformLocation(pr,n);
  const uV=U('v'), uR=U('r'), uT=U('t'), uM=U('m'), uS=U('s'), uC=[U('c0'),U('c1'),U('c2'),U('c3')];
  let mx=.5,my=.5,tx=.5,ty=.5;
  addEventListener('pointermove', e => { tx=e.clientX/innerWidth; ty=1-e.clientY/innerHeight; });
  function size(){ const k=Math.min(devicePixelRatio,1.5)*.7; c.width=Math.round(c.clientWidth*k); c.height=Math.round(c.clientHeight*k); gl.viewport(0,0,c.width,c.height); }
  size(); addEventListener('resize', size);
  const t0 = performance.now();
  function frame(now){
    requestAnimationFrame(frame);
    if(!activeFn()) return;
    mx+=(tx-mx)*.04; my+=(ty-my)*.04;
    const P = palFn();
    gl.uniform1f(uV, vig); gl.uniform2f(uR,c.width,c.height); gl.uniform1f(uT, reduce ? 12 : 4 + (now-t0)/1000*speed); gl.uniform2f(uM,mx,my); gl.uniform1f(uS, scrollFn());
    P.forEach((col,i)=>gl.uniform3f(uC[i],col[0],col[1],col[2]));
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  requestAnimationFrame(frame);
}
makeShader($('#gl0'), () => PAL.paper, () => 0, () => scrollY < innerHeight*1.4, .12, .6);
(function(){
  const c = $('#gl2'); let on = false;
  new IntersectionObserver(es => { on = es[0].isIntersecting; }).observe($('.hz'));
  const seq = [PAL.intro, PAL.recover, PAL.pack, PAL.deliver];
  makeShader(c, () => { const x = hzProg*(seq.length-1); const i = Math.min(seq.length-2, Math.floor(x)); return mixPal(seq[i], seq[i+1], gsap.utils ? gsap.utils.clamp(0,1,x-i) : x-i); }, () => hzProg, () => on);
})();

/* cursor + magnetic buttons */
(function(){
  const cur = $('.cursor'); let x=innerWidth/2,y=innerHeight/2,cx=x,cy=y;
  addEventListener('pointermove', e => { x=e.clientX; y=e.clientY; });
  (function loop(){ cx+=(x-cx)*.2; cy+=(y-cy)*.2; cur.style.transform=`translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); })();
  $$('a, button').forEach(a => { a.addEventListener('pointerenter', () => cur.classList.add('big')); a.addEventListener('pointerleave', () => cur.classList.remove('big')); });
  if(reduce) return;
  $$('.mag').forEach(btn => {
    btn.addEventListener('pointermove', e => { const r=btn.getBoundingClientRect(); const dx=e.clientX-(r.left+r.width/2), dy=e.clientY-(r.top+r.height/2); btn.style.transform=`translate(${dx*.3}px,${dy*.4}px)`; });
    btn.addEventListener('pointerleave', () => { btn.style.transition='transform .6s cubic-bezier(.2,.9,.3,1.4)'; btn.style.transform=''; setTimeout(()=>btn.style.transition='',600); });
  });
})();

/* footer wordmark reacts to the pointer */
(function(){
  const letters = $$('#word span'); const st = letters.map(() => ({w:500,d:85}));
  let px=-9999, py=-9999;
  addEventListener('pointermove', e => { px=e.clientX; py=e.clientY; });
  (function loop(){
    letters.forEach((l,i) => {
      const r=l.getBoundingClientRect(); const dx=px-(r.left+r.width/2), dy=py-(r.top+r.height/2);
      const k=Math.max(0, 1-Math.hypot(dx,dy)/420);
      const tw=reduce?600:380+420*k, td=reduce?85:78+22*k;
      st[i].w+=(tw-st[i].w)*.12; st[i].d+=(td-st[i].d)*.12;
      l.style.setProperty('--w', st[i].w.toFixed(1)); l.style.setProperty('--d', st[i].d.toFixed(1));
    });
    requestAnimationFrame(loop);
  })();
})();

(function(){
  const f = document.getElementById('jform'); if(!f) return;
  f.addEventListener('submit', e => { e.preventDefault(); if(!f.reportValidity()) return; f.innerHTML = '<p class="thanks">Thanks. We\'ll email you the meeting date.</p>'; });
})();

if(!hasG || reduce){ $('#loader') && $('#loader').remove(); return; }

gsap.registerPlugin(ScrollTrigger);

/* touchscreens keep the phone's own native scrolling (never normalizeScroll: it moved scrolling onto the JS thread
   beside the shaders and made every page scroll chunky on iPhone). The address bar growing or shrinking no longer
   recalculates every scroll animation mid-scroll. Lenis only smooths wheels, so it is left off on touch. */
const touch = matchMedia('(pointer:coarse)').matches;
if(touch){
  ScrollTrigger.config({ignoreMobileResize:true});
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const id=a.getAttribute('href'); if(id.length>1 && $(id)){ e.preventDefault(); $(id).scrollIntoView({behavior:'smooth'}); } }));
}

/* smooth scroll */
if(window.Lenis && !touch){
  const lenis = new Lenis({lerp:.085, wheelMultiplier:1});
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t*1000));
  gsap.ticker.lagSmoothing(0);
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const id=a.getAttribute('href'); if(id.length>1 && $(id)){ e.preventDefault(); lenis.scrollTo($(id), {duration:1.6}); } }));
}

/* nav hides on the way down, returns on the way up; thin progress line */
ScrollTrigger.create({start:0, end:'max', onUpdate(self){
  gsap.to('.nav', {yPercent: self.direction === 1 && self.scroll() > innerHeight*.6 ? -120 : 0, duration:.5, ease:'power3.out', overwrite:'auto'});
  gsap.set('.progress', {scaleX: self.progress});
}});

/* statement slides over the hero like a sheet */
gsap.fromTo('.statement', {borderTopLeftRadius:44, borderTopRightRadius:44}, {borderTopLeftRadius:0, borderTopRightRadius:0, ease:'none', scrollTrigger:{trigger:'.statement', start:'top bottom', end:'top top', scrub:true}});


/* loader then hero */
gsap.set('.l1 > span', {xPercent:105});
gsap.set('.l2 > span', {xPercent:-105});
gsap.set('.disc', {scale:0, rotate:-140});
gsap.set('.mk-f, .mk-k', {y:150});
gsap.set('.tag', {opacity:0, y:14});
const counter = {v:0};
const intro = gsap.timeline();
intro.to(counter, {v:100, duration:1.3, ease:'power2.inOut', onUpdate(){ $('#loader .count').textContent = Math.round(counter.v); }})
     .to('#loader', {clipPath:'inset(0 0 100% 0)', duration:1, ease:'expo.inOut'})
     .set('#loader', {display:'none'})
     .to('.disc', {scale:1, rotate:0, duration:1.4, ease:'expo.out'}, '-=.6')
     .to('.mk-f', {y:0, duration:1.1, ease:'expo.out'}, '-=.95')
     .to('.mk-k', {y:0, duration:1.1, ease:'expo.out'}, '-=.95')
     .to('.l1 > span, .l2 > span', {xPercent:0, duration:1.3, ease:'expo.out'}, '-=1.05')
     .to('.tag', {opacity:1, y:0, duration:.9, ease:'power3.out'}, '-=.8')
     .from('.hero2 .hero-foot', {opacity:0, y:16, duration:.9, ease:'power3.out'}, '-=.7')
     .from('.nav', {opacity:0, duration:.8}, '<');

/* cover B idle motion: disc and words drift against the pointer */
(function(){
  const dx = gsap.quickTo('.disc', 'x', {duration:1.2, ease:'power3'}), dy = gsap.quickTo('.disc', 'y', {duration:1.2, ease:'power3'});
  const wx = gsap.quickTo('.lw', 'x', {duration:1.6, ease:'power3'}), wy = gsap.quickTo('.lw', 'y', {duration:1.6, ease:'power3'});
  addEventListener('pointermove', e => {
    if(scrollY > innerHeight*.3) return;
    const nx = e.clientX/innerWidth - .5, ny = e.clientY/innerHeight - .5;
    dx(nx*28); dy(ny*22); wx(-nx*14); wy(-ny*8);
  });
})();

/* cover B: words part, the logo disc becomes a window, the window opens onto the photos */
(function(){
  const disc = $('.disc'), mosaic = $('.mosaic');
  let cx = innerWidth/2, cy = innerHeight/2, r0 = 80, r1 = 1200;
  function measure(){
    const st = $('.stage').getBoundingClientRect(), d = disc.getBoundingClientRect();
    cx = d.left + d.width/2 - st.left; cy = d.top + d.height/2 - st.top; r0 = d.width/2;
    r1 = Math.hypot(Math.max(cx, innerWidth-cx), Math.max(cy, innerHeight-cy)) + 20;
  }
  measure();
  const clip = {r:0};
  const setClip = () => { mosaic.style.clipPath = `circle(${clip.r}px at ${cx}px ${cy}px)`; };
  setClip();
  gsap.set('.mosaic-cap', {y:30});
  /* phones: the reveal is played, not scrubbed. A flick on iPhone coasts at its own speed and a scrubbed clip-path
     can't keep up with it (jerky and too fast), so the first scroll plays it as one 1.2s motion while CSS sticky holds
     the stage; scrolling back to the top closes it again. */
  const phone = innerWidth < 760;
  function build(){
  const tl = gsap.timeline(phone ? {paused:true} : {scrollTrigger:{trigger:'.hero2', start:'top top', end:'bottom bottom', scrub:1, invalidateOnRefresh:true, onRefreshInit:measure}});
    tl.fromTo('.l1 > span', {xPercent:0, opacity:1}, {xPercent:-70, opacity:0, ease:'power2.in', duration:.35}, 0)
      .fromTo('.l2 > span', {xPercent:0, opacity:1}, {xPercent:70, opacity:0, ease:'power2.in', duration:.35}, 0)
      .fromTo('.tag, .hero2 .hero-foot', {opacity:1, y:0}, {opacity:0, duration:.2}, 0)
      .to(clip, {r:() => r0, duration:.12, ease:'none', onUpdate:setClip}, .08)
      .fromTo('.disc', {scale:1, opacity:1}, {scale:.6, opacity:0, duration:.22, ease:'power2.in', immediateRender:false}, .18)
      .to(clip, {r:() => r1, duration:.55, ease:'power2.inOut', onUpdate:setClip}, .22)
      .fromTo('.mosaic .ph img', {scale:1.35}, {scale:1.05, duration:.7, ease:'none', stagger:{each:.02, from:'center'}}, .22)
      .to('.mosaic-cap', {opacity:1, y:0, duration:.18, ease:'power2.out'}, .78);
    if(phone) ScrollTrigger.create({trigger:'.hero2', start:'top top-=8',
      onEnter(){ measure(); tl.timeScale(tl.duration()/1.2).play(); },
      onLeaveBack(){ tl.timeScale(tl.duration()/.8).reverse(); }});
    ScrollTrigger.refresh();
  }
  if(intro.progress() === 1) build(); else intro.eventCallback('onComplete', build);
})();

/* statement words light up */
gsap.fromTo('#say .w', {opacity:.14}, {opacity:1, ease:'none', stagger:.08, scrollTrigger:{trigger:'.statement', start:'top 70%', end:'bottom 55%', scrub:true}});

/* marquee with scroll velocity */
const loops = $$('.row').map(r => {
  const dir = +r.dataset.dir;
  return dir > 0 ? gsap.fromTo(r, {xPercent:0}, {xPercent:-50, duration:30, ease:'none', repeat:-1})
                 : gsap.fromTo(r, {xPercent:-50}, {xPercent:0, duration:30, ease:'none', repeat:-1});
});
const skewTo = gsap.quickTo('.row', 'skewX', {duration:.5, ease:'power3'});
ScrollTrigger.create({onUpdate(self){
  const v = self.getVelocity(); const k = gsap.utils.clamp(-1,1,v/2500);
  skewTo(-k*8);
  loops.forEach(l => { gsap.to(l, {timeScale: 1 + Math.abs(k)*5, duration:.2, overwrite:true}); gsap.to(l, {timeScale:1, duration:1.2, delay:.25, ease:'power2.out'}); });
}});

/* pinned horizontal process */
const track = $('.track');
/* phones: a native swipe carousel instead of a pin (a vertical swipe driving a sideways slide never feels right
   under a thumb). The track scrolls sideways with CSS snap, the shader follows the swipe, each step's photo and
   text play in as it lands, and a small hint shows it swipes until the first swipe. */
const hzPhone = innerWidth < 760;
if(hzPhone){
  const sec = $('.hz');
  const cue = $('.panel.intro p', sec); if(cue) cue.textContent = cue.textContent.replace('Keep scrolling.', 'Swipe through.');
  /* the hint stays on every step: the dot slides the way you can swipe (back, on the last step) and the step dots show where you are */
  const steps = $$('.panel', track).length;
  const hint = document.createElement('div'); hint.className = 'hz-hint'; hint.setAttribute('aria-hidden', 'true');
  hint.innerHTML = '<span>Swipe</span><i></i><b>' + '<em></em>'.repeat(steps) + '</b>'; sec.appendChild(hint);
  const dots = [...hint.querySelectorAll('em')];
  const mark = () => { hzProg = track.scrollLeft / Math.max(1, track.scrollWidth - track.clientWidth);
    const k = Math.round(hzProg*(steps - 1)); dots.forEach((d, j) => d.classList.toggle('now', j === k)); hint.classList.toggle('back', k === steps - 1); };
  mark(); ScrollTrigger.create({trigger:sec, start:'top 45%', once:true, onEnter(){ hint.classList.add('on'); }});
  track.addEventListener('scroll', mark, {passive:true});
  $$('.panel:not(.intro)', track).forEach(p => {
    const ph = p.querySelector('.ph'), tl = gsap.timeline({paused:true});
    if(ph) tl.fromTo(ph, {clipPath:'inset(100% 0% 0% 0% round 18px)'}, {clipPath:'inset(0% 0% 0% 0% round 18px)', duration:.9, ease:'power3.out'}, 0)
             .fromTo(ph.querySelector('img'), {scale:1.18}, {scale:1.04, duration:1.4, ease:'power2.out'}, 0);
    tl.fromTo(p.querySelectorAll('.num, .kicker, h3, .d'), {y:40, opacity:0}, {y:0, opacity:1, stagger:.08, duration:.7, ease:'power3.out'}, .2);
    new IntersectionObserver(es => { if(es[0].isIntersecting) tl.play(); }, {root:track, threshold:.55}).observe(p);
  });
}
const hz = hzPhone ? null : gsap.to(track, {x:() => -(track.scrollWidth - innerWidth), ease:'none', scrollTrigger:{trigger:'.hz', pin:true, scrub:touch ? true : 1, anticipatePin:touch ? 1 : 0, end:() => '+=' + (track.scrollWidth - innerWidth), invalidateOnRefresh:true, onUpdate(self){ hzProg = self.progress; }}});
if(!hzPhone) $$('.panel:not(.intro)').forEach(p => {
  const ph = p.querySelector('.ph');
  if(ph){
  gsap.fromTo(ph, {clipPath:'inset(100% 0% 0% 0% round 18px)'}, {clipPath:'inset(0% 0% 0% 0% round 18px)', ease:'none', scrollTrigger:{trigger:p, containerAnimation:hz, start:'left 85%', end:'left 25%', scrub:true}});
  gsap.fromTo(ph.querySelector('img'), {xPercent:-10, scale:1.18}, {xPercent:10, scale:1.04, ease:'none', scrollTrigger:{trigger:p, containerAnimation:hz, start:'left right', end:'right left', scrub:true}});
  }
  gsap.from(p.querySelectorAll('.num, .kicker, h3, .d'), {y:80, opacity:0, stagger:.08, ease:'power3.out', scrollTrigger:{trigger:p, containerAnimation:hz, start:'left 70%', end:'left 30%', scrub:true}});
});
/* inline photos in the statement open up as the words light */
gsap.from('.inl', {width:0, ease:'none', scrollTrigger:{trigger:'.statement', start:'top 75%', end:'center 55%', scrub:true}});

/* card photos ease out of a slight zoom */
$$('.card .ph img').forEach(img => gsap.fromTo(img, {scale:1.14}, {scale:1, ease:'none', scrollTrigger:{trigger:img.closest('.card'), start:'top bottom', end:'bottom top', scrub:true}}));

/* photo reel drifts left; speeds up and leans with scroll velocity */
const reel = gsap.fromTo('.reel-row', {xPercent:0}, {xPercent:-50, duration:60, ease:'none', repeat:-1});
const reelSkew = gsap.quickTo('.reel-row', 'skewX', {duration:.6, ease:'power3'});
ScrollTrigger.create({trigger:'.reel', start:'top bottom', end:'bottom top', onUpdate(self){
  const k = gsap.utils.clamp(-1,1,self.getVelocity()/2500);
  reelSkew(-k*5);
  gsap.to(reel, {timeScale: 1 + Math.abs(k)*6, duration:.2, overwrite:true});
  gsap.to(reel, {timeScale:1, duration:1.4, delay:.25, ease:'power2.out'});
}});

/* stacking cards */
const cards = $$('.card');
cards.forEach((c,i) => {
  const next = cards[i+1]; if(!next) return;
  gsap.to(c, {scale:.9, filter:'brightness(.55)', ease:'none', scrollTrigger:{trigger:next, start:'top bottom', end:'top 20%', scrub:true}});
});
cards.forEach(c => gsap.from(c.querySelector('h3'), {yPercent:40, opacity:0, duration:1.1, ease:'expo.out', scrollTrigger:{trigger:c, start:'top 75%'}}));

/* beyond the pickups: an ink route runs down past each lane, dotted ahead of you, with a kraft dot on its tip.
   When the drawn line reaches a stop, the dot fills, the paper word rolls up and lifts off the page, and the page takes that lane's tint. */
(function(){
  const sec = $('.rt'); if(!sec) return;
  /* phones (Mason's pick 2026-11-29): the three lanes become one sentence that rewrites its ending as you scroll.
     CSS sticky holds the stage; each swap is a timed roll, never scrubbed, so a flick can't make it jerky. */
  if(innerWidth < 760){
    const TINT = ['#DCE7E4', '#EEDFD2', '#DDE8D6'];
    const lanes = $$('.rt-lane', sec).map(l => ({w:$('.rt-word', l).textContent, ph:l.dataset.ph, h:$('h3', l).textContent, t:$('p', l).textContent, tags:$$('.rt-tags li', l).map(x => x.textContent)}));
    const box = document.createElement('div'); box.className = 'rtm';
    box.innerHTML = '<div class="rtm-st"><span class="rtm-k"></span><p class="rtm-lead"></p><div class="rtm-ph" aria-live="polite"></div>'
      + '<div class="rtm-d"><h3></h3><p></p><div class="rtm-tags"></div></div><div class="rtm-bar">' + lanes.map(() => '<span></span>').join('') + '<i><b></b></i></div></div>';
    $('.rtm-k', box).textContent = $('.rt-intro h2', sec).textContent;
    $('.rtm-lead', box).textContent = $('.rt-intro p', sec).textContent.replace(/\s*change that\.\s*$/, '');
    $$('.rtm-bar span', box).forEach((s, i) => s.textContent = lanes[i].w);
    sec.classList.add('rt-m'); sec.appendChild(box);
    const st = $('.rtm-st', box), ph = $('.rtm-ph', box), det = $('.rtm-d', box), bar = $$('.rtm-bar span', box), fill = $('.rtm-bar b', box);
    const split = t => t.split(' ').map(w => '<span class="rtm-w">' + [...w].map(c => '<span class="rtm-c">' + c + '</span>').join('') + '</span>').join(' ');
    let cur = -1;
    function set(i){
      if(i === cur) return; const first = cur < 0; cur = i;
      gsap.to(st, {backgroundColor:TINT[i], duration:.9, ease:'power2.out', overwrite:true});
      bar.forEach((b, j) => b.classList.toggle('on', j === i));
      gsap.to(fill, {width:((i + 1)/lanes.length*100) + '%', duration:.6, ease:'power3.out', overwrite:true});
      const swap = () => {
        ph.innerHTML = split(lanes[i].ph);
        $('h3', det).textContent = lanes[i].h; $('p', det).textContent = lanes[i].t;
        $('.rtm-tags', det).innerHTML = ''; lanes[i].tags.forEach((t, j) => { if(j) $('.rtm-tags', det).appendChild(document.createElement('i')); $('.rtm-tags', det).appendChild(document.createTextNode(t)); });
        gsap.fromTo($$('.rtm-c', ph), {yPercent:115}, {yPercent:0, stagger:.022, duration:.7, ease:'power3.out'});
        gsap.fromTo(det, {y:14, opacity:0}, {y:0, opacity:1, duration:.55, delay:.25, ease:'power2.out', overwrite:true});
      };
      const out = $$('.rtm-c', ph); gsap.killTweensOf(out);
      if(first || !out.length) swap(); else gsap.to(out, {yPercent:-115, stagger:.01, duration:.3, ease:'power2.in', onComplete:swap});
    }
    set(0);
    ScrollTrigger.create({trigger:box, start:'top top', end:'bottom bottom', onUpdate(self){ set(Math.min(lanes.length - 1, Math.floor(self.progress*lanes.length))); }});
    return;
  }
  const svg = $('.rt-svg', sec), path = $('.rt-ink', sec), ghost = $('.rt-ghost', sec), rider = $('.rt-rider', sec), ln = $$('.rt-lane', sec);
  const TINT = ['#DCE7E4', '#EEDFD2', '#DDE8D6'], BASE = '#E7EBE3';
  const nodes = ln.map(() => { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 7); c.setAttribute('class', 'rt-node'); svg.appendChild(c); return c; });
  let at = [], L = 0;
  const wordMid = l => { const w = $('.rt-word', l); return w.offsetTop + w.offsetHeight/2; };
  const narrow = () => sec.clientWidth < 760;
  /* the wide S crosses the page halfway between two stops, so each gap is sized to put that crossing below the
     lane above it; the line never runs through text at any width. On phones it runs straight down the left edge. */
  function space(){
    /* the first curve (title to first stop) gets the same proportions as the rest, so it isn't squashed into a hook */
    const W = sec.clientWidth;
    if(narrow()){ /* phones: each crossing gets a gap tall enough for a full, unhurried S */
      $('.rt-intro', sec).style.marginBottom = Math.round((W/2 - 12)*1.3) + 'px';
      ln.forEach((l, k) => { if(k < ln.length - 1) l.style.marginBottom = Math.round(Math.max(innerHeight*.22, (W - 24)*.78)) + 'px'; });
      return;
    }
    $('.rt-intro', sec).style.marginBottom = Math.max(innerHeight*.14, W*.25*1.25 - wordMid(ln[0]) - 40) + 'px';
    ln.forEach((l, k) => { if(k === ln.length - 1) return;
      l.style.marginBottom = Math.max(innerHeight*.22, l.offsetHeight - wordMid(l) - wordMid(ln[k+1]) + 170) + 'px'; });
  }
  function draw(){
    const W = sec.clientWidth, n = narrow(), intro = $('.rt-intro', sec), mid = W/2;
    /* pts: [x, y, stop index or -1]. Desktop: one wide S per stop. Phones: the line runs down beside each lane
       (left, right, left), crosses the page in an S through each gap, and starts and ends at the centre. */
    const pts = [[mid, intro.offsetTop + intro.offsetHeight + 40, -1]];
    ln.forEach((l, k) => { const y = l.offsetTop + wordMid(l), x = n ? (k % 2 === 0 ? 12 : W - 12) : (k % 2 === 0 ? W*.25 : W*.75);
      if(n) pts.push([x, l.offsetTop - 8, -1]);
      pts.push([x, y, k]); nodes[k].setAttribute('cx', x); nodes[k].setAttribute('cy', y);
      if(n) pts.push([x, l.offsetTop + l.offsetHeight + 16, -1]); });
    pts.push([mid, sec.clientHeight - 40, -1]);
    let d = `M${pts[0][0]},${pts[0][1]}`; at = [];
    for(let i = 1; i < pts.length; i++){ const [ax, ay] = pts[i-1], [bx, by, k] = pts[i], m = (by - ay)*.5; d += ` C${ax},${ay+m} ${bx},${by-m} ${bx},${by}`;
      if(k >= 0){ path.setAttribute('d', d); at[k] = path.getTotalLength(); } }
    path.setAttribute('d', d); ghost.setAttribute('d', d); L = path.getTotalLength(); path.style.strokeDasharray = L;
  }
  space(); ScrollTrigger.addEventListener('refreshInit', space);
  draw();
  const st = ScrollTrigger.create({trigger:sec, start:'top 55%', end:'bottom 75%', onRefresh: draw});
  const stops = ln.map(l => { const w = $('.rt-word', l), ch = w.querySelectorAll('.rt-ch');
    /* the light sits above the middle of the screen, so the shadow swings a little as the word scrolls past */
    gsap.fromTo(w, {'--sx':'10px'}, {'--sx':'-10px', ease:'none', scrollTrigger:{trigger:l, start:'top bottom', end:'bottom top', scrub:true}});
    return gsap.timeline({paused:true})
      .fromTo(ch, {yPercent:115}, {yPercent:0, stagger:.045, duration:.8, ease:'power3.out'})
      .fromTo([...l.children].slice(1), {y:24, opacity:0}, {y:0, opacity:1, stagger:.07, duration:.7, ease:'power2.out'}, .35)
      .fromTo(w, {y:0, '--sy':'0px', '--sb':'0px', '--sa':0}, {y:-6, '--sy':'14px', '--sb':'16px', '--sa':.16, duration:1.1, ease:'power2.out'}, .6); });
  const lit = ln.map(() => false);
  gsap.ticker.add(() => {
    const goal = L*(1 - st.progress), cur = parseFloat(path.style.strokeDashoffset), off = isNaN(cur) ? goal : cur + (goal - cur)*.12;
    path.style.strokeDashoffset = off;
    const drawn = L - off; let changed = false;
    lit.forEach((was, k) => { const now = drawn >= at[k] - 2; if(now === was) return; lit[k] = now; changed = true;
      nodes[k].classList.toggle('on', now); now ? stops[k].timeScale(1).play() : stops[k].timeScale(1.8).reverse(); });
    if(changed){ const top = lit.lastIndexOf(true); gsap.to(sec, {backgroundColor: top < 0 ? BASE : TINT[top], duration:1.2, ease:'power2.out', overwrite:true}); }
    const p = path.getPointAtLength(Math.max(0, drawn)); rider.setAttribute('cx', p.x); rider.setAttribute('cy', p.y); rider.setAttribute('opacity', drawn > 2 && drawn < L - 2 ? 1 : 0);
  });
})();

/* who we work with: wires from each donor into FeedForward and out to each partner, with food beads flowing */
(function(){
  const box = $('.flow'), svg = $('.flow svg.wires'); if(!box) return;
  const NS = 'http://www.w3.org/2000/svg';
  function draw(){
    if(getComputedStyle(svg).display === 'none') return;
    const b = box.getBoundingClientRect(), h = $('.hub').getBoundingClientRect();
    const hx = h.left - b.left + h.width/2, hy = h.top - b.top + h.height/2, hr = h.width/2 + 18;
    svg.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`);
    svg.innerHTML = '';
    const wire = (d, i) => {
      const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', 'wire'); p.setAttribute('pathLength', '1');
      p.style.strokeDasharray = '1'; p.style.strokeDashoffset = box.dataset.drawn ? '0' : '1'; svg.appendChild(p);
      const id = 'w' + i; p.id = id;
      const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', '3.4'); c.setAttribute('class', 'bead');
      const m = document.createElementNS(NS, 'animateMotion'); m.setAttribute('dur', (3.2 + (i % 3) * .7) + 's'); m.setAttribute('repeatCount', 'indefinite'); m.setAttribute('begin', (-i * .55) + 's');
      const mp = document.createElementNS(NS, 'mpath'); mp.setAttribute('href', '#' + id); m.appendChild(mp); c.appendChild(m);
      c.style.opacity = box.dataset.drawn ? '1' : '0'; svg.appendChild(c);
    };
    let k = 0;
    if(innerWidth <= 860){
      /* stacked: each source's logo drops into the top of the hub, and the hub feeds each partner's logo from below its label */
      const top = hy - hr, out = $('.hub span').getBoundingClientRect().bottom - b.top + 10;
      const vs = (x1, y1, x2, y2) => { const m = (y2 - y1)*.5; return `M${x1} ${y1} C ${x1} ${y1+m}, ${x2} ${y2-m}, ${x2} ${y2}`; };
      $$('.fcol.src .fl').forEach(n => { const r = n.getBoundingClientRect(), dy = gsap.getProperty(n.parentElement, 'y'); wire(vs(r.left - b.left + r.width/2, n.parentElement.getBoundingClientRect().bottom - b.top - dy + 10, hx, top), k++); });
      $$('.fcol.dst .fl').forEach(n => { const r = n.getBoundingClientRect(), dy = gsap.getProperty(n.parentElement, 'y'); wire(vs(hx, out, r.left - b.left + r.width/2, r.top - b.top - dy - 6), k++); });
      return;
    }
    $$('.fcol.src .fnode').forEach(n => { const r = n.getBoundingClientRect(); const x = r.right - b.left + 6, y = r.top - b.top + r.height/2, ex = hx - hr; wire(`M${x} ${y} C ${(x+ex)/2} ${y}, ${(x+ex)/2} ${hy}, ${ex} ${hy}`, k++); });
    $$('.fcol.dst .fnode').forEach(n => { const r = n.getBoundingClientRect(); const x = r.left - b.left - 6, y = r.top - b.top + r.height/2, sx = hx + hr; wire(`M${sx} ${hy} C ${(sx+x)/2} ${hy}, ${(sx+x)/2} ${y}, ${x} ${y}`, k++); });
  }
  draw(); addEventListener('resize', draw); document.fonts && document.fonts.ready.then(draw);
  ScrollTrigger.create({trigger:box, start:innerWidth <= 860 ? 'top 35%' : 'top 70%', once:true, onEnter(){
    draw();
    gsap.to('.flow .wire', {strokeDashoffset:0, duration:1.4, stagger:.08, ease:'power2.inOut'});
    gsap.to('.flow .bead', {opacity:1, duration:.6, delay:1.2, onComplete(){ box.dataset.drawn = '1'; }});
  }});
  const stacked = innerWidth <= 860; /* stacked rows rise into place; side-by-side columns slide in from their sides */
  gsap.fromTo('.fcol.src .fnode', {x:stacked ? 0 : -40, y:stacked ? 30 : 0, opacity:0}, {x:0, y:0, opacity:1, stagger:.08, duration:1, ease:'expo.out', scrollTrigger:{trigger:box, start:'top 75%'}});
  gsap.fromTo('.fcol.dst .fnode', {x:stacked ? 0 : 40, y:stacked ? 30 : 0, opacity:0}, {x:0, y:0, opacity:1, stagger:.08, duration:1, ease:'expo.out', scrollTrigger:{trigger:stacked ? '.fcol.dst' : box, start:stacked ? 'top 80%' : 'top 75%'}});
  gsap.from('.hub', {scale:.4, rotate:-120, opacity:0, duration:1.4, ease:'expo.out', scrollTrigger:{trigger:box, start:'top 75%'}});
})();

/* phones (Mason's pick 2026-11-29): the timeline becomes a swipe strip, the same gesture as Physical work.
   A rail of dates fills as you swipe; events without a photo get a type panel, and Next gets a dashed panel. */
(function(){
  const tl = $('.tl2'); if(!tl || innerWidth >= 760) return;
  const evs = $$('.ev', tl), strip = document.createElement('div'); strip.className = 'tls';
  strip.innerHTML = '<div class="tls-rail"><i></i><b></b></div><div class="tls-cards"></div><div class="tls-hint" aria-hidden="true"><span>Swipe</span><i></i></div>';
  const rail = $('.tls-rail', strip), cards = $('.tls-cards', strip), fill = $('b', rail);
  const ticks = evs.map((e, i) => {
    const t = $('time', e).textContent, p = $('p', e).textContent, img = $('img', e), next = e.classList.contains('next');
    const c = document.createElement('article'); c.className = 'tls-card' + (next ? ' next' : '');
    const pic = document.createElement('div'); pic.className = 'tls-pic' + (img ? '' : next ? ' nx' : ' say');
    if(img){ const im = document.createElement('img'); im.src = img.getAttribute('src'); im.alt = img.alt; im.style.objectPosition = img.style.objectPosition; im.loading = 'lazy'; pic.appendChild(im); }
    else pic.textContent = next ? 'Next' : p;
    const tm = document.createElement('time'); tm.textContent = t; c.append(pic, tm);
    if(img || next){ const pp = document.createElement('p'); pp.textContent = p; c.appendChild(pp); }
    cards.appendChild(c);
    const k = document.createElement('span'); k.className = 'tls-tk' + (next ? ' next' : ''); k.style.left = (i/(evs.length - 1)*100) + '%';
    k.innerHTML = '<i></i><em></em>'; $('em', k).textContent = next ? 'Next' : t.slice(0, 3); rail.appendChild(k); return k;
  });
  tl.classList.add('tl-off'); tl.after(strip);
  const mark = () => { const n = evs.length - 1, i = Math.round(cards.scrollLeft / Math.max(1, cards.scrollWidth - cards.clientWidth)*n);
    fill.style.width = (i/n*100) + '%'; ticks.forEach((t, j) => t.classList.toggle('on', j <= i)); };
  cards.addEventListener('scroll', mark, {passive:true}); mark();
  gsap.fromTo($$('.tls-card', cards).slice(0, 2), {y:40, opacity:0}, {y:0, opacity:1, stagger:.1, duration:1, ease:'expo.out', scrollTrigger:{trigger:strip, start:'top 85%'}});
})();

/* timeline: the spine fills as you read; each dot lights when the line reaches it */
gsap.to('.tl2 .spine i', {scaleY:1, ease:'none', scrollTrigger:{trigger:'.tl2', start:'top 60%', end:'bottom 60%', scrub:true}});
$$('.ev').forEach(e => {
  const dot = e.querySelector('.dot');
  ScrollTrigger.create({trigger:e, start:'top 60%', onEnter(){ dot.classList.add('on'); }, onLeaveBack(){ dot.classList.remove('on'); }});
  gsap.from(e.querySelectorAll('time, p'), {x: e.classList.contains('l') ? -60 : 60, opacity:0, stagger:.08, duration:1.1, ease:'expo.out', scrollTrigger:{trigger:e, start:'top 80%'}});
  const f = e.querySelector('.ph');
  if(f){
    gsap.fromTo(f, {clipPath:'inset(0% 100% 0% 0% round 16px)'}, {clipPath:'inset(0% 0% 0% 0% round 16px)', duration:1.4, ease:'expo.inOut', scrollTrigger:{trigger:f, start:'top 85%'}});
    gsap.fromTo(f.querySelector('img'), {scale:1.25}, {scale:1, duration:1.8, ease:'expo.out', scrollTrigger:{trigger:f, start:'top 85%'}});
  }
});

/* numbers: odometers roll per row, rules draw, each picture builds */
$$('.srow').forEach(row => {
  row.querySelectorAll('.odo').forEach((o,i) => gsap.fromTo(o.firstChild, {yPercent:0}, {yPercent:-o.dataset.n*10, duration:2 + i*.2, ease:'expo.inOut', scrollTrigger:{trigger:row, start:'top 70%'}}));
  gsap.fromTo(row, {'--rule':0}, {'--rule':1, duration:1.4, ease:'expo.inOut', scrollTrigger:{trigger:row, start:'top 80%'}});
});
ScrollTrigger.create({trigger:'.bagels', start:'top 75%', once:true, onEnter(){ $$('.bagels i').forEach((b,i) => setTimeout(() => b.classList.add('on'), i*18)); }});
gsap.from('.nine i', {yPercent:40, opacity:0, stagger:.06, duration:1, ease:'expo.out', scrollTrigger:{trigger:'.nine', start:'top 80%', onEnter(){ setTimeout(() => $('.nine .hit').animate([{transform:'scaleY(1)'},{transform:'scaleY(1.12)'},{transform:'scaleY(1)'}], {duration:900, iterations:2}), 900); }}});
gsap.fromTo('.donut .arc', {attr:{'stroke-dasharray':'0 100'}}, {attr:{'stroke-dasharray':'38 100'}, duration:2, ease:'expo.inOut', scrollTrigger:{trigger:'.donut', start:'top 75%'}});

/* team: portraits wipe up and settle, pairs drift at different speeds */
gsap.from('.team2 h2', {yPercent:60, opacity:0, duration:1.3, ease:'expo.out', scrollTrigger:{trigger:'.team2', start:'top 75%'}});
$$('.mem').forEach((m,i) => {
  const box = m.querySelector('.mph');
  gsap.fromTo(box, {clipPath:'inset(100% 0% 0% 0% round 18px)'}, {clipPath:'inset(0% 0% 0% 0% round 18px)', duration:1.4, delay:i*.1, ease:'expo.inOut', scrollTrigger:{trigger:m.closest('.crew'), start:'top 80%'}});
  gsap.from(m.querySelector('figcaption'), {y:24, opacity:0, duration:1, delay:.5 + i*.1, ease:'expo.out', scrollTrigger:{trigger:m.closest('.crew'), start:'top 80%'}});
  gsap.to(m, {yPercent: i % 2 ? -8 : 4, ease:'none', scrollTrigger:{trigger:'.team2', start:'top bottom', end:'bottom top', scrub:true}});
});
gsap.from('.brhead', {y:30, opacity:0, stagger:.15, duration:1, ease:'expo.out', scrollTrigger:{trigger:'.team2', start:'top 60%'}});

/* footer */
gsap.from('#word span', {yPercent:100, opacity:0, stagger:.04, duration:1.2, ease:'expo.out', scrollTrigger:{trigger:'#word', start:'top 92%'}});
gsap.from('.foot h2', {y:60, opacity:0, duration:1.2, ease:'expo.out', scrollTrigger:{trigger:'.foot', start:'top 75%'}});

/* tabs: appear after the cover, a pill slides under the section you're in */
(function(){
  const bar = $('.tabs'), pill = $('.tabs .pill'), links = $$('.tabs a');
  const move = a => { if(!a){ pill.style.opacity = 0; links.forEach(l => l.classList.remove('on')); return; }
    links.forEach(l => l.classList.toggle('on', l === a)); pill.style.opacity = 1; pill.style.width = a.offsetWidth + 'px'; pill.style.transform = `translateX(${a.offsetLeft}px)`; };
  ScrollTrigger.create({start:() => innerHeight*.8, end:'max', onToggle(self){ bar.classList.toggle('show', self.isActive); }});
  links.forEach(a => { const sec = $('#' + a.dataset.t); if(!sec) return; const tgt = sec.parentElement.classList.contains('pin-spacer') ? sec.parentElement : sec; ScrollTrigger.create({trigger:tgt, start:'top 50%', end:'bottom 50%', onToggle(self){ if(self.isActive) move(a); }}); });
  ScrollTrigger.create({trigger:'.statement', start:'top 50%', end:'bottom 50%', onToggle(self){ if(self.isActive) move(null); }});
  const menu = $('#menu'), btn = $('.menubtn');
  const open = v => { menu.classList.toggle('open', v); btn.setAttribute('aria-expanded', v); };
  btn.addEventListener('click', () => open(true)); $('.menu .x').addEventListener('click', () => open(false));
  $$('.menu a').forEach(a => a.addEventListener('click', () => open(false)));
})();

addEventListener('load', () => ScrollTrigger.refresh());
})();
