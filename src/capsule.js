// A capsule is an explicit snapshot of lights. The original watched records have
// no timestamps, so they cannot establish viewing dates, repeats or actual time.
(() => {
 'use strict'
 const prefix='xmas-episodes-postcard-v1:'
 const styles={
  music:'Carols at full volume',
  feels:'A soft spot for happy endings',
  laugh:'Laughing all the way',
  nostalgia:'Rewind to Christmas past'
 }
 function summarize(year,lights,bits,episodes,court,ratings){
  const shows=new Map(),moods=new Map(),seen=new Set()
  let count=0,minutes=0,missing=0,spirit=0,ruling='',verdict='',surprise=-1
  for(const {bit,id,runtime} of lights){
   if(!bits.has(bit))continue
   const ep=episodes.get(id)
   if(!ep)continue
   count++
   if(Number.isFinite(runtime)&&runtime>0)minutes+=runtime
   else missing++
   let item=shows.get(ep.show.id)
   if(!item){
    item={title:ep.show.title,count:0,plate:ep.plate||ep.show.id}
    shows.set(ep.show.id,item)
   }
   item.count++
   const info=ratings[id],base=info?.level??3
   const level=court.level(ep)??base
   spirit+=level
   for(const mood of info?.moods||[])if(Object.hasOwn(styles,mood))moods.set(mood,(moods.get(mood)||0)+1)
   if(seen.has(id))continue
   seen.add(id)
   const vote=court.verdict(ep)
   if(vote&&Math.abs(level-base)>surprise){
    surprise=Math.abs(level-base);ruling=ep.title;verdict=vote
   }
  }
  const top=[...shows.values()].sort((a,b)=>b.count-a.count)
  const tied=top.filter(s=>s.count===top[0].count).map(s=>s.title)
  const show=tied.length>2?tied[0]+' + '+(tied.length-1)+' more':tied.join(' & ')
  const mood=[...moods].sort((a,b)=>b[1]-a[1])[0]?.[0]
  const personality=!count?'':spirit/count<=2?'Festivus faithful':
    spirit/count>=4.5?'All in on Christmas':styles[mood]||'A little bit of everything'
  return {year,count,minutes,missing,show,plate:top[0]?.plate||'',ruling,verdict,personality}
 }
 function valid(card,year){
  return card?.year===year&&['minutes','count','missing'].every(k=>Number.isSafeInteger(card[k])&&card[k]>=0)
   &&card.count>0&&card.missing<=card.count&&['show','ruling','verdict','personality'].every(k=>typeof card[k]==='string'&&card[k].length<=500)
   &&typeof card.plate==='string'&&/^[a-z0-9-]{1,100}$/.test(card.plate)
 }
 function archive(){
  const rows=[]
  try{
   const store=window.localStorage
   for(let i=0;i<store.length;i++){
    const key=store.key(i)
    if(!key?.startsWith(prefix))continue
    const year=Number(key.slice(prefix.length))
    if(!Number.isInteger(year)||year<2000||year>9999)continue
    try{
     const raw=store.getItem(key),card=JSON.parse(raw)
     if(valid(card,year))rows.push({card,raw})
    }catch{} // An unreadable card must not hide other years.
   }
  }catch{}
  return rows.sort((a,b)=>b.card.year-a.card.year)
 }
 function store(card,expected,remove=false){
  try{
   const storage=window.localStorage,k=prefix+card.year
   if(!valid(card,card.year)||storage.getItem(k)!==expected)return 'Card changed or unreadable. Reopen the capsule before trying again.'
   const raw=remove?null:JSON.stringify(card)
   if(remove)storage.removeItem(k)
   else storage.setItem(k,raw)
   if(storage.getItem(k)!==raw)throw Error()
   return ''
  }catch{return 'This browser couldn’t save the change. You can still download a picture.'}
 }
 function open({panel,download,notify,btn}){
  const host=panel('capsule','Family Christmas Time Capsule',
   '<div class="capsuleTabs" aria-label="Christmas postcards"></div>'+
   '<div id="cardPreview" aria-live="polite"></div><div id="cardButtons" class="actions"></div>'+
   '<p class="stats" id="cardInfo"></p>','progress')
  const get=selector=>host.querySelector(selector)
  let ticket=0
  async function show(saved){
   const seq=++ticket,now=new Date()
   const year=now.getFullYear()-Number(now.getMonth()===0&&now.getDate()<=6)
   const cards=archive()
   const episodes=new Map(db.shows.flatMap(s=>s.list.map(e=>[e.id,e])))
   const card=saved?.card||summarize(year,season.lights,db.lightBits(),episodes,christmasCourt,cheerData)
   const existing=cards.find(row=>row.card.year===year)
   const holder=get('#cardPreview'),bar=get('#cardButtons'),info=get('#cardInfo'),tabs=get('.capsuleTabs')
   function button(parent,label,click,primary=false){
    const b=document.createElement('button')
    b.type='button';b.textContent=label;b.onclick=click
    if(primary)b.className='primary'
    parent.append(b)
    return b
   }
   tabs.replaceChildren()
   if(cards.length){
    button(tabs,'Current lights',()=>show()).setAttribute('aria-pressed',String(!saved))
    for(const row of cards)button(tabs,'Christmas '+row.card.year,()=>show(row)).setAttribute('aria-pressed',String(row.card.year===saved?.card.year))
   }
   if(seq>1)(tabs.querySelector('[aria-pressed=true]')||host.closest('dialog').querySelector('h2')).focus({preventScroll:true})
   holder.textContent='Printing your postcard…'
   bar.replaceChildren()
   info.textContent=saved?'Saved on this browser. This postcard stays the same when your lights change.':
    'Based on your current lights, including shared lights. Time is the approximate runtime of those episodes. Keep one postcard per year on this browser or download a copy.'
   if(!card.count){
    holder.textContent='Light your first bulb to start this year’s postcard.'
    info.textContent=cards.length?'Choose a saved Christmas above to open it again.':'After watching a built-in episode, tap We watched it.'
    bar.innerHTML=btn('close','Back to the globe','primary')
    return
   }
   const label=['Christmas '+card.year,card.count+' episodes',card.minutes+' estimated minutes',card.show,card.ruling,card.verdict,card.personality].filter(Boolean).join(' · ')
   holder.textContent=label
   function change(remove){
    const expected=remove?saved.raw:existing?.raw??null
    const error=store(card,expected,remove)
    if(error)return notify(error)
    show(remove?undefined:{card,raw:JSON.stringify(card)})
    notify(remove?'Postcard removed. Your lights are unchanged.':'Christmas '+year+' saved on this browser.')
   }
   const same=existing?.raw===JSON.stringify(card)
   if(!saved&&!existing)button(bar,'Keep for next Christmas',()=>change(false),true)
   else if(!saved&&same)button(bar,'View saved card',()=>show(existing))
   else{
    const title=saved?'Remove saved card':'Update saved card'
    button(bar,title,ev=>{
     const b=ev.currentTarget
     b.textContent=saved?'Confirm removal':'Replace Christmas '+year+'?'
     b.onclick=()=>change(!!saved)
     const cancel=button(bar,'Cancel',()=>show(saved))
     cancel.focus()
    })
   }
   try{
    const canvas=await makePostcard(card)
    if(seq!==ticket||!host.isConnected)return
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label',label)
    holder.replaceChildren(canvas)
    const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    if(!image)throw Error()
    if(seq!==ticket||!host.isConnected)return
    const name='Christmas-'+card.year+'.png'
    const save=button(bar,'Save picture',()=>download(image,name),!!saved||!!existing)
    bar.prepend(save)
    if(navigator.share&&navigator.canShare&&window.File){
     const files=[new File([image],name,{type:image.type})]
     if(navigator.canShare({files}))button(bar,'Share picture',async()=>{
      try{await navigator.share({files})}catch(e){if(e.name!=='AbortError')notify('Use Save picture to share a copy.')}
     })
    }
   }catch{if(seq===ticket&&host.isConnected)notify('Picture unavailable. You can still keep your season summary.')}
  }
  show()
 }
 function entry(now=new Date()){
  if(now.getMonth()===11){
   const prior=archive().find(row=>row.card.year<now.getFullYear())
   if(prior)return 'Time Capsule · Revisit '+prior.card.year
  }
  return 'Family Time Capsule'
 }
 window.capsule=Object.freeze({open,summarize,archive,store,entry})
})()
