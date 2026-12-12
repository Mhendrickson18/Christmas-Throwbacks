/* Deterministic physics and renderer lifecycle tests. This suite simulates the canvas,
 * image loader and frame scheduler. It is not a browser or GPU benchmark. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname,'../src/globe.js'),'utf8');
let seed = 25121997;
const math = Object.create(Math);
math.random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
const pending = new Map(), listeners = {}, scheduled = new Map(), plates = [], details = [];
let ticket=0, t=0, callback, draws=0, resize, motionChange;
const noop=()=>{}, queue=fn=>{scheduled.set(++ticket,fn);return ticket;};
const motion={matches:false,addEventListener:(_,fn)=>motionChange=fn};
const ctx={
  drawImage(img,...dims) {
    if (!dims.every(Number.isFinite)) throw Error('Nonfinite projection');
    if (img.src) plates.push(img.src);
    draws++;
  },
  createRadialGradient:()=>({addColorStop:noop}),
  getImageData:()=>({data:new Uint8Array(112*123*4)}),
  save:noop, restore:noop, fillRect:noop, clearRect:noop, beginPath:noop, arc:noop, rect:noop,
  clip:noop, translate:noop, rotate:noop, scale:noop
};
const canvas=()=>({width:1200,height:1320,clientWidth:725,getContext:()=>ctx,addEventListener:noop,style:{}});
const env={
  Math:math,
  requestAnimationFrame:queue, setTimeout:queue,
  clearTimeout:i=>scheduled.delete(i), cancelAnimationFrame:i=>scheduled.delete(i),
  document:{hidden:false,createElement:canvas,addEventListener:(event,fn)=>listeners[event]=fn},
  Image:class { set src(url) { this._url=url; pending.set(url,this); } get src(){return this._url;} },
  ResizeObserver: class {observe(){resize=this.fn;} constructor(fn){this.fn=fn;}},
  IntersectionObserver:class {observe(){callback=this.fn;} constructor(fn){this.fn=fn;}},
  matchMedia:()=>motion,addEventListener:(event,fn)=>listeners[event]=fn,asset:s=>s,drawDetail:(_,ep)=>details.push(ep.id)
};
env.window=env;
vm.runInNewContext(src.replace('window.createGlobe =','window.check={particle,transport,stir,bed,WALL2,buildLens}; window.createGlobe ='),env);
function frame(n=1) {
  while(n--) {
    t += 1000/60;
    const todo=[...scheduled.values()];
    scheduled.clear();
    todo.forEach(fn=>fn(t));
    assert(scheduled.size<=1,'only one animation loop');
  }
}
const {particle,stir,transport,bed,WALL2,buildLens}=env.check;
let violations=0, rest=0, ceiling=0, scatter=0;
const rays=buildLens();
for (const {row,limit} of rays) {
  assert(limit > 0 && row.every((v,i) => v>=0 && v<1 && (!i || v>=row[i-1])));
}
for(let i=0;i<1200;i++) {
  const p=particle(i,false);
  stir(p,i%2?1:-1,1);
  let min=1;
  for(let j=1;j<=1800 && !p.rest;j++) {
    const sec=j/90, turn=(i%2?1:-1)*3.7*Math.exp(-2.9*sec);
    transport(p,1/90,sec,turn,0,false);
    const d2=p.x*p.x+p.y*p.y+p.z*p.z;
    if (!(d2<=WALL2+.000001)) violations++;
    if (j===27 && p.y<0) scatter++;
    min=Math.min(p.y,min);
  }
  if(min<-.5)ceiling++;
  if(p.rest && Math.abs(p.y-bed(p))<1e-10)rest++;
}
console.log({sample:1200,violations,rest,ceiling,scatter});
assert.equal(violations,0);
assert.equal(rest,1200);
assert(scatter > 350);
assert(ceiling > 100);
const resolveArt=id=>pending.get('assets/'+id+'.webp').onload();
const ep=(show,id=show)=>({id,show:{id:show}});
(async()=>{
  const cv=canvas(), globe=env.createGlobe(cv);
  globe.set(ep('the-office','the-office-2-10'));
  resolveArt('the-office');await globe.ready();
  assert.equal(details.at(-1),'the-office-2-10');
  const still=draws;frame(1);
  assert(draws>still);
  for(const dir of [-1,1]) {
    globe.drag(.2*dir,.01);
    globe.drag(0,0); // Application clears drag before emitting shake on pointer-up.
    globe.set(ep('the-office','the-office-2-10'),true);
    await globe.ready();frame(2);
    assert.equal(Math.sign(parseFloat(cv.style.rotate)),dir);
    frame(28);
  }
  globe.drag(.2,.01);frame(6);assert(cv.style.rotate);
  globe.set(ep('the-office','benihana'),true)
  await globe.ready();frame(30);
  assert.equal(details.at(-1),'benihana');
  const before=draws;frame(1);
  assert(draws-before>150);
  globe.set(ep('monk'),true);
  globe.set(ep('coach'),true);
  resolveArt('coach');await globe.ready();
  resolveArt('monk');await Promise.resolve();
  frame(37);
  assert.equal(details.at(-1),'coach','stale image callback rejected');
  globe.reward(); globe.ambient(true); frame(300);
  assert.equal(details.at(-1),'coach');
  assert.equal(cv.style.rotate,'');
  callback([{isIntersecting:false}]);
  assert.equal(scheduled.size,0);
  callback([{isIntersecting:true}]);
  assert.equal(scheduled.size,1);
  env.document.hidden=true;listeners.visibilitychange();
  assert.equal(scheduled.size,0);
  env.document.hidden=false;listeners.visibilitychange();
  assert.equal(scheduled.size,1);
  motion.matches=true;motionChange();globe.set(ep('coach','ring'),true);
  await globe.ready();assert.equal(details.at(-1),'ring');
  globe.drag(.3);globe.reward();assert.equal(scheduled.size,0);
  cv.clientWidth=320; resize();assert.equal(cv.width,560);
  cv.clientWidth=3840;resize();assert.equal(cv.width,1200);
  assert.equal(globe.snapshot(),cv);
  globe.set(ep('psych'));
  pending.get('assets/psych.webp').onerror();
  resolveArt('custom');await globe.ready();
  assert.equal(plates.at(-1),'assets/custom.webp');
  assert.notEqual(details.at(-1),'psych','no props on fallback scene');
  listeners.online();
  resolveArt('psych');await globe.ready();
  assert.equal(details.at(-1),'psych','network retry');
  const blank=canvas(), offline=env.createGlobe(blank);
  offline.set(ep('missing'));
  pending.get('assets/missing.webp').onerror();
  pending.get('assets/custom.webp').onerror();
  await offline.ready();
  assert(blank.style.background);
  listeners.online(); resolveArt('missing'); await offline.ready();
  assert.equal(blank.style.background,'');
  const alternative=canvas();
  alternative.getContext=()=>null;
  const degraded=env.createGlobe(alternative);
  degraded.set(ep('monk')); resolveArt('monk'); await degraded.ready();
  assert.match(alternative.style.background,/monk\.webp/);
  console.log('PASS simulated 3D volume and lens, motion, same-show swap, load race, idle, reduced motion, visibility, size, image and graphics fallback.');
})().catch(e=>{ console.error(e); process.exitCode=1; });
