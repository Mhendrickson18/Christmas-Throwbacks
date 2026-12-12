// Each card belongs to this device. Keep the original ordered trope indices.
(() => {
  'use strict';
  const key = 'xmas-episodes-bingo-v1';
  const lines = [[0,5,10,15],[3,6,9,12]];
  for(let k=0;k<4;k++) lines.push([0,1,2,3].map(i=>4*k+i), [0,1,2,3].map(i=>4*i+k));
  const wins = marks => lines.filter(line=>line.every(i=>marks.includes(i))).flat();
  function deal() {
    const pool = db.tropes.map((_,i)=>i);
    for(let i=pool.length-1;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1));
      [pool[i],pool[j]] = [pool[j],pool[i]];
    }
    return {c:pool.slice(0,16),m:[],won:false};
  }
  let card, raw, pending=false, conflict=false;
  function read() {
    let value;
    try { value = localStorage.getItem(key); }
    catch { card ||= deal(); pending=true; return; }
    if (value===raw && card) return;
    if (pending) { conflict=true; return; }
    raw=value;
    try { card=db.validateBingo(JSON.parse(value)); }
    catch { card=null; }
    if (!card) card=deal();
  }
  function save() {
    const next=JSON.stringify(card);
    pending=true;
    try {
      const before=localStorage.getItem(key);
      if(before!==raw && before!==next && !(raw===undefined && before===null)) {conflict=true;return}
      localStorage.setItem(key,next);
      if(localStorage.getItem(key)===next){raw=next;pending=conflict=false}
    } catch {}
  }
  addEventListener('dbchange',e=>{
    if(e.detail.reason==='restore') { raw=card=undefined; pending=conflict=false; }
  });
  window.openBingo=function(host,notify) {
    read();
    if (!pending && raw!==JSON.stringify(card)) save();
    host.innerHTML=`<style>
      .bingo-play{max-width:35rem;margin-inline:auto;container-type:inline-size}
      .bingo-play p{margin:.6rem 0;color:var(--muted)}
      .bingo-play .tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
      .bingo-play .tiles button{position:relative;display:grid;place-items:center;
        font:500 clamp(.75rem,3.65cqw,1rem)/1.25 var(--sans);padding:1.15rem 3px .65rem;
        color:var(--cream);background:#14342a;border:1px solid #557161;border-radius:5px;
        min-height:clamp(4.4rem,20cqw,6.6rem);min-width:0;overflow-wrap:anywhere;hyphens:auto;text-wrap:balance}
      .bingo-play button:focus-visible{z-index:1}
      .bingo-play .tiles [aria-pressed=true]{background:var(--cream);color:var(--night)}
      .bingo-play .tiles button::before{position:absolute;top:2px;font:700 .8rem/1.2 var(--sans)}
      .bingo-play .tiles [aria-pressed=true]::before{content:"✓"}
      .bingo-play .tiles button.line{background:#e4c38a;border:3px double #442f13;padding-inline:1px}
      .bingo-play .tiles button.line::before{content:"★"}
      .bingo-play .foot{display:flex;align-items:center;flex-wrap:wrap;gap:4px 14px}
      .bingo-play .foot button,.bingo-play .warn button{min-height:44px;text-decoration:underline;text-underline-offset:.25em}
      .bingo-play .foot strong{color:var(--brass);font:400 1.3rem var(--serif)}
      @media(prefers-reduced-motion:no-preference){
        .bingo-play .tiles button.line::before{animation:bingo-star .45s ease-out}
        @keyframes bingo-star{0%{transform:scale(.7)}50%{transform:scale(1.4)}}
      }
    </style><div class="bingo-play">
      <p>Tap what you spot. Four in a row wins the next pick. Open on your own phone for a separate card.</p>
      <div class="tiles" role="group" aria-label="Christmas bingo card"></div>
      <div class="foot"><button type="button">Deal a new card</button><strong role="status"></strong></div>
      <div class="warn" hidden><span role="alert"></span> <button type="button"></button></div>
    </div>`;
    const get=s=>host.querySelector(s);
    const grid=get('.tiles'), next=get('.foot button'), warning=get('.warn'), retry=get('.warn button');
    const cells=Array.from({length:16},(_,i)=>{
      const button=document.createElement('button');
      button.type='button';
      button.onclick=()=>{
        const prior=card.c.join();
        read();
        if(card.c.join()!==prior) {paint();notify('The card changed in another tab. Check the new squares.');return;}
        const before=card.won;
        card.m=card.m.includes(i)?card.m.filter(n=>n!==i):[...card.m,i];
        card.won=!!wins(card.m).length;
        save();paint();
        if(card.won&&!before) window.jazz?.reward();
      };
      button.onkeydown=e=>{
        if(e.altKey||e.metaKey||e.ctrlKey)return;
        const index={ArrowLeft:i%4?i-1:null,ArrowRight:i%4!==3?i+1:null,ArrowUp:i-4,ArrowDown:i+4}[e.key];
        const target=cells[index]||(index>=16?next:null);
        if(target) { e.preventDefault(); e.stopPropagation(); target.focus(); }
      };
      grid.append(button);
      return button;
    });
    function paint() {
      const labels=db.tropes, winning=wins(card.m);
      cells.forEach((b,i)=>{
        const text=labels[card.c[i]], line=winning.includes(i);
        if(b.textContent!==text)b.textContent=text;
        b.setAttribute('aria-pressed',String(card.m.includes(i)));
        b.setAttribute('aria-label',text+(line?', winning line':''));
        b.classList.toggle('line',line);
      });
      get('.foot strong').textContent=card.won?'Bingo. You pick next.':'';
      warning.hidden=!pending;
      get('.warn span').textContent=conflict?'Another tab changed this card. Your marks are for this visit only.':'This card is for this visit only.';
      retry.textContent=conflict?'Load saved card':'Retry saving';
    }
    next.onclick=()=>{read();card=deal();save();paint();notify('New card dealt.')};
    retry.onclick=()=>{
      if(conflict){card=raw=undefined;pending=conflict=false;read()}
      else save();
      paint();if(!pending)next.focus();
    };
    function sync(e){
      if(e.type==='storage' && e.key!==null && e.key!==key)return;
      if(e.type==='dbchange' && e.detail.reason!=='restore')return;
      read();paint();
    }
    const events=['storage','dbchange','pageshow','focus'];
    events.forEach(e=>window.addEventListener(e,sync));
    paint();
    return ()=>events.forEach(e=>window.removeEventListener(e,sync));
  };
})();
