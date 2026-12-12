/* Window Seat, December. Original score and instrumental models for Christmas Throwbacks. */
(() => {
  'use strict';
  const key = 'xmas-episodes-sound-v1';
  const Context = window.AudioContext || window.webkitAudioContext;
  const song = window.asset?.('assets/window-seat-december.mp3');
  let fixedVolume = false;
  // Leave the media URL unset until the first gesture. The synth also works
  // offline or in a browser that cannot load or decode the recording.
  function player() {
    if (!song || !window.Audio) return;
    try {
      const audio = new Audio();
      if (!audio.canPlayType('audio/mpeg')) return;
      audio.loop = true;
      audio.preload = 'none';
      audio.onpause = announce;
      return audio;
    } catch {}
  }
  const announce = () => window.dispatchEvent(new Event('soundchange'));
  let track = player();
  const available = !!(Context || track);
  let enabled = true, level = .62, fx = true, started = false, away = false, ducking = false;
  let readIssue = '', audioIssue = Context || track ? '' : 'This browser cannot play the music.';
  let context, music, effects, master, timer, sleepTimer, retryTimer, suspending, token = 0;
  let wantsPlayback = false, previousType;
  let beat = 0, next = 0, hand = 0, lastCue = -10;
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

  // Bass note, then left hand voicing. Each line of the head lasts eight bars.
  const chords = {
    F:[41,57,62,64,67], Bb:[34,57,60,62,65], Bbm:[34,56,60,61,65],
    Am:[33,55,59,60,64], D:[38,54,60,64,69], Db:[37,53,59,63,68],
    Gm:[31,53,58,62,69], C:[36,52,58,62,69], Dm:[38,53,57,60,64],
    G:[31,53,59,64,69], F7:[41,57,63,67,72], Eb:[39,55,61,65,70],
    Ab:[32,55,58,60,63], Em:[40,55,58,62,69], A:[33,55,61,65,70],
    Cm:[36,55,58,62,63], EbM:[39,55,58,62,65], F6:[41,57,60,62,67]
  };
  const form = [
    'F Bb F D Gm Db Gm C',
    'F D Gm C Am D Gm C',
    'F F7 Bb Bbm Am D Gm C',
    'Cm F7 Bb Eb Ab Db Gm C',
    'F D Gm C Em A Dm G',
    'Bb Bbm Am D Gm C F F7',
    'Bb Eb Am D Gm C F D',
    'Gm C Am D Gm C F6 C'
  ].join(' ').split(' ');
  // Eighth-note positions. Capitals start at middle C, lower case an octave higher.
  // h = B flat, s = E flat, x = D flat, y = A flat, v = F sharp.
  const notes = {C:60,X:61,D:62,S:63,E:64,F:65,V:66,G:67,Y:68,A:69,H:70,B:71};
  const melody = [
    '....A.cd f....... ..ge.d.. A....... ......h. y....... ..df..d. ....GAH.',
    '.c..A.G. v...d.c. .A.F..G. E.....GA c..ed..c A...v... .f..d.A. G.......',
    '....A.cd s..c..A. ..f.d.c. x..c.Y.. .G..e.d. c...A.V. ..H.d.f. e.....G.',
    's..d..H. ...c.s.f d....... ..H...G. c..H..Y. ...x.s.. .d..A.F. E.......',
    '..A.c.ed c.A...V. G..A.H.d ...c..A. G..H..d. x..H..G. A.c.e.f. d...B...',
    '...A..cd f..x..Y. ..e.d.c. A.....V. ..A.F.D. E..G..H. A....... ....s.d.',
    '..H.d.f. g..f..s. e....d.c A....V.. .G..H.d. c.....AG F..A.c.e d.......',
    '...d..f. e...d.G. .c..A.G. V..A..c. d....A.F E..G..H. A....... ........'
  ].join(' ').split(' ');
  const frequency = n => 440 * 2 ** ((n - 69) / 12);
  const {random,min,cos,exp} = Math;
  const vary = d => (2 * random() - 1) * d;

  // Damped resonant modes. The complex recurrence avoids evaluating sin() on
  // every sample. One mono sample serves adjacent pitches within a whole tone.
  const rate = 24000;
  function sample(kind, base) {
    const id = kind + base;
    if (samples.has(id)) return samples.get(id);
    const seconds = {piano:3.9, bass:2.15, mallet:3.3, glass:2.1, brush:.78, tap:.32}[kind];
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
    let noise = .038, attack = .0035, tail = .012;
    if (kind === 'piano') {
      // Slightly stretched steel strings ring in sympathetic pairs. The short,
      // brighter hammer attack yields to the slower undamped string.
      const hold = 1.22 * (220 / f) ** .33;
      [.36,.22,.105,.06,.029,.012,.003,.009,.005,.004,.002].forEach((amp, j) => {
        const h = j + 1, hz = f * h * Math.sqrt(1 + .00013 * (h*h - 1));
        const duration = hold / (1 + j * .49);
        mode(hz, amp * .67, duration, j * .71);
        if (j < 5) mode(hz * 1.00125, amp * .33, duration * .88, j * .71 + .13);
        mode(hz * 1.0004, amp * .28, .09 / (1 + .25*j), j * .74);
      });
      mode(116,.024,.035);
      mode(235,.018,.029);
    } else if (kind === 'bass') {
      [.37,.26,.11,.035,.015,.028,.019,.012,.006,.003].forEach((amp, j) => {
        const hz = (j + 1) * f * (1 + .000032 * j * j);
        mode(hz, amp, .60 / (1 + .52*j), j * .35);
        mode(hz * 1.012, amp * .42, .065, j * .35);
      });
      mode(98,.062,.076); mode(175,.034,.064);
      noise = .085; attack = .002; tail = .022;
    } else if (kind === 'mallet' || kind === 'glass') {
      const glass = kind === 'glass';
      mode(f,.45,glass ? .42 : .91);
      mode(1.0018*f,.13,.65);
      mode((glass ? 2.76 : 3.995)*f,.077,.145);
      mode((glass ? 5.41 : 9.72)*f,.017,.042);
      noise = .022; attack = .005;
      if (!glass) for (let i=0; i<data.length; i++) data[i] *= .91 + .09*cos(i*31/rate);
    } else {
      const tap = kind === 'tap';
      noise = 1; attack = tap ? .0015 : .054; tail = tap ? .051 : .48;
      if (tap) { mode(188,.082,.047); mode(339,.059,.036); }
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
    music.connect(bus); effects.connect(bus);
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

  function play(kind,pitch,time,hold,loudness,pan=0,cue=false) {
    const source = context.createBufferSource(), gain = context.createGain();
    const base = Math.round(pitch/3)*3;
    source.buffer = sample(kind,base);
    source.playbackRate.value = 2 ** ((pitch-base+vary(.012))/12);
    const release = kind === 'bass' ? .075 : .17;
    gain.gain.setValueAtTime(loudness,time);
    gain.gain.setValueAtTime(loudness,time+hold);
    gain.gain.linearRampToValueAtTime(0,time+hold+release);
    const out = cue ? effects : music;
    source.connect(gain);
    const panNode = pan && context.createStereoPanner ? context.createStereoPanner() : null;
    if (panNode) {
      panNode.pan.value = pan;
      gain.connect(panNode); panNode.connect(out);
    } else gain.connect(out);
    source.onended = () => {
      sources.delete(source); source.disconnect(); gain.disconnect(); panNode?.disconnect();
    };
    sources.add(source);
    source.start(time);
    source.stop(time+hold+release+.01);
  }

  const duration = 60/80;
  function scheduleBeat(number, time) {
    const index = Math.floor(number/4)%64, section = index>>3, b = number%4;
    const pass = Math.floor(number/256)%3;
    const chord = chords[form[index]], root = chord[0], nextRoot = chords[form[(index+1)%64]][0];
    const hush = index<4 || index>=62;
    const walking = !hush && (section===4 || (section===6 && pass!==1));
    const swing = .632 + vary(.018);
    const weight = [ .82,.94,1,.91,1.05,.93,1,.86 ][section] * (1+vary(.064));
    if (b===0 || (b===2 && !hush) || walking) {
      // Read the third from the whole voicing. The lowest piano note is
      // often a seventh. Em here is the half-diminished ii leading to A7.
      const third = chord.some(n => (n-root)%12===4) ? 4 : 3;
      const fifth = form[index]==='Em' ? root-6 : root > 38 ? root-5 : root+7;
      const pitch = [root,root+third, fifth, nextRoot+(nextRoot>fifth ? -1:1)][b];
      play('bass',pitch,time+vary(.007),duration*(walking ? .81 : 1.65),.285*weight*(b===0 ? 1:.79),-.06);
    }
    // In the second chorus, leave room for the mallet solo. In the
    // final chorus let the right hand drop out on alternating turnarounds.
    const solo = pass===1 && (section===1 || section===3) && index%8<6;
    const sync = solo ? 2 : (index+pass)%3;
    if (b===0 || (b===2 && !hush && sync!==2)) {
      const when = time + (b ? swing*duration : 0) + .013 + vary(.008);
      const length = b ? .56 : (hush || sync===2 ? 2.08:1.17);
      const voicing = chord.slice(1);
      if (b || solo) voicing.shift();
      voicing.forEach((pitch,i) => {
        play('piano',pitch,when+i*.009,length,.122*weight*(b ? .63:1)*(1+vary(.085)),-.21+.03*i);
      });
    }
    for (let sub=0; sub<2; sub++) {
      const pos = 2*b+sub, letter = melody[index][pos];
      if (letter==='.') continue;
      let pitch = notes[letter.toUpperCase()] + (letter===letter.toLowerCase() ? 12:0);
      const mallet = (section===3 || section===6 || (pass===1 && section===1)) && index%8<6;
      const when = time + (sub ? swing*duration:0) + .026 + vary(.012);
      const gap = melody[index].slice(pos+1).search(/[^.]/);
      const length = gap<0 ? (mallet ? 1.74 : 1.11) : (gap+.86)*duration/2;
      if (pass===2 && ((section===4 && sub) || (index%8===7 && section%2===0))) continue;
      play(mallet ? 'mallet':'piano',pitch,when,length,(mallet ? .154:.215)*weight*(sub ? .82:1),mallet ? .24:.04);
      if (index%8===6 && b===0 && !sub && pitch<=72) play('glass',pitch+12,when+.065,1.1,.043,.29);
    }
    if (!hush) {
      if (b%2===0) play('brush',60,time,.69,.27*weight,.24);
      else play('tap',60,time+.02+vary(.012),.23,.16*weight,.23);
      if (walking && b%2) play('tap',63,time+duration*swing,.14,.079,.23);
    }
  }
  function tick() {
    if (!canPlay() || context.state!=='running') return;
    // Do not catch up missed beats after timer starvation.
    if (next < context.currentTime+.01) next = context.currentTime+.058;
    while (next < context.currentTime+.31) {
      hand = beat;
      scheduleBeat(beat++,next);
      next += duration;
    }
  }
  function accent(reward) {
    if (!fx || context.currentTime-lastCue < .31) return;
    lastCue = context.currentTime;
    const chord = chords[form[Math.floor(hand/4)%64]];
    if (reward) play('mallet',chord[4]+12,lastCue+.016,1.08,.087,.23,true);
    else {
      play('brush',63,lastCue+.012,.54,.25,-.24,true);
      play('glass',chord[3]+12,lastCue+.39,1.04,.066,.15,true);
    }
  }

  const canPlay = () => enabled && started && !away && !document.hidden;
  const playing = () => !!(canPlay() && level && (track ?
    !track.paused && !retryTimer && track.readyState>=2 : timer && context?.state==='running'));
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
    clearTimeout(retryTimer); retryTimer=0; clearTimeout(sleepTimer); clearInterval(timer); timer = 0;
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
      hand = Math.floor(track.currentTime/duration);
      accent(reward);
    } catch {} // An unavailable chime must not stop the music.
  }
  function fallback(ticket) {
    if (ticket!==token || !track) return;
    const old = track;
    track = undefined;
    old.onerror = old.onwaiting = old.onplaying = old.onpause = null;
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
        samples.clear(); sources.clear(); clearInterval(timer); timer=0;
        connect();
      }
      const resuming = context.state!=='running';
      if (resuming) {
        retryTimer = setTimeout(()=>failed(ticket),2400);
        const waking = context;
        await waking.resume();
        // A browser may resolve a blocked unlock long after mute or timeout.
        // Do not leave a silent, running audio graph using battery.
        if (ticket!==token && waking===context && !timer && !retryTimer) {
          suspend();
          return;
        }
      }
      if (ticket!==token || !canPlay()) return;
      clearTimeout(retryTimer); retryTimer=0;
      if (context.state!=='running') return failed(ticket);
      audioIssue='';
      mix();
      const scheduling = !timer;
      if (scheduling) {
        glide(master,.75,.064);
        next = context.currentTime+.082;
        tick();
        timer = setInterval(tick,112);
      }
      if (scheduling || resuming) announce();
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
    beat = hand = 0;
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
      else if (canPlay() && timer && context?.state==='running') accent(true);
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
