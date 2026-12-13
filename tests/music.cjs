// Simulate the recorded fallback, effects and audio-session lifecycle.
// Real decoder and playback checks live in music-browser.py and music-webkit.cjs.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const code = readFileSync(__dirname + '/../src/sound.js','utf8');
const key = 'xmas-episodes-sound-v1';
const mixKey = 'xmas-episodes-mix-v1';
function environment({stored,mix,session,native=false,refused=false,unavailable=false,quota=false,pending=false,delayedSuspend=false}={}) {
  const window = new EventTarget(), document = new EventTarget(), data = new Map();
  window.jazzExcerpt = readFileSync(__dirname+'/../assets/jazz-excerpt.mp3').toString('base64');
  window.navigator={audioSession:session};
  if (stored!==undefined) data.set(key,stored);
  if (mix!==undefined) data.set(mixKey,mix);
  let counter=0, ctx, resolve, stop, decoded=0;
  const timers = new Map(), sounding = [], gains=[], frames = new Map();
  let now=0, track;
  if (native) {
    window.asset = file=>file;
    window.Audio = class {
      constructor(){track=this; this.paused=true; this.volume=1; this.readyState=0;}
      canPlayType(){return 'probably';}
      async play(){this.paused=false; this.readyState=4; this.onplaying();}
      pause(){this.paused=true; this.onpause();}
    };
  }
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
    async decodeAudioData(buffer) {
      assert.equal(buffer.byteLength,Buffer.from(window.jazzExcerpt,'base64').length);
      decoded++;
      return {recording:true};
    }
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
      source.stop = t => { source.end=t??this.currentTime; };
      return source;
    }
  }
  if (!unavailable) window.AudioContext=AC;
  vm.runInNewContext(code,{
    Event, window, document, Math, atob, Audio:window.Audio,
    performance:{now:()=>now},
    requestAnimationFrame(fn){frames.set(++counter,fn);return counter;},
    cancelAnimationFrame(id){frames.delete(id);},
    localStorage:{getItem:k=>data.get(k)??null,setItem(k,v){if(quota)throw Error('full'); data.set(k,v);}},
    setTimeout(fn,delay){ timers.set(++counter,{fn,delay});return counter;}, clearTimeout:id=>timers.delete(id)
  });
  return {
    jazz:window.jazz,sounding,gains,data,
    track,
    frame(ms){now+=ms; for (const [id,fn] of [...frames]) {frames.delete(id); fn(now);}},
    get loops(){return sounding.filter(s=>s.loop && s.end===undefined).length},
    get decoded(){return decoded},
    get context(){return ctx;},
    resume(){resolve();},
    finishSuspend(){stop();},
    step(t){ctx.currentTime=t;},
    hide(value){document.hidden=value;document.dispatchEvent(new Event('visibilitychange'));},
    focus(){window.dispatchEvent(new Event('focus'));},
    storage(value,k=key){data.set(k,value);window.dispatchEvent(Object.assign(new Event('storage'),{key:k}));},
    elapse(ms){for (const [id,task] of timers.entries()) if(task.delay<=ms){timers.delete(id);task.fn();}}
  };
}
const flush = () => new Promise(resolve=>setImmediate(resolve));
async function main(){
  const fresh = environment();
  assert.equal(fresh.jazz.state,'muted'); assert.ok(!fresh.jazz.explicitMute);
  fresh.jazz.shake(); fresh.jazz.reward(); await flush();
  assert.equal(fresh.context,undefined); assert.equal(fresh.data.size,0);
  fresh.jazz.toggle(); await flush();
  assert.equal(fresh.data.get(key),'true'); assert.equal(fresh.jazz.state,'playing');
  fresh.jazz.volume(.38); fresh.jazz.effects(false);
  const saved = environment({stored:'true',mix:fresh.data.get(mixKey)});
  assert.equal(saved.jazz.state,'paused'); assert.equal(saved.context,undefined);
  assert.equal(saved.jazz.level,.38); assert.ok(!saved.jazz.fx);
  saved.storage('{"level":0.44,"fx":true}',mixKey);
  assert.equal(saved.jazz.level,.44); assert.ok(saved.jazz.fx);
  assert.equal(saved.context,undefined);
  const invalid = environment({mix:'{"level":2,"fx":false}'});
  assert.equal(invalid.jazz.level,.62); assert.ok(invalid.jazz.warning);
  const native = environment({native:true});
  native.jazz.toggle();
  assert.equal(native.track.volume,0);
  native.frame(150); assert.equal(native.track.volume,.31);
  native.jazz.shake();
  native.frame(150); assert.equal(native.track.volume,.62);
  native.jazz.toggle(); assert.equal(native.jazz.state,'muted');
  native.frame(150); assert.equal(native.track.volume,.31);
  native.jazz.toggle();
  native.frame(150); native.elapse(300);
  assert.ok(Math.abs(native.track.volume-.465)<1e-6);
  assert.ok(!native.track.paused);
  native.frame(150); assert.equal(native.track.volume,.62);
  native.jazz.volume(0); assert.equal(native.jazz.state,'muted');
  native.jazz.toggle(); native.frame(150); assert.equal(native.track.volume,.31);
  native.frame(150); assert.equal(native.track.volume,.62);
  native.jazz.toggle(); native.frame(300); native.elapse(300);
  assert.equal(native.track.volume,0); assert.ok(native.track.paused);
  native.jazz.toggle(); native.frame(150); native.jazz.leave();
  assert.ok(native.track.paused,'Handoff skips the mute fade');
  const e = environment({stored:'true'}), j=e.jazz;
  assert.equal(e.context,undefined);
  j.reward(); j.mute(false);
  assert.equal(e.context,undefined);
  j.shake(); await flush();
  assert.deepEqual(e.gains[0].ramp,[[0,0],[1,.3]]);
  assert.equal(e.loops,1);
  assert.equal(e.gains[1].value,.62);
  assert.equal(e.sounding.length,3); // recording, brush and glass
  assert.ok(e.sounding[0].buffer.recording && e.sounding[0].loop && j.excerpt);
  for(let i=0;i<96;i++) j.shake();
  assert.equal(e.loops,1); assert.equal(e.sounding.length,3); assert.equal(e.decoded,1);
  e.step(.5); const n=e.sounding.length; j.reward();
  assert.equal(e.sounding.length,n+1);
  j.reward(true);assert.equal(e.sounding.length,n+7);
  j.effects(false);j.reward(true);assert.equal(e.sounding.length,n+7);j.effects(true);
  j.duck(true); assert.equal(e.gains[1].value,.62*.19); assert.equal(e.gains[2].value,0);
  j.duck(false); j.volume(.3); assert.equal(e.gains[1].value,.3);
  j.volume(NaN); assert.equal(j.level,.3);
  j.volume(10); assert.equal(j.level,1);
  j.effects(false); assert.equal(e.gains[2].value,0);
  e.hide(true); e.elapse(100);
  assert.equal(e.loops,0); assert.equal(e.context.state,'suspended');
  e.hide(false); await flush(); assert.equal(e.loops,1);
  j.leave(); assert.equal(e.loops,0);
  e.focus(); await flush(); assert.equal(e.loops,1); assert.equal(e.decoded,1);
  j.mute(true); e.elapse(100); assert.equal(e.loops,1); assert.equal(e.data.get(key),'false');
  assert.deepEqual(e.gains[0].ramp.at(-1),[0,.8]);
  e.elapse(300); assert.equal(e.context.state,'suspended');
  e.storage('true'); await flush(); assert.equal(e.loops,1);
  e.storage('false'); e.elapse(300); assert.equal(e.loops,0);
  const m = environment({stored:'false'}); m.jazz.shake(); assert.equal(m.context,undefined);
  m.jazz.mute(false); await flush();
  assert.ok(m.jazz.playing); assert.equal(m.data.get(key),'true');
  const session = {type:'auto'}, explicit = environment({session});
  explicit.jazz.shake(); await flush(); assert.equal(session.type,'auto');
  explicit.jazz.play(); await flush();
  assert.ok(explicit.jazz.playing); assert.equal(session.type,'playback');
  assert.equal(explicit.loops,1);
  explicit.hide(true); assert.equal(session.type,'auto'); assert.ok(!explicit.jazz.playing);
  explicit.hide(false); await flush(); assert.equal(session.type,'playback');
  explicit.jazz.leave(); assert.equal(session.type,'auto');
  explicit.focus(); await flush(); assert.equal(session.type,'playback');
  explicit.jazz.volume(0); assert.equal(session.type,'auto'); assert.ok(!explicit.jazz.playing);
  explicit.jazz.play(); await flush(); assert.ok(explicit.jazz.playing); assert.equal(session.type,'playback');
  explicit.jazz.mute(true); explicit.elapse(300); assert.equal(session.type,'auto');
  const restricted=environment({session:Object.freeze({type:'auto'})});
  restricted.jazz.play(); await flush(); assert.ok(restricted.jazz.playing);
  const old=restricted.context;
  old.state='interrupted'; assert.ok(!restricted.jazz.playing);
  restricted.jazz.play(); await flush(); assert.ok(restricted.jazz.playing);
  assert.notEqual(restricted.context,old); assert.equal(restricted.loops,1);
  const a = environment({stored:'bad'}); assert.equal(a.jazz.enabled,false); assert.ok(a.jazz.warning);
  const f = environment({quota:true}); f.jazz.mute(true); assert.ok(f.jazz.warning); assert.equal(f.jazz.enabled,false);
  const volatile = environment({quota:true});
  volatile.jazz.volume(.3); volatile.jazz.effects(false);
  assert.ok(volatile.jazz.warning); assert.equal(volatile.jazz.level,.3); assert.equal(volatile.jazz.fx,false);
  const r = environment({refused:true,stored:'true'}); r.jazz.shake(); await flush(); assert.ok(r.jazz.warning); assert.equal(r.loops,0);
  const u = environment({unavailable:true,stored:'true'}); u.jazz.shake(); assert.ok(u.jazz.warning); assert.equal(u.jazz.state,'unavailable');
  const p = environment({pending:true,stored:'true'}); p.jazz.shake(); p.jazz.mute(true); p.resume(); await flush();
  assert.equal(p.sounding.length,0); assert.equal(p.loops,0);
  const h = environment({pending:true,stored:'true'}); h.jazz.shake(); h.elapse(2400); h.resume(); await flush();
  assert.ok(h.jazz.warning); assert.equal(h.sounding.length,0);
  assert.equal(p.context.state,'suspended');
  assert.equal(h.context.state,'suspended');
  const rapid=environment({delayedSuspend:true,stored:'true'});
  rapid.jazz.shake(); await flush();
  rapid.jazz.mute(true); rapid.elapse(300);
  rapid.jazz.mute(false); rapid.finishSuspend(); await flush();
  assert.equal(rapid.context.state,'running'); assert.equal(rapid.loops,1);
  const paused=environment({stored:'true'});
  paused.jazz.shake(); await flush();
  const total=paused.sounding.length;
  paused.step(120);
  assert.equal(paused.sounding.length,total,'A long pause cannot queue extra notes');
  paused.context.state='interrupted'; paused.step(124);
  paused.jazz.shake(); await flush();
  assert.equal(paused.context.state,'running'); assert.equal(paused.loops,1);
  const s = environment({stored:'true'}); s.jazz.effects(false); s.jazz.shake(); await flush();
  assert.equal(s.loops,1); assert.equal(s.sounding.length,1);
  assert.ok(s.sounding[0].buffer.recording);
  s.jazz.mute(true); s.elapse(300); assert.equal(s.loops,0);
  s.jazz.play(); s.jazz.leave(); await flush(); assert.equal(s.loops,0);
  const slow = environment();
  slow.jazz.play();
  await Promise.resolve(); // mute after context resume, while decoding
  slow.jazz.mute(true); await flush();
  assert.equal(slow.loops,0); assert.ok(!slow.jazz.playing);
  console.log('PASS muted defaults, 300ms fades, loop, cue isolation, ducking, rapid restarts, interruptions and mixer storage');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
