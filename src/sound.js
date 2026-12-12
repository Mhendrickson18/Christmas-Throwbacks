/* Airmen of Note recordings. See docs/music.md for credits, edits and provenance. */
(() => {
  'use strict';
  const key = 'xmas-episodes-sound-v1';
  const Context = window.AudioContext || window.webkitAudioContext;
  const path = window.asset?.('assets/window-seat-december.mp3');
  const song = path && !path.startsWith('data:') ? path+'?v=watch-party' : path;
  const tunes = ['Good King Wenceslas and His Merry Band', 'O Christmas Tree'];
  const secondTune = 239; // Edit point in tools/prepare-score.py, in seconds.
  let fixedVolume = false;
  // Leave the media URL unset until the first gesture.
  function player() {
    if (!song || !window.Audio) return;
    try {
      const audio = new Audio();
      if (!audio.canPlayType('audio/mpeg')) return;
      audio.loop = true;
      audio.preload = 'none';
      audio.onpause = announce;
      let last = 0;
      audio.ontimeupdate = () => {
        const current = Number(audio.currentTime >= secondTune);
        if (last!==current) { last=current; announce(); }
      };
      return audio;
    } catch {}
  }
  const announce = () => window.dispatchEvent(new Event('soundchange'));
  let track = player();
  const available = !!(Context || track);
  let enabled = true, level = .62, fx = true, started = false, away = false, ducking = false;
  let readIssue = '', audioIssue = Context || track ? '' : 'This browser cannot play the music.';
  let context, music, effects, master, loop, excerpt, sleepTimer, retryTimer, suspending, token = 0;
  let wantsPlayback = false, previousType;
  let lastCue = -10;
  const samples = new Map(), sources = new Set();

  function preference() {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null && typeof JSON.parse(raw) !== 'boolean') throw Error();
      enabled = raw === null || JSON.parse(raw);
      readIssue = '';
    } catch {
      readIssue = 'Could not read the sound setting. Sound is off for now.';
      enabled = false;
    }
  }
  preference();

  // Synthesize only the familiar globe and tree-light effects.
  const frequency = n => 440 * 2 ** ((n - 69) / 12);
  const {random,min,cos,exp} = Math;
  const vary = d => (2 * random() - 1) * d;

  // Damped resonant modes. The complex recurrence avoids evaluating sin() on
  // every sample. One mono sample serves adjacent pitches within a whole tone.
  const rate = 24000;
  function sample(kind, base) {
    const id = kind + base;
    if (samples.has(id)) return samples.get(id);
    const seconds = {mallet:3.3, glass:2.1, brush:.78}[kind];
    const buffer = context.createBuffer(1, Math.ceil(seconds * rate), rate);
    const data = buffer.getChannelData(0), f = frequency(base);
    function mode(hz, amplitude, decay, phase = 0) {
      if (hz > 8800) return;
      const step = 2 * Math.PI * hz / rate, k = exp(-1 / (rate * decay));
      const a = cos(step) * k, b = Math.sin(step) * k;
      let x = amplitude * cos(phase), y = amplitude * Math.sin(phase);
      const n = min(data.length, Math.ceil(8 * rate * decay));
      for (let i = 0; i < n; i++) {
        data[i] += y;
        const z = x * a - y * b;
        y = x * b + y * a;
        x = z;
      }
    }
    let noise, attack, tail = .012;
    if (kind === 'mallet' || kind === 'glass') {
      const glass = kind === 'glass';
      mode(f,.45,glass ? .42 : .91);
      mode(1.0018*f,.13,.65);
      mode((glass ? 2.76 : 3.995)*f,.077,.145);
      mode((glass ? 5.41 : 9.72)*f,.017,.042);
      noise = .022; attack = .005;
      if (!glass) for (let i=0; i<data.length; i++) data[i] *= .91 + .09*cos(i*31/rate);
    } else {
      noise = 1; attack = .054; tail = .48;
    }
    let low = 0, mid = 0, env = noise;
    const fade = exp(-1/(tail * rate)), n = data.length;
    for (let i = 0; i < n; i++) {
      low += .18 * (vary(1) - low);
      mid += .68 * (low - mid);
      env *= fade;
      const sweep = kind === 'brush' ? .65 - .35 * cos(9*i/rate) : 1;
      data[i] = (data[i] + (low-mid)*env*sweep) * min(1,i/(attack*rate),(n-i)/1200);
    }
    samples.set(id,buffer);
    return buffer;
  }

  function connect() {
    context = new Context();
    context.onstatechange = announce;
    const bus = context.createBiquadFilter();
    bus.type = 'lowpass'; bus.frequency.value = 5100; bus.Q.value = -.8;
    master = context.createGain(); master.gain.value = 0;
    music = context.createGain(); effects = context.createGain();
    music.connect(master); effects.connect(bus);
    bus.connect(master); master.connect(context.destination);
    // Short stereo room response made from filtered noise and early reflections.
    if (context.createConvolver) {
      const room = context.createConvolver(), wet = context.createGain();
      const hz = context.sampleRate, ir = context.createBuffer(2, Math.floor(hz*1.22), hz);
      for (let c = 0; c < 2; c++) {
        const ch = ir.getChannelData(c);
        let x = 0;
        for (let i = Math.round(.018*hz); i < ch.length; i++) {
          x += .32*(vary(1)-x);
          ch[i] = x*exp(-6*i/hz)*.057;
        }
        [.017,.032,.045,.068,.101].forEach((delay, i) => {
          ch[Math.floor(hz*(delay + c*(i%2 ? -.004:.005)))] += .47/(1+i*.44);
        });
      }
      room.normalize = false; room.buffer = ir; wet.gain.value = .27;
      bus.connect(room); room.connect(wet); wet.connect(master);
    }
  }

  function play(kind,pitch,time,hold,loudness,pan=0) {
    const source = context.createBufferSource(), gain = context.createGain();
    const base = Math.round(pitch/3)*3;
    source.buffer = sample(kind,base);
    source.playbackRate.value = 2 ** ((pitch-base+vary(.012))/12);
    const release = .17;
    gain.gain.setValueAtTime(loudness,time);
    gain.gain.setValueAtTime(loudness,time+hold);
    gain.gain.linearRampToValueAtTime(0,time+hold+release);
    source.connect(gain);
    const panNode = pan && context.createStereoPanner ? context.createStereoPanner() : null;
    if (panNode) {
      panNode.pan.value = pan;
      gain.connect(panNode); panNode.connect(effects);
    } else gain.connect(effects);
    source.onended = () => {
      sources.delete(source); source.disconnect(); gain.disconnect(); panNode?.disconnect();
    };
    sources.add(source);
    source.start(time);
    source.stop(time+hold+release+.01);
  }

  function accent(reward) {
    if (!fx || context.currentTime-lastCue < .31) return;
    lastCue = context.currentTime;
    if (reward) play('mallet',79,lastCue+.016,1.08,.087,.23);
    else {
      play('brush',63,lastCue+.012,.54,.25,-.24);
      play('glass',76,lastCue+.39,1.04,.066,.15);
    }
  }

  const canPlay = () => enabled && started && !away && !document.hidden;
  const playing = () => !!(canPlay() && level && (track ?
    !track.paused && !retryTimer && track.readyState>=2 : loop && context?.state==='running'));
  // Only explicit music controls request a foreground music session. Leave
  // ordinary globe sounds in the browser's default mixing mode.
  function playbackSession(on) {
    try {
      const session = window.navigator?.audioSession;
      if (!session) return;
      if (on && previousType===undefined && session.type!=='playback') {
        const prior = session.type;
        session.type = 'playback';
        previousType = prior;
      } else if (!on && previousType!==undefined) {
        if (session.type==='playback') session.type = previousType;
        previousType = undefined;
      }
    } catch {} // The session API is optional. Web Audio still works without it.
  }
  const glide = (node,value,seconds=.025) => {
    const t = context.currentTime;
    node.gain.cancelScheduledValues(t);
    node.gain.setTargetAtTime(value,t,seconds);
  };
  function mix() {
    if (track) {
      const volume = level*(ducking ? .19:1);
      try {
        track.volume = volume;
        fixedVolume = Math.abs(track.volume - volume) > .001;
      } catch { fixedVolume = true; }
      // On devices with hardware-only volume use mute during narration.
      track.muted = !level || (ducking && fixedVolume);
    }
    if (!music) return;
    glide(music,level*(ducking ? .19:1),.046);
    glide(effects,fx && !ducking ? .54:0,.011);
  }
  // A fast unmute can arrive while the audio thread is still stopping.
  // Preserve the promise so start() can wait for a stable state.
  function suspend() {
    if (suspending || context.state!=='running') return;
    const wait = suspending = context.suspend().catch(()=>{});
    wait.then(()=>{ if(suspending===wait) suspending=undefined; });
  }
  function rest() {
    const ticket = ++token;
    track?.pause();
    playbackSession(false);
    clearTimeout(retryTimer); retryTimer=0; clearTimeout(sleepTimer);
    if (loop) { loop.stop(); loop.disconnect(); loop=undefined; }
    if (!context || !master || context.state==='closed') return;
    glide(master,0,.006);
    lastCue = -10;
    for (const source of sources) {
      try { source.stop(context.currentTime+.032); } catch {}
    }
    sleepTimer = setTimeout(() => {
      if (token===ticket) suspend();
    },46);
  }
  function failed(ticket) {
    if (ticket!==token) return;
    rest();
    audioIssue = 'Music paused. Open the speaker menu and tap Play music to retry.';
    announce();
  }
  // The native player talks directly to the device. Its music does not depend
  // on the Web Audio context used for the globe and the tree-light chime.
  async function chime(reward) {
    if (!fx || !Context || !canPlay() || !track) return;
    try {
      if (suspending) await suspending;
      if (!canPlay() || !track) return;
      if (!context || context.state==='closed') connect();
      const ctx = context;
      if (ctx.state!=='running') await ctx.resume();
      if (ctx!==context || !track || !canPlay()) return;
      glide(master,.75,.02);
      mix();
      accent(reward);
    } catch {} // An unavailable chime must not stop the music.
  }
  function fallback(ticket) {
    if (ticket!==token || !track) return;
    const old = track;
    track = undefined;
    old.onerror = old.onwaiting = old.onplaying = old.onpause = old.ontimeupdate = null;
    old.pause();
    old.removeAttribute('src');
    old.load();
    if (Context) start();
    else failed(ticket);
  }
  function playTrack(ticket) {
    const current = track;
    const timeout = () => {
      if (ticket!==token) return;
      clearTimeout(retryTimer);
      retryTimer = setTimeout(()=>fallback(ticket),3500);
      announce();
    };
    current.onerror = () => fallback(ticket);
    current.onwaiting = timeout;
    current.onplaying = () => {
      if (ticket!==token) return;
      clearTimeout(retryTimer); retryTimer = 0; audioIssue='';
      announce();
    };
    mix();
    if (!current.paused && current.readyState>=3) return current.onplaying();
    timeout();
    if (!current.src) current.src = song;
    current.play().catch(()=>fallback(ticket));
  }
  async function start(cue=false) {
    if (!canPlay() || (!Context && !track)) return;
    const ticket = ++token;
    clearTimeout(sleepTimer); clearTimeout(retryTimer); retryTimer=0;
    try {
      if (wantsPlayback && level) playbackSession(true);
      if (track) {
        playTrack(ticket);
        if (cue) chime(false);
        return;
      }
      if (suspending) {
        await suspending;
        if (ticket!==token || !canPlay()) return;
      }
      if (!context || context.state==='closed') {
        samples.clear(); sources.clear(); loop=undefined; excerpt=undefined;
        connect();
      }
      const resuming = context.state!=='running';
      if (resuming) {
        retryTimer = setTimeout(()=>failed(ticket),2400);
        const waking = context;
        await waking.resume();
        // A browser may resolve a blocked unlock long after mute or timeout.
        // Do not leave a silent, running audio graph using battery.
        if (ticket!==token && waking===context && !loop && !retryTimer) {
          suspend();
          return;
        }
      }
      if (ticket!==token || !canPlay()) return;
      clearTimeout(retryTimer); retryTimer=0;
      if (context.state!=='running') return failed(ticket);
      // Decode the embedded excerpt only if the native track cannot play.
      // Keep one buffer per context, including across rapid shakes and resumes.
      if (!loop) {
        retryTimer = setTimeout(()=>failed(ticket),3500);
        if (!excerpt) {
          const bytes = Uint8Array.from(atob(window.jazzExcerpt), c=>c.charCodeAt(0));
          excerpt = context.decodeAudioData(bytes.buffer);
        }
        const buffer = await excerpt;
        if (ticket!==token || !canPlay()) return;
        clearTimeout(retryTimer); retryTimer=0;
        loop = context.createBufferSource();
        loop.buffer = buffer;
        loop.loop = true;
        loop.connect(music);
        loop.start(context.currentTime);
      }
      audioIssue='';
      mix();
      glide(master,1,.018);
      announce();
      if (cue) accent(false);
    } catch { if (track) fallback(ticket); else failed(ticket); }
  }
  function sync() { if (canPlay()) start(); else rest(); }
  function requestMusic() {
    wantsPlayback = true;
    started = true;
    away = false;
    start();
    announce();
  }
  // A fresh graph also gives a user a way to recover an interrupted browser
  // audio device. Never replace a working context on an ordinary shake.
  function resetGraph() {
    rest();
    clearTimeout(sleepTimer);
    const old = context;
    context = master = music = effects = suspending = undefined;
    excerpt = undefined;
    if (old) {
      old.onstatechange = null;
      try { old.close().catch(()=>{}); } catch {}
    }
  }
  function returned() { if (away) { away=false; sync(); } }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) away=false;
    sync();
  });
  window.addEventListener('pagehide',rest);
  window.addEventListener('pageshow',sync);
  window.addEventListener('focus',returned);
  window.addEventListener('storage', event => {
    if (event.key!==key && event.key!==null) return;
    preference(); if(!enabled && (Context || track))audioIssue=''; sync(); announce();
  });

  window.jazz = Object.freeze({
    get enabled() { return enabled; },
    get level() { return level; },
    get fx() { return fx; },
    get warning() { return (enabled && audioIssue) || readIssue; },
    get available() { return available; },
    get deviceVolume() { return !!track && fixedVolume; },
    get song() { return song; },
    get title() { return tunes[Number((track?.currentTime || 0) >= secondTune)]; },
    get excerpt() { return !track && !!loop; },
    get playing() { return playing(); },
    get starting() { return !!retryTimer; },
    play(restart=false) {
      if (!this.available) return;
      if (restart || audioIssue || (!track && context?.state==='interrupted')) {
        resetGraph();
        if (track) track.currentTime=0;
        else track = player();
      }
      if (!level) level = .62;
      if (!enabled) return this.mute(false);
      requestMusic();
    },
    shake() { started=true; away=false; start(true); },
    reward() {
      if (track) chime(true);
      else if (canPlay() && loop && context?.state==='running') accent(true);
    },
    mute(value) {
      const wasEnabled = enabled;
      enabled = !value;
      if(!enabled && (Context || track))audioIssue='';
      try {
        const raw = JSON.stringify(enabled);
        localStorage.setItem(key,raw);
        if (localStorage.getItem(key)!==raw) throw Error();
        readIssue='';
      } catch { readIssue = 'Sound setting changed for this visit only.'; }
      if (enabled && !wasEnabled) return requestMusic();
      if (enabled) away=false;
      else wantsPlayback=false;
      sync(); announce();
    },
    volume(value) {
      if (!Number.isFinite(value)) return;
      level = min(1,Math.max(0,value));
      if (!level) playbackSession(false);
      else if (canPlay() && wantsPlayback) playbackSession(true);
      mix(); announce();
    },
    effects(value) { fx=!!value; mix(); announce(); },
    duck(value) { ducking=!!value; mix(); },
    leave() { away=true; ducking=false; rest(); }
  });
})();
