// All shared data is in the URL. No family preferences, custom entries,
// titles, query parameters or prior navigation are copied into it.
window.createLights = function({$,panel,btn,esc,notify,byId,jump,finishImport}){
 const {lights,encode,unpack}=window.season
 const compact=matchMedia('(pointer: coarse), (max-width: 849px)')
 const ratio=bits=>bits.size+' / '+lights.length
 const description=bits=>'Season progress · '+bits.size+' of '+lights.length+' lights watched'
 const title=({id,part})=>{
  const e=byId(id)
  return e.show.title+' · '+e.title+(e.n===2?' · Part '+part:'')
 }
 let signature=''
 function draw(){
  const bits=db.lightBits(),count=ratio(bits)
  if($('count').textContent!==count){
   $('count').textContent=count
   $('progressDot').textContent=count?' ·':''
  }
  const key=[...bits].join(',')+'/'+compact.matches
  if(key===signature)return
  signature=key
  $('lights').toggleAttribute('data-empty',!bits.size)
  $('emptyLights').hidden=!!bits.size
  if(!bits.size)$('emptyLights').textContent='Season progress · '+count
  $('lights').setAttribute('aria-label',description(bits))
  fill($('bulbs'),$('bulbName'),bits)
  if($('collectionBulbs'))fill($('collectionBulbs'),$('collectionHint'),bits)
 }
 function fill(strip,hint,bits=db.lightBits()){
  // On phones the entire string is a second hit area for the progress
  // button. The Lit list provides full-size targets for individual jumps.
  const home=strip.id==='bulbs'
  const trigger=home?$('lights'):$('sheet').querySelector('[data-do="progress"]')
  if(!home){
   trigger.id='collectionProgress'
   trigger.textContent='Season progress · '+ratio(bits)
   trigger.setAttribute('aria-label',description(bits))
  }
  hint.hidden=true
  if(compact.matches!==(strip instanceof HTMLLabelElement)){
   const next=document.createElement(compact.matches?'label':'div')
   next.id=strip.id
   next.className=strip.className
   if(next instanceof HTMLLabelElement){
    next.htmlFor=trigger.id
    next.setAttribute('aria-hidden','true')
   }else{
    next.setAttribute('role','group')
    next.setAttribute('aria-label','Season lights')
   }
   strip.replaceWith(next)
   strip=next
  }
  strip.style.setProperty('--bulbs',lights.length)
  strip.style.setProperty('--half',Math.ceil(lights.length/2))
  strip.style.setProperty('--third',Math.ceil(lights.length/3))
  let cursor=0
  strip.replaceChildren(...lights.map(row=>{
   const lit=bits.has(row.bit)
   const el=document.createElement(lit&&!compact.matches?'button':'i')
   if(lit)el.className='lit'
   if(el instanceof HTMLButtonElement){
    el.type='button'
    el.tabIndex=cursor++===0?0:-1
    el.setAttribute('aria-label','Open '+title(row))
    el.onclick=()=>{hint.hidden=true;jump(row)}
    el.onpointerenter=el.onfocus=()=>{
     hint.textContent=title(row)
     hint.hidden=false
    }
    el.onpointerleave=el.onblur=()=>hint.hidden=true
   }else el.setAttribute('aria-hidden','true')
   return el
  }))
  strip.onkeydown=event=>{
   if(event.ctrlKey||event.altKey||event.metaKey||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return
   const nodes=[...strip.querySelectorAll('button')]
   const index=nodes.indexOf(event.target)
   if(index<0)return
   event.preventDefault()
   const next=event.key==='Home'?0:event.key==='End'?nodes.length-1:
    (index+(event.key==='ArrowRight'?1:-1)+nodes.length)%nodes.length
   nodes[index].tabIndex=-1
   nodes[next].tabIndex=0
   nodes[next].focus()
  }
 }
 async function share(){
  const url=new URL(/^https?:$/.test(location.protocol)?location.href:'https://the-christmas-episodes.vercel.app/')
  url.search='';url.hash=''
  url.searchParams.set('lights',encode(db.lightBits()))
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){
   try{await navigator.share({title:'Our Christmas lights',url:url.href});return}
   catch(err){if(err.name==='AbortError')return}
  }
  try{await navigator.clipboard.writeText(url.href);notify('Season link copied.')}
  catch{
   const field=$('shareLink')
   if(field){field.hidden=false;field.value=url.href;field.focus();field.select()}
  }
 }
 function progress(tab){
  const bits=db.lightBits()
  const lit=tab===undefined?bits.size>0:tab
  const list=lights.filter(row=>bits.has(row.bit)===lit)
  const host=panel('progress','Season progress',
   '<div class="actions">'+btn('sync','Share / Sync lights','primary')+
   btn('capsule',capsule.entry())+
   (bits.size?btn('seasonReset','Reset season lights'):'')+'</div>'+
   '<input type="text" readonly hidden id="shareLink" aria-label="Copy this season link">'+
   '<p class="stats">A snapshot of the '+lights.length+' built-in lights. Anyone with your link can see which episodes you watched.</p>'+
   '<div class="switches"><button aria-pressed="'+lit+'" data-do="lit">Lit · '+bits.size+'</button>'+
   '<button aria-pressed="'+!lit+'" data-do="unlit">Unlit · '+(lights.length-bits.size)+'</button></div>'+
   '<div class="seasonRows">'+(list.map(row=>{
    const ep=byId(row.id)
    return '<button data-do="light:'+row.bit+'"><i class="'+(lit?'lit':'')+'"></i><span><small>'+
     esc(ep.show.title)+(ep.show.off?' · Outside rotation':'')+'</small>'+esc(ep.title)+
     (ep.n===2?' · Part '+row.part:'')+'</span><small>'+row.runtime+'m</small></button>'
   }).join('')||(lit?'<p>No lights yet. Mark an episode watched to light the first one.</p>':'<p>All '+lights.length+' lights are shining!</p>'))+'</div>','')
  host.dataset.list=lit?'lit':'unlit'
  const selected=host.querySelector('.switches [aria-pressed=true]')
  if(tab!==undefined&&selected instanceof HTMLButtonElement)selected.focus({preventScroll:true})
 }
 function reset(){
  const rev=db.revision
  panel('seasonReset','Reset season lights?',
   '<p>This clears all '+db.lightBits().size+' lit bulbs, including those outside your rotation. Added shows, their progress and your settings stay intact.</p>'+
   '<div class="actions">'+btn('progress','Cancel')+btn('capsule','Keep a postcard first')+'<button id="confirmReset" class="primary">Confirm reset</button></div>','progress')
  $('confirmReset').onclick=()=>{
   const err=db.applyLights(new Set(),'clear',rev)
   if(err){if(rev!==db.revision)reset();return notify(err)}
   if(!db.pool().includes(db.pick))db.shake()
   progress(false);notify('Season lights reset.')
  }
 }
 function importLink(){
  const url=new URL(location.href),params=url.searchParams.getAll('lights')
  if(!params.length)return false
  const snapshot=params.length===1?unpack(params[0]):null
  const clear=()=>{
   url.searchParams.delete('lights')
   try{history.replaceState(history.state,'',url.href)}catch{}
  }
  if(!snapshot){clear();notify('Invalid lights link. Your progress is unchanged.');return false}
  const {bits,count:scope}=snapshot
  const local=db.lightBits(),merged=new Set([...bits,...local])
  const preserved=[...local].filter(bit=>bit>=scope).length
  const keep=scope<lights.length?'Both choices keep your progress on newer titles. ':''
  const rev=db.revision
  const count=n=>n+(n===1?' light':' lights')
  panel('import','Shared season lights',
   '<p>This link contains '+bits.size+' of '+scope+' lights. You have '+local.size+' on this device.</p>'+
   '<p>Merge keeps both sets. Replace overwrites the '+scope+' lights covered by this link. '+keep+'Your own shows and settings stay on this device.</p>'+
   '<div class="actions"><button id="mergeLights" class="primary">Merge · '+count(merged.size)+'</button>'+
   '<button id="replaceLights">Replace · '+count(bits.size+preserved)+'</button>'+btn('close','Cancel')+'</div>','')
  const apply=mode=>{
   const err=db.applyLights(bits,mode,rev,scope)
   if(err){if(rev!==db.revision)importLink();return notify(err)}
   if(!db.pool().includes(db.pick))db.shake()
   $('sheet').close()
  }
  $('mergeLights').onclick=()=>apply('merge')
  $('replaceLights').onclick=()=>apply('replace')
  finishImport(clear)
  return true
 }
 compact.addEventListener('change',draw)
 $('lights').onclick=()=>{
  if(!$('lights').offsetWidth)$('emptyLights').focus({preventScroll:true})
  progress()
 }
 return {draw,fill,progress,importLink,actions:{
  progress:()=>progress(),lit:()=>progress(true),unlit:()=>progress(false),
  light:id=>jump(lights[Number(id)]),sync:share,seasonReset:reset
 }}
}
