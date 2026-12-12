// Run with node tests/music.cjs. A numerical dry-mix model, not a browser.
// Includes the instrument PCM, envelopes and source timing. Excludes the room,
// stereo panning, browser resampling filter, bus lowpass and initial fade-in.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const code = readFileSync(__dirname + '/../src/sound.js','utf8');
const key = 'xmas-episodes-sound-v1';
function environment({stored,session,refused=false,unavailable=false,quota=false,pending=false,delayedSuspend=false}={}) {
  const window = new EventTarget(), document = new EventTarget(), data = new Map();
  window.navigator={audioSession:session};
  if (stored!==undefined) data.set(key,stored);
  let counter=0, ctx, resolve, stop, peakScheduling=0;
  const timers = new Map(), intervals = new Map(), sounding = [], gains=[];
  class Param {
    constructor() { this.value = 1; this.ramp=[]; }
    setValueAtTime(v,t) { this.ramp.push([v,t]); }
    linearRampToValueAtTime(v,t) { this.ramp.push([v,t]); }
    setTargetAtTime(v) { this.value=v; }
    cancelScheduledValues() {}
  }
  class Node {
    connect(node) { this.to = node; }
    disconnect() {}
  }
  class AC {
    constructor(){ ctx=this; this.currentTime=0; this.sampleRate=44100; this.state='suspended'; }
    async resume(){
      if (refused) throw Error('blocked');
      if (pending) await new Promise(r=>resolve=r);
      this.state='running';
    }
    async suspend(){
      if(delayedSuspend) await new Promise(r=>stop=r);
      this.state='suspended';
    }
    createGain(){ const node=new Node(); node.gain=new Param(); gains.push(node.gain); return node; }
    createBiquadFilter(){return Object.assign(new Node(),{frequency:{},Q:{}});}
    createBuffer(n,length,sampleRate) {
      const arr=Array.from({length:n},()=>new Float32Array(length));
      return {sampleRate,getChannelData:i=>arr[i]};
    }
    createConvolver(){ return new Node(); }
    createStereoPanner(){ return Object.assign(new Node(),{pan:{}}); }
    createBufferSource() {
      const source = new Node();
      source.playbackRate = new Param();
      source.start = t => {
        assert.ok(t>=this.currentTime);
        assert.ok(Number.isFinite(source.playbackRate.value));
        source.at=t; sounding.push(source);
      };
      source.stop = t => { source.end=t; };
      return source;
    }
  }
  if (!unavailable) window.AudioContext=AC;
  vm.runInNewContext(code,{
    Event, window, document, Math,
    localStorage:{getItem:k=>data.get(k)??null,setItem(k,v){if(quota)throw Error('full'); data.set(k,v);}},
    setInterval(fn){intervals.set(++counter,fn);return counter;}, clearInterval:id=>intervals.delete(id),
    setTimeout(fn,delay){ timers.set(++counter,{fn,delay});return counter;}, clearTimeout:id=>timers.delete(id)
  });
  return {
    jazz:window.jazz,sounding,intervals,gains,data,
    get context(){return ctx;},
    resume(){resolve();},
    finishSuspend(){stop();},
    step(t){ ctx.currentTime=t; for (const fn of intervals.values()) {
      const a=performance.now(); fn(); peakScheduling=Math.max(peakScheduling,performance.now()-a);
    }},
    get peak(){return peakScheduling;},
    hide(value){document.hidden=value;document.dispatchEvent(new Event('visibilitychange'));},
    focus(){window.dispatchEvent(new Event('focus'));},
    storage(value){data.set(key,value);window.dispatchEvent(Object.assign(new Event('storage'),{key}));},
    elapse(ms){for (const [id,task] of timers.entries()) if(task.delay<=ms){timers.delete(id);task.fn();}}
  };
}
const flush = () => new Promise(resolve=>setImmediate(resolve));
async function main(){
  const e = environment(), j=e.jazz;
  assert.equal(e.context,undefined);
  j.reward(); j.mute(false);
  assert.equal(e.context,undefined);
  const t=performance.now();
  j.shake(); await flush();
  const cold=performance.now()-t;
  assert.equal(e.intervals.size,1);
  assert.equal(e.gains[1].value,.62);
  assert.equal(e.sounding.length,7); // bass, four chord notes, brush and glass
  for(let i=0;i<96;i++) j.shake();
  assert.equal(e.intervals.size,1); assert.equal(e.sounding.length,7);
  e.step(.5); const n=e.sounding.length; j.reward();
  assert.equal(e.sounding.length,n+1);
  j.duck(true); assert.equal(e.gains[1].value,.62*.19); assert.equal(e.gains[2].value,0);
  j.duck(false); j.volume(.3); assert.equal(e.gains[1].value,.3);
  j.volume(NaN); assert.equal(j.level,.3);
  j.volume(10); assert.equal(j.level,1);
  j.effects(false); assert.equal(e.gains[2].value,0);
  e.hide(true); e.elapse(100);
  assert.equal(e.intervals.size,0); assert.equal(e.context.state,'suspended');
  e.hide(false); await flush(); assert.equal(e.intervals.size,1);
  j.leave(); assert.equal(e.intervals.size,0);
  e.focus(); assert.equal(e.intervals.size,1);
  j.mute(true); e.elapse(100); assert.equal(e.context.state,'suspended'); assert.equal(e.data.get(key),'false');
  e.storage('true'); await flush(); assert.equal(e.intervals.size,1);
  e.storage('false'); assert.equal(e.intervals.size,0);
  const m = environment({stored:'false'}); m.jazz.shake(); assert.equal(m.context,undefined);
  m.jazz.mute(false); await flush();
  assert.ok(m.jazz.playing); assert.equal(m.data.get(key),'true');
  const session = {type:'auto'}, explicit = environment({session});
  explicit.jazz.shake(); await flush(); assert.equal(session.type,'auto');
  explicit.jazz.play(); await flush();
  assert.ok(explicit.jazz.playing); assert.equal(session.type,'playback');
  assert.equal(explicit.intervals.size,1);
  explicit.hide(true); assert.equal(session.type,'auto'); assert.ok(!explicit.jazz.playing);
  explicit.hide(false); await flush(); assert.equal(session.type,'playback');
  explicit.jazz.leave(); assert.equal(session.type,'auto');
  explicit.focus(); await flush(); assert.equal(session.type,'playback');
  explicit.jazz.volume(0); assert.equal(session.type,'auto'); assert.ok(!explicit.jazz.playing);
  explicit.jazz.play(); assert.ok(explicit.jazz.playing); assert.equal(session.type,'playback');
  explicit.jazz.mute(true); assert.equal(session.type,'auto');
  const restricted=environment({session:Object.freeze({type:'auto'})});
  restricted.jazz.play(); await flush(); assert.ok(restricted.jazz.playing);
  const old=restricted.context;
  old.state='interrupted'; assert.ok(!restricted.jazz.playing);
  restricted.jazz.play(); await flush(); assert.ok(restricted.jazz.playing);
  assert.notEqual(restricted.context,old); assert.equal(restricted.intervals.size,1);
  const a = environment({stored:'bad'}); assert.equal(a.jazz.enabled,false); assert.ok(a.jazz.warning);
  const f = environment({quota:true}); f.jazz.mute(true); assert.ok(f.jazz.warning); assert.equal(f.jazz.enabled,false);
  const r = environment({refused:true}); r.jazz.shake(); await flush(); assert.ok(r.jazz.warning); assert.equal(r.intervals.size,0);
  const u = environment({unavailable:true}); u.jazz.shake(); assert.ok(u.jazz.warning);
  const p = environment({pending:true}); p.jazz.shake(); p.jazz.mute(true); p.resume(); await flush();
  assert.equal(p.sounding.length,0); assert.equal(p.intervals.size,0);
  const h = environment({pending:true}); h.jazz.shake(); h.elapse(2400); h.resume(); await flush();
  assert.ok(h.jazz.warning); assert.equal(h.sounding.length,0);
  assert.equal(p.context.state,'suspended');
  assert.equal(h.context.state,'suspended');
  const rapid=environment({delayedSuspend:true});
  rapid.jazz.shake(); await flush();
  rapid.jazz.mute(true); rapid.elapse(100);
  rapid.jazz.mute(false); rapid.finishSuspend(); await flush();
  assert.equal(rapid.context.state,'running'); assert.equal(rapid.intervals.size,1);
  const paused=environment();
  paused.jazz.shake(); await flush();
  const total=paused.sounding.length;
  paused.step(120);
  assert.ok(paused.sounding.length-total<=8,'No backlog after scheduler starvation');
  paused.context.state='interrupted'; paused.step(124);
  paused.jazz.shake(); await flush();
  assert.equal(paused.context.state,'running'); assert.equal(paused.intervals.size,1);
  const s = environment(); s.jazz.effects(false); s.jazz.shake(); await flush();
  const hz=24000,duration=192,out=new Float32Array(hz*duration);
  for(let i=1; i*0.112<duration*3-.31; i++)s.step(i*.112);
  assert.equal(s.intervals.size,1);
  const bank = new Set(s.sounding.map(x=>x.buffer));
  const bytes=[...bank].reduce((sum,b)=>sum+b.getChannelData(0).byteLength,0);
  for(const source of s.sounding){
    const samples=source.buffer.getChannelData(0);
    const start=Math.round(hz*source.at),rate=source.playbackRate.value;
    const [[volume],[,hold],[,end]]=source.to.gain.ramp;
    assert.ok(Number.isFinite(volume));
    const bus=source.to.to.gain ? source.to.to : source.to.to.to;
    const multiplier=bus.gain.value*s.gains[0].value;
    for(let i=start;i<Math.min(out.length,Math.floor(hz*end));i++){
      const k=Math.floor((i-start)*rate);
      if(k>=samples.length)break;
      out[i]+=samples[k]*multiplier*volume*Math.min(1,(end-i/hz)/(end-hold));
    }
  }
  let peak=0,power=0;
  for(const x of out){ peak=Math.max(peak,Math.abs(x));power+=x*x; }
  const rms=Math.sqrt(power/out.length);
  assert.ok(peak<.8 && peak>.045 && rms>.009);
  for(let i=0;i<64;i++) assert.ok(out.subarray(i*hz*3,(i+1)*hz*3).some(v=>v>.02));
  console.log('Music simulations passed');
  console.log(JSON.stringify({coldStartMilliseconds:cold,maxSteadyTickMilliseconds:s.peak,scheduledSeconds:duration*3,sourceEvents:s.sounding.length,bankBuffers:bank.size,bankBytes:bytes,dryMixSeconds:duration,peak,rms,dBFS:20*Math.log10(rms)},null,2));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
