/* Christmas Throwbacks | liquid, glass and miniature illumination.
 * The plate contains the fixed diorama, plinth and the room reflected in the glass.
 * Moving light, airborne particles and episode details are drawn at view resolution.
 * Units are seconds and globe radii. The camera sits on +Z, Y points down.
 */
(() => {
  'use strict';
  const TAU = Math.PI * 2, clamp = v => Math.min(1, Math.max(0, v));
  const smooth = v => (v = clamp(v), v*v*(3 - 2*v));
  const R = .468, CY = .424, CUT = .814;
  const EYE = 6, FOCAL = Math.sqrt(EYE*EYE - 1);
  const WALL = .951, WALL2 = WALL*WALL;
  const rayCount = 224, depthCount = 128;
  let rays;
  // Trace a camera ray through the two spherical boundaries into water.
  // b is the ray's impact parameter. In a concentric shell n*b is conserved.
  // Invert the front branch of the lens map at each depth once, then interpolate.
  function buildLens() {
    const ng = 1.51, nw = 1.333, inner = .965;
    const profile = [];
    for (let i = 0; i <= rayCount; ++i) {
      const b = .984*i/rayCount;
      const theta = Math.asin(b) - Math.asin(b/EYE)
        - Math.asin(b/ng) + Math.asin(b/(ng*inner)) - Math.asin(b/(nw*inner));
      profile.push([b/(nw*Math.cos(theta)), Math.tan(theta), FOCAL*b/Math.sqrt(EYE*EYE-b*b)]);
    }
    const out = [];
    for (let k = 0; k <= depthCount; ++k) {
      const z = 2*k/depthCount - 1;
      const row = new Float32Array(rayCount + 2);
      let j = 0, u = 0, last = 0;
      for (const [a, t, b] of profile) {
        const p = (a + z*t)*rayCount;
        if (p < u) break; // No light reaches the camera beyond this critical angle.
        while (j <= p && j < row.length) {
          row[j] = last + (b-last)*(j-u)/(p-u || 1);
          ++j;
        }
        u = p;
        last = b;
      }
      row.fill(last, j);
      out.push({ row, limit:u/rayCount });
    }
    return out;
  }

  // Stationary snow shelf, slightly convex with grains at different heights.
  function bed(p) {
    return .666 - .072*p.x*p.x + .085*p.z + p.grain;
  }
  function reseed(p, first) {
    p.x = (Math.random()-.5)*.92;
    p.z = Math.random()*.78-.24;
    p.y = -Math.sqrt(WALL2 - p.x*p.x - p.z*p.z) + .016;
    if (first) p.y += Math.random() * (bed(p)-p.y);
    p.vx = p.vz = 0;
    p.vy = p.terminal;
    p.age = first ? 2 : 0;
  }
  function particle(i, drifting) {
    const p = {
      slow: drifting, rest: !drifting,
      size: .004 + .008*Math.random()**2, grain: .038*(Math.random()-.5),
      phase: Math.random()*TAU, rate: 1.4 + Math.random()*2.2,
      drag: 3.25 + Math.random()*2.7,
      terminal: drifting ? .041 + .058*Math.random() : .18 + .26*Math.random(),
      x: (Math.random()-.5)*1.02, z: .09 + Math.random()*.29,
      y: 0, vx: 0, vy: 0, vz: 0, age: 2, type: i%3
    };
    p.y = bed(p);
    if (drifting) reseed(p, true);
    return p;
  }
  function stir(p, spin, power) {
    // Vary lift and drag separately. Heavy grains only travel a short way.
    p.rest = false;
    p.vx = .22*p.vx + spin*(1.45 + 1.7*Math.random()) + (Math.random()-.5)*5;
    p.vy = -power*(3 + 6.7*Math.random())*(.76 + .32*p.y);
    p.vz = (Math.random()-.5)*5.9;
    p.age = 1;
  }
  function transport(p, dt, time, turn, tilt, ambient) {
    p.age += dt;
    // Fluid relaxes into a circulating wake. Use exponential drag towards the
    // local velocity plus terminal descent, stable across 16–80 ms frames.
    const follow = 1 - Math.exp(-dt*p.drag);
    const wave = Math.sin(p.phase + time*p.rate + p.z*3);
    const curl = Math.cos(p.phase - time*1.1 + p.y*3.8);
    const drift = p.slow && ambient ? 1.3 : 1;
    p.vx += follow * (turn*(p.y + .44*curl) + .043*wave*drift + tilt - p.vx);
    p.vy += follow * (-turn*(p.x + .17*wave) + p.terminal*drift - p.vy);
    p.vz += follow * (.57*turn*(wave - p.z) + .025*curl - p.vz);
    p.x += dt*p.vx;
    p.y += dt*p.vy;
    p.z += dt*p.vz;
    // Inelastic collision. Only the outward normal component reverses.
    const d2 = p.x*p.x + p.y*p.y + p.z*p.z;
    if (d2 > WALL2) {
      const a = 1.27*Math.max(0, p.x*p.vx + p.y*p.vy + p.z*p.vz)/d2;
      p.vx -= a*p.x; p.vy -= a*p.y; p.vz -= a*p.z;
      const s = WALL/Math.sqrt(d2);
      p.x *= s; p.y *= s; p.z *= s;
    }
    const y = bed(p);
    if (p.y >= y && p.vy >= 0) {
      if (Math.abs(turn) > .22) {
        p.y = y;
        p.vy *= -.35;
      } else if (p.slow) reseed(p, false);
      else {
        p.y = y;
        p.vx = p.vy = p.vz = 0;
        p.rest = true;
      }
    }
  }

  function sprite(color, stops) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'), f = g.createRadialGradient(32,32,0,32,32,32);
    for (const [r, a] of stops) f.addColorStop(r,'rgba('+color+','+a+')');
    g.fillStyle = f; g.fillRect(0,0,64,64);
    return c;
  }
  function makeAtlas() {
    const flake = [[0,1],[.43,.99],[.68,.8],[.84,.26],[1,0]];
    const glow = [[0,1],[.085,.8],[.22,.42],[.48,.14],[.76,.045],[1,0]];
    return [
      sprite('255,246,226',flake),sprite('242,247,255',flake),sprite('255,235,204',flake),
      sprite('255,243,225',[[0,.65],[.52,.55],[.75,.31],[1,0]]),
      sprite('255,178,83',glow),sprite('246,232,191',glow),sprite('155,209,255',glow),
      sprite('255,94,51',glow),sprite('142,232,173',glow)
    ];
  }
  function keyOf(ep) {
    if (!ep || ep.show.custom) return 'custom';
    return ep.plate || ep.show.id;
  }
  window.globePlate = keyOf;
  const src = key => window.asset('assets/'+key+'.webp');

  // Select bright local maxima on the miniature itself. Read only a thumbnail,
  // once per load. A file: browser can deny readback, in which case skip lamps.
  function lampsOf(image) {
    try {
      const c = document.createElement('canvas');
      const w = c.width = 112, h = c.height = 123;
      const g = c.getContext('2d', { willReadFrequently:true });
      g.drawImage(image,0,0,w,h);
      const data = g.getImageData(0,0,w,h).data, candidates = [];
      const light = i => .32*data[i] + .56*data[i+1] + .12*data[i+2];
      for (let y=34; y<83; ++y) for (let x=12; x<100; ++x) {
        const i = 4*(y*w+x);
        const l = light(i);
        if (l < 151 || ((x/w-.5)**2 + ((y/h-CY)*1.1)**2) > .144) continue;
        const contrast = l - .25*(light(i-12)+light(i+12)+light(i-12*w)+light(i+12*w));
        if (contrast < 63) continue;
        const r = data[i], green = data[i+1], b = data[i+2];
        const color = b > r ? 6 : green > r ? 8 : green < .67*r ? 7 : 4;
        candidates.push({ x:(x+.5)/w, y:(y+.5)/h, score:contrast, color });
      }
      const chosen = [];
      for (const lamp of candidates.sort((a,b) => b.score-a.score)) {
        if (chosen.every(o => (lamp.x-o.x)**2 + (lamp.y-o.y)**2 > .0014)) chosen.push(lamp);
        if (chosen.length === 20) break;
      }
      return chosen;
    } catch { return []; }
  }

  function noCanvas(canvas) {
    // Preserve a tactile, focusable target and show the static diorama instead.
    let ready = Promise.resolve(), serial = 0;
    const noop = () => {};
    return {
      set(ep) {
        const n = ++serial, key = keyOf(ep);
        const url = src(key);
        canvas.style.background = 'center / contain no-repeat url("'+url+'")';
        ready = new Promise(resolve => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => {
            if (n === serial && key !== 'custom') canvas.style.backgroundImage = 'url("'+src('custom')+'")';
            resolve(null);
          };
          image.src = url;
        });
      },
      ready:()=>ready, snapshot:()=>canvas, refresh:noop, drag:noop, ambient:noop, reward:noop, celebrate:noop
    };
  }
  window.createGlobe = function createGlobe(canvas) {
    let g;
    try { g = canvas.getContext('2d', {alpha:true}); } catch {}
    if (!g) return noCanvas(canvas);
    const motion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = !!motion?.matches, visible = true, ambient = false;
    let current, incoming, target, ticket = 0, ready = Promise.resolve();
    const cache = new Map();
    let release = 0, releaseAt = 0;
    let time = 0, shake = 20, thanks = 20, blendStart = 0, tilt = 0, pull = 0, spin = 1, energy = 1;
    let last = 0, raf = 0, timer = 0, count = 0;
    let w = canvas.width, h = canvas.height, radius = w*R;
    const specks = [], atlas = makeAtlas();
    const magic = window.createChristmasMagic?.();
    let drifting = 112;
    rays ||= buildLens();
    canvas.style.transformOrigin = '50% 96%';

    function plate(key) {
      if (cache.has(key)) {
        const record = cache.get(key);
        cache.delete(key); cache.set(key,record);
        return record;
      }
      const record = new Promise(resolve => {
        const image = new Image();
        image.decoding = 'async';
        image.onload = () => resolve({image,lamps:lampsOf(image),generic:key==='custom'});
        image.onerror = () => {
          cache.delete(key);
          resolve(key !== 'custom' ? plate('custom') : null);
        };
        image.src = src(key);
      });
      cache.set(key, record);
      if (cache.size > 3) cache.delete(cache.keys().next().value);
      return record;
    }
    function fit() {
      const width = canvas.clientWidth || 600;
      // Native plate width is 1200. Do not rasterize the same source at 4K.
      const px = Math.round(Math.min(1200,Math.max(560,width*Math.min(window.devicePixelRatio || 1.5,2.25)))/10)*10;
      if (w !== px || h !== Math.round(px*1.1)) {
        w = canvas.width = px; h = canvas.height = Math.round(px*1.1); radius = R*w;
      }
      count = width < 390 ? 425 : width < 680 ? 710 : 900;
      while (specks.length < count) specks.push(particle(specks.length,specks.length<drifting));
      draw();
    }
    function light(id,x,y,size,alpha) {
      if (alpha < .003) return;
      g.globalAlpha = clamp(alpha);
      g.drawImage(atlas[id],x-size,y-size,2*size,2*size);
    }
    function display(world,alpha,shared=false,detailAlpha=alpha) {
      if (!world || !world.plate || alpha <= 0) return;
      const { image, lamps } = world.plate;
      g.globalAlpha = alpha;
      if (!shared) g.drawImage(image,0,0,w,h);
      if (world.ep && (!world.plate.generic || keyOf(world.ep)==='custom') && window.drawDetail) {
        g.save();
        g.globalAlpha=detailAlpha;
        try { window.drawDetail(g, world.ep,w,h,time); } finally { g.restore(); }
      }
      if (shared) { g.globalAlpha=1; return; }
      const breath = ambient ? .19 : .11;
      for (let i=0; i<lamps.length; ++i) {
        const lamp = lamps[i];
        const pulse = .5 + .31*Math.sin(i*5.3+time*1.17) + .19*Math.cos(i*1.3-time*2.81);
        const beat = Math.exp(-8*(thanks - .15 - .59*lamp.x)**2);
        light(lamp.color,w*lamp.x,h*lamp.y,radius*(.067+.081*beat),alpha*(breath*pulse + .055 + .55*beat));
      }
      g.globalAlpha = 1;
    }
    function flake(p) {
      const u = Math.sqrt(p.x*p.x + p.y*p.y);
      if (u < .00001) return;
      const z = (p.z+1)*depthCount*.5, k = z|0, a = z-k;
      const near = rays[k], far = rays[k+1];
      const fade = clamp((near.limit*(1-a) + far.limit*a - u)*22);
      if (!fade) return;
      const q = u*rayCount, j = q|0, v = q-j;
      const b = (near.row[j]*(1-v) + near.row[j+1]*v)*(1-a) +
                (far.row[j]*(1-v) + far.row[j+1]*v)*a;
      // The glass has thickness and an imperfect, hand-blown silhouette.
      // Let grains disappear behind the reflective edge, not across its outline.
      const rim = smooth((.937-b)*23);
      if (!rim) return;
      const mag = b/u, x = p.x * mag, y = p.y * mag;
      // The miniature blocks the back of the water column below its roof line.
      // Let the foreground particles pass the wall and props unobstructed.
      const roof = -.47 + .08*x;
      const inside = smooth((y-roof)*7) * smooth((.89 - Math.abs(x))*7);
      const occ = 1 - smooth((.19-p.z)*4.5)*inside;
      const frost = clamp((bed(p)-p.y)*18);
      if (occ < .01 || frost < .01 || y > .814) return;
      const blur = clamp((Math.abs(p.z - .24)-.3)*3);
      const brilliance = .61 + .31*Math.sin(p.phase + time*p.rate + p.x*6)**2;
      const alpha = rim * fade * occ * frost * clamp(p.age*1.3) * brilliance * (1-blur*.4) * (p.slow ? .72 : 1);
      const size = Math.max(1.12, radius * p.size*mag * (1 + .98*blur));
      const sx = w*.5 + x*radius, sy = CY*h + y*radius;
      if (shake < .44 && !p.slow) {
        const smear = radius * mag * .005;
        light(p.type,sx-smear*p.vx,sy-smear*p.vy,size*1.15,.22*alpha);
      }
      light(blur > .42 ? 3 : p.type,sx,sy,size,alpha);
    }
    function reflections(angle) {
      // Approximate distant spherical sources by their half-vector. The projected
      // footprint narrows toward the limb; glints stay in world space as glass rolls.
      const reward = Math.exp(-5*(thanks-.45)**2);
      const pulse = .76 + .16*Math.sin(time*.87) + .08*Math.cos(time*2.13);
      for (let i=0; i<6; i++) {
        const az = [3.92,4.26,3.34,5.41,.21,2.59][i] - angle*1.44;
        const inc = [1.02,1.03,1.19,.85,1.23,1.05][i];
        const z = Math.cos(inc), span = Math.sin(inc)*FOCAL/(EYE-z);
        const x = w*.5+radius*span*Math.cos(az), y = CY*h+radius*span*Math.sin(az);
        const intensity = (.12+ .35*(1-z)**5)*(pulse + .52*reward + 2.1*Math.abs(angle));
        const color = i === 3 || i === 5 ? 6 : 4;
        light(color,x,y,radius*.105,intensity);
        g.save(); g.translate(x,y); g.rotate(az); g.scale(.38*z,1);
        light(color===6?6:5,0,0,.068*radius,intensity*2.5);
        g.restore();
      }
      light(4,w*.39,h*.46,radius*.91,.21*reward);
      g.globalAlpha = 1;
    }
    function draw() {
      if (g.isContextLost?.()) return;
      g.clearRect(0,0,w,h);
      const angle = reduced ? 0 : tilt + .061*spin*energy*Math.exp(-5.6*shake)*Math.sin(shake*24);
      canvas.style.rotate = Math.abs(angle) < .0002 ? '' : (angle+'rad');
      let mix = incoming ? smooth((time-blendStart)/.245) : 0;
      if (incoming && (mix>=1 || reduced || document.hidden || !visible)) {
        current = incoming; incoming = null; mix = 0;
      }
      const shared = incoming && current?.plate===incoming.plate;
      display(current,1,false,shared?1-mix:1);
      if (incoming) display(incoming,mix,shared);
      if (!current?.plate) return;
      g.save();
      g.beginPath(); g.rect(0,0,w,CUT*h); g.clip();
      g.beginPath(); g.arc(w*.5,CY*h,radius*.941,0,TAU); g.clip();
      if (running()) {
        magic?.draw(g,time,w*.5,CY*h,radius);
        if (magic && drifting !== magic.drift) {
          // Reuse the normal particle budget. Only the persistent snow changes.
          const from=Math.min(drifting,magic.drift), to=Math.max(drifting,magic.drift);
          drifting=magic.drift;
          for (let i=from;i<to;i++) specks[i]=particle(i,i<drifting);
        }
        for (let i=0;i<count;++i) if (!specks[i].rest) flake(specks[i]);
      }
      reflections(angle);
      g.restore();
    }
    function simulate(dt) {
      const steps = Math.ceil(dt * 90);
      if (!steps) return;
      const delta = dt/steps;
      for (let step=0;step<steps;++step) {
        time += delta; shake += delta; thanks += delta;
        tilt += (pull - tilt)*(1 - Math.exp(-delta*19));
        const turn = spin*3.7*energy*Math.exp(-2.9*shake);
        for (let i=0; i<count; i++) {
          const p = specks[i];
          if (!p.rest) transport(p,delta,time,turn,tilt*2,ambient);
        }
      }
    }
    function stop() {
      if (timer) clearTimeout(timer);
      if (raf) cancelAnimationFrame(raf);
      timer = raf = last = 0;
    }
    function running() { return visible && !document.hidden && !reduced; }
    function wake() {
      if (timer) clearTimeout(timer);
      timer = 0;
      if (running() && !raf) raf = requestAnimationFrame(frame);
    }
    function frame(now) {
      raf = 0;
      if (!running()) return;
      const dt = last ? Math.min(.09,Math.max(0,(now-last)*.001)) : 1/60;
      last = now;
      simulate(dt);
      draw();
      if (magic?.active || shake<2.1 || thanks<1.6 || incoming || pull || Math.abs(tilt)>.0002) wake();
      else timer = setTimeout(wake,shake<7 ? 23 : 46);
    }
    function calm() {
      if (incoming) { current = incoming; incoming = null; }
      release = tilt = pull = 0; shake = thanks = 20;
      for (const p of specks) if (!p.slow) p.rest = true;
    }
    function sync() {
      if (!running()) { stop(); calm(); magic?.cancel(); }
      draw(); wake();
    }
    function set(ep, animate=false) {
      if (!animate && target && current?.plate && target.id === ep?.id) { pull = 0; return; }
      const n = ++ticket;
      target = ep;
      if (incoming && time > blendStart+.12) current = incoming;
      incoming = null;
      if (animate && running()) {
        // Pointer-up clears pull just before set(). Carry that gesture into
        // the angular impulse for one event, then forget it.
        const flick = pull || (time-releaseAt < .1 ? release : 0);
        release = 0;
        spin = Math.abs(flick) > .004 ? Math.sign(flick) : Math.random()<.5 ? -1 : 1;
        energy = .82 + .26*Math.random() + Math.min(.32,Math.abs(flick)*4);
        magic?.shake(time);
        shake = 0;
        for (let i=0;i<count;i++) stir(specks[i],spin,energy);
      } else calm();
      pull = 0;
      const start = time;
      if (ep && window.prepareDetail) {
        Promise.resolve().then(() => window.prepareDetail(ep)).then(() => {
          if (ticket === n) draw();
        }).catch(() => {}); // Art that fails to load must not block the scene.
      }
      ready = plate(keyOf(ep)).then(art => {
        if (ticket !== n) return;
        const world = {ep,plate:art};
        // Keep the shake target visible when the network loses both plates.
        // A new selection or an online event will retry the missing assets.
        if (!art) canvas.style.background = 'radial-gradient(circle at 50% 42%, #15352c 0%, #0a1916 46%, #c3ac7c 51%, transparent 52%)';
        else canvas.style.background = '';
        if (art && current?.plate && animate && running()) {
          incoming = world;
          blendStart = Math.max(time,start+.145);
        } else current = world;
        draw(); wake();
      });
      wake();
    }
    if (window.ResizeObserver) new ResizeObserver(fit).observe(canvas);
    else window.addEventListener('resize',fit);
    if (window.IntersectionObserver) new IntersectionObserver(entries=>{
      visible = entries[entries.length-1].isIntersecting; sync();
    }).observe(canvas);
    document.addEventListener('visibilitychange',sync);
    window.addEventListener('pagehide',stop);
    window.addEventListener('online',()=>{
      if (target && (!current?.plate || (current.plate.generic && keyOf(target)!=='custom'))) {
        const retry = target;
        target = null;
        set(retry);
      }
    });
    window.addEventListener('pageshow',sync);
    canvas.addEventListener('contextrestored',sync);
    const motionChange = () => { reduced = !!motion.matches; sync(); };
    if (motion?.addEventListener) motion.addEventListener('change',motionChange);
    else motion?.addListener?.(motionChange);
    fit();
    return {
      set,
      drag(dx,dy=0) {
        if (!running()) return;
        if (!dx && pull) { release = pull; releaseAt = time; }
        pull = .073*Math.tanh(dx*5)*(1 + .12*Math.tanh(Math.abs(dy)*3));
        wake();
      },
      celebrate() { if (running()) { magic?.celebrate(time); wake(); } },
      reward() { if (running()) { thanks = 0; wake(); } },
      ambient(value) { ambient = !!value; wake(); },
      ready:() => ready,
      refresh:draw,
      snapshot() {
        if (incoming) { current = incoming; incoming = null; draw(); }
        return canvas;
      }
    };
  };
})();
