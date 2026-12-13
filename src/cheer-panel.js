window.createCheerPanel=function({$,panel,filters,draw}){
 const {levels,moods}=cheer
 const ticks=Array.from({length:41},(_,i)=>{
  const angle=-64+i*3.2
  return '<path transform="rotate('+angle+' 180 175)" d="M180 42v'+(i%10===0?17:i%5===0?12:7)+'"/>'
 }).join('')
 const gauge=`<div class="dial">
  <svg aria-hidden="true" viewBox="0 0 360 199">
   <defs>
    <radialGradient id="vellum" cy=".78" r=".82"><stop stop-color="#fff6d3"/><stop offset=".77" stop-color="#efd298"/><stop offset="1" stop-color="#af7e48"/></radialGradient>
    <linearGradient id="brass"><stop stop-color="#997043"/><stop offset=".3" stop-color="#fff2b6"/><stop offset=".62" stop-color="#bf8b45"/><stop offset="1" stop-color="#edd799"/></linearGradient>
   </defs>
   <rect x="2" y="2" width="356" height="195" rx="19" fill="url(#brass)"/>
   <rect x="6" y="6" width="348" height="187" rx="15" fill="url(#vellum)" stroke="#4e3622" stroke-width="2"/>
   <g stroke="#654728" fill="none" stroke-width="1.4">${ticks}
    <path d="M59 116A135 135 0 0 1 301 116" stroke-width="3" stroke="#285749"/>
    <path d="M251 60A135 135 0 0 1 301 116" stroke-width="3" stroke="#9f3328"/>
   </g>
   <g fill="#715032" stroke="#fde4a3" stroke-width="1.2">
    <circle cx="22" cy="22" r="4"/><circle cx="338" cy="22" r="4"/>
    <circle cx="22" cy="177" r="4"/><circle cx="338" cy="177" r="4"/>
   </g>
   <g fill="#492b18" font-size="14" font-weight="bold" text-anchor="middle" font-family="Georgia,serif">
    <text x="62" y="151">Die Hard</text><text x="288" y="151">Miracle on</text><text x="288" y="167">34th Street</text>
   </g>
   <text x="180" y="96" fill="#865634" text-anchor="middle" font-size="18">✦</text>
   <g class="pointer"><path d="M180 38l4 139h-8z" fill="#a12724" stroke="#75201c" stroke-width=".6"/></g>
   <circle cx="180" cy="175" r="13" stroke="#332218" stroke-width="2" fill="url(#brass)"/>
   <circle cx="180" cy="175" r="8" fill="#493326"/>
  </svg>
  ${levels.slice(1).map(([name],i)=>{
   const angle=(i-2)*Math.PI*32/180
   return '<button type="button" data-level="'+(i+1)+'" aria-label="'+(i+1)+' · '+name+'" title="'+name+'" style="left:'+((180+149*Math.sin(angle))/3.6)+'%;top:'+((175-149*Math.cos(angle))/1.99)+'%"><b>'+(i+1)+'</b></button>'
  }).join('')}
 </div>`
 function open(){
  const draft=cheer.state
  const host=panel('cheer','Cheer-O-Meter',`
    <div class="meterFace">${gauge}
     <div class="readout" aria-live="polite"><strong id="station"></strong><div id="motto"></div></div>
    </div>
    <div class="tunerActions"><button id="anyCheer">Surprise me</button><button class="primary" id="spinCheer"></button></div>
    <div class="moodHeading">Tap a mood to shake</div>
    <button type="button" id="clearMood" hidden></button>
    <div class="moods">${Object.entries(moods).map(([id,[name,,path]])=>
     '<button data-mood="'+id+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg><span>'+name+'</span></button>').join('')}</div>
    <p id="tuningHint" role="status"></p>
    <button type="button" id="tuningFilters">Leave meter &amp; edit filters</button>`,'')
  const face=host.querySelector('.dial')
  function render(){
   const n=db.pool(db.filters,draft).length
   face.style.setProperty('--angle',((draft.level||3)-3)*32+'deg')
   face.classList.toggle('free',!draft.level)
   for(const b of host.querySelectorAll('[data-level]'))b.setAttribute('aria-pressed',+b.dataset.level===draft.level)
   for(const b of host.querySelectorAll('[data-mood]'))b.setAttribute('aria-pressed',b.dataset.mood===draft.mood)
   $('clearMood').hidden=!draft.mood
   if(draft.mood)$('clearMood').textContent='Clear '+moods[draft.mood][0]+' ×'
   $('station').textContent=levels[draft.level][0]
   $('motto').textContent=draft.level?levels[draft.level][1]:'Tap a number from 1 to 5, or try them all.'
   $('spinCheer').textContent=n?'Shake · '+n+' pick'+(n===1?'':'s'):'No picks'
   $('spinCheer').disabled=!n
   $('tuningHint').textContent=!n?'No matches. Try another mood, a different number or Surprise me.':
    (draft.mood?moods[draft.mood][0]+' · ':'')+(draft.level?'Also draws from neighboring levels. ':'')+
    'Your filters still apply. Kids’ picks are suggestions for watching together.'
  }
  function apply(){
   if(!db.pool(db.filters,draft).length){render();return}
   cheer.choose(draft.level,draft.mood)
   $('sheet').close()
   draw()
   $('stream').focus({preventScroll:true})
  }
  function setLevel(n){draft.level=n;render()}
  for(const b of host.querySelectorAll('[data-level]'))b.onclick=()=>setLevel(+b.dataset.level===draft.level?0:+b.dataset.level)
  // The painted scale also responds to taps and drags between the five detents.
  function point(ev){
   const r=face.getBoundingClientRect()
   const a=Math.atan2(ev.clientX-r.left-r.width/2,r.top+r.height*175/199-ev.clientY)
   setLevel(Math.max(1,Math.min(5,3+Math.round(a*180/Math.PI/32))))
  }
  face.onpointerdown=ev=>{
   if(ev.target.closest('button')||ev.button!==0)return
   face.setPointerCapture(ev.pointerId);point(ev)
  }
  face.onpointermove=ev=>{if(face.hasPointerCapture(ev.pointerId))point(ev)}
  for(const b of host.querySelectorAll('[data-mood]'))b.onclick=()=>{
   draft.mood=b.dataset.mood
   apply()
  }
  $('clearMood').onclick=()=>{draft.mood='';render()}
  $('anyCheer').onclick=()=>{draft.level=0;draft.mood='';apply()}
  $('spinCheer').onclick=apply
  $('tuningFilters').onclick=filters.open
  render()
 }
 $('tune').onclick=open
 return {open}
}
