(() => {
'use strict'
const $=id=>document.getElementById(id), sheet=$('sheet'), globe=createGlobe($('world'))
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const byShow=id=>db.shows.find(s=>s.id===id), byId=id=>db.shows.flatMap(s=>s.list).find(e=>e.id===id)
const total=list=>list.reduce((n,e)=>n+e.n,0), lit=list=>total(list.filter(e=>db.watched(e.id)))
const done=e=>db.watched(e.id)
let timer,lastId='',page='',cleanup,stopSpeech=()=>{},refreshSheet=()=>{}
function notify(text){
 clearTimeout(timer);const box=sheet.open?$('message'):$('toast')
 box.hidden=false;box.textContent=text;timer=setTimeout(()=>box.hidden=true,4700)
}
function sound(){
 $('sound').setAttribute('aria-pressed',jazz.enabled)
 if(!jazz.enabled)stopSpeech()
 if($('musicOn'))$('musicOn').checked=jazz.enabled
 const msg=[db.warning,jazz.warning].filter(Boolean).join(' ')
 $('notice').hidden=!msg;$('notice').innerHTML=esc(msg)+(db.warning?' <button id="retry">Retry</button>':'')
 if($('retry'))$('retry').onclick=()=>db.retry()
}
function update(reason){
 const e=db.pick, count=lit(db.all), n=total(db.all),url=e&&db.links(e)[0]
 const title=e?.title??(n?'Shake for a new pick':'Choose a show')
 $('episode').textContent=title
 $('episode').dataset.size=title.length>30?'long':title.length>18?'medium':''
 $('showName').textContent=e?.show.title??'Christmas Throwbacks'
 $('meta').textContent=e?['Season '+e.s,e.n===2?'Episodes '+e.e+' & '+(e.e+1):'Episode '+e.e,e.year].filter(Boolean).join('   ·   '):n?'Ready when you are.':'Turn on a show to start.'
 $('stream').textContent=url?.label??'Browse shows'
 $('stream').href=url?.url??'#collection'
 $('watch').hidden=$('more').hidden=!e
 $('watch').setAttribute('aria-pressed',!!e&&done(e))
 $('watch').textContent=e&&done(e)?'Watched · Undo':e?.n===2?'Watched both':'We watched it'
 $('previous').disabled=!db.previous;$('shake').disabled=!n
 $('count').textContent=count+' of '+n+' lights'
 $('bulbs').innerHTML=Array.from({length:Math.min(6,n)},(_,i)=>'<i class="'+(i<count?'lit':'')+'"></i>').join('')
 if(lastId!==e?.id||reason==='shake'){
   stopSpeech();lastId=e?.id;globe.set(e,['shake','back','select'].includes(reason))
 }
 sound()
 if(sheet.open&&['refresh','retry','mark','reset','remove','enable'].includes(reason)){
  const focus=document.activeElement?.dataset?.do,top=sheet.scrollTop
  if(page==='browse')browse()
  else if(page==='next'||page==='starters')go(page)
  else if(byShow(page))show(page)
  else if(page==='detail'){
   const id=sheet.querySelector('[data-do^="mark:"]')?.dataset.do.slice(5)
   if(byId(id))go('detail:'+id);else browse()
  }else if(page.startsWith('c-'))browse()
  else return
  const target=[...sheet.querySelectorAll('[data-do]')].find(x=>x.dataset.do===focus)
  target?.focus({preventScroll:true});sheet.scrollTop=top
 }
}
window.addEventListener('dbchange',ev=>update(ev.detail.reason))
window.addEventListener('soundchange',sound)
function shake(){if(db.shake())jazz.shake();else if(!db.all.length)$('browse').click();else {globe.set(db.pick,true);jazz.shake();notify('Only one pick in rotation. Add more in Browse shows.')}}
$('shake').onclick=shake;$('previous').onclick=()=>db.back()
function mark(e){
 if(!e)return
 const on=!done(e)
 if(db.mark(e.id,on)){
   if(on){globe.reward();jazz.reward()}
   notify(on?(e.n===2?'Two more lights on the tree.':'One more light on the tree.'):'Watched mark removed.')
 }
}
$('watch').onclick=()=>mark(db.pick)
const ball=$('globe')
let drag,ignoreClick=0
ball.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 drag={x:e.clientX,y:e.clientY,w:ball.offsetWidth,id:e.pointerId,max:0}
 ball.setPointerCapture?.(e.pointerId)
}
ball.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return
 const x=(e.clientX-drag.x)/drag.w,y=(e.clientY-drag.y)/drag.w
 drag.max=Math.max(drag.max,Math.hypot(x,y));globe.drag(x,y)
}
ball.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return
 const moved=drag.max>.045;drag=null;globe.drag(0,0)
 if(moved){ignoreClick=performance.now()+450;shake()}
}
ball.onpointercancel=ball.onlostpointercapture=()=>{if(drag)globe.drag(0,0);drag=null}
ball.onclick=e=>{if(!e.detail||performance.now()>ignoreClick)shake();ignoreClick=0}
$('stream').onclick=e=>{if(!db.pick){e.preventDefault();$('browse').click()}}
document.addEventListener('click',e=>{if(e.target.closest('a[target="_blank"][href^="https:"]')){stopSpeech();jazz.leave()}},true)
const btn=(a,label,cls='')=>'<button class="'+cls+'" data-do="'+esc(a)+'">'+esc(label)+'</button>'
const pill=(a,t)=>btn(a,t,'primary')
const actions=html=>'<div class="actions">'+html+'</div>'
function release(){cleanup?.();cleanup=null;stopSpeech();refreshSheet=()=>{}}
function hash(id=''){
 if(location.hash.slice(1)===id)return
 try{history[id?'pushState':'replaceState'](null,'',location.pathname+location.search+(id?'#'+id:''))}catch{}
}
function panel(id,title,html='',back='browse'){
 release();page=id
 sheet.innerHTML='<div class="rail">'+(back?btn(back,'‹  Collection'):'<span>Christmas Throwbacks</span>')+btn('close','Close ×')+'</div><div class="leaf"><h2 id="sheetTitle" tabindex="-1">'+esc(title)+'</h2><div id="message" role="status" hidden></div><div id="inside">'+html+'</div></div>'
 if(!sheet.open)sheet.showModal()
 sheet.scrollTop=0;$('sheetTitle').focus({preventScroll:true})
 hash(id==='browse'?'collection':id==='find'||byShow(id)?id:'')
 return $('inside')
}
sheet.onclose=()=>{if(!sheet.open){release();page='';hash()}}
sheet.onclick=ev=>{const el=ev.target.closest('[data-do]');if(el)go(el.dataset.do,el)}
function pace(){
 const now=new Date(),y=now.getFullYear(),xmas=now.getMonth()===11&&now.getDate()===25
 const target=new Date(y+Number(now>=new Date(y,11,26)),11,25)
 const ms=Math.max(0,target-now),n=total(db.all),left=n-lit(db.all),p=left/Math.max(1,Math.ceil(ms/86400000))
 const status=!n?'Turn a show on to begin.':!left?'Mission complete. Every light is on. Go to bed.':xmas?'It is Christmas. No deadlines today. Carry on.':p<=1?'One a night and you coast in.':p<=2.5?'Two a night keeps you on schedule.':p<=4?'Tight. Skip the dishes.':p<=7?'Aggressive. Cancel something.':'Heroic. Clear the calendar and the couch.'
 const clock=xmas?'Merry Christmas!':Math.floor(ms/86400000)+'d '+Math.floor(ms/3600000%24)+'h '+Math.floor(ms/60000%60)+'m '+Math.floor(ms/1000%60)+'s to Christmas'
 return lit(db.all)+' of '+n+' lights · '+clock+(left&&!xmas?' · '+p.toFixed(1)+' a night':'')+'<br>'+status
}
setInterval(()=>{if(!document.hidden&&$('pace'))$('pace').innerHTML=pace()},1000)
function browse(){
 panel('browse','The collection','<p class="stats" id="pace">'+pace()+'</p><div class="string" aria-hidden="true">'+Array.from({length:total(db.all)},(_,i)=>'<i class="'+(i<lit(db.all)?'lit':'')+'"></i>').join('')+'</div>'+actions(btn('find','Add a show')+btn('next','Up next')+btn('starters','Start here')+btn('bingo','Bingo')+btn('settings','Family settings'))+
 '<div class="shelf">'+db.shows.map(s=>'<button data-do="show:'+esc(s.id)+'"><img alt="" loading="lazy" src="'+asset('assets/'+(s.custom?'custom':s.id)+'.webp')+'"><strong>'+esc(s.title)+'</strong><small>'+(s.off?'Off the list':lit(s.list)+' of '+s.count+' lights')+'</small></button>').join('')+'</div>','')
}
function row(e,full=false){
 const d=window.details?.[e.id]
 return '<article><small>'+esc(full?e.show.title+'  ·  ':'')+esc(e.when)+'</small><h3>'+esc(e.title)+'</h3><p>'+esc(e.line)+'</p>'+
 (e.note?'<p>'+esc(e.note)+'</p>':'')+
 (full?'<p>'+(e.pair?'Pairs with '+esc(e.pair)+'.':'')+'</p>'+(d?'<p class="clue">Look for the '+esc(d.label.toLowerCase())+'. '+esc(d.why)+'</p>':''):'')+
 actions(db.links(e).slice(0,full?undefined:1).map((v,i)=>'<a class="'+(!i?'primary':'')+'" href="'+esc(v.url)+'" target="_blank" rel="noopener noreferrer">'+esc(v.label)+'</a>').join('')+
 btn('choose:'+e.id,e.show.off?'Enable & pick':'Pick this')+btn('mark:'+e.id,done(e)?'Watched · Undo':e.n===2?'Watched both':'We watched it')+
 (full?btn('read:'+e.id,'Read aloud')+btn('save:'+e.id,'Save picture')+btn('share:'+e.id,'Share'):btn('detail:'+e.id,'Details')) )+'</article>'
}
function show(id){
 const s=byShow(id);if(!s)return browse()
 panel(id,s.title,'<p class="stats">'+lit(s.list)+' of '+s.count+' lights'+(s.from?' · '+s.from+(s.to!==s.from?'–'+s.to:''):'')+'</p>'+s.list.map(e=>row(e)).join('')+'<h3 class="manage">About this show</h3>'+actions(btn('enable:'+id,s.off?'Add to rotation':'Remove from rotation')+(s.custom?btn('remove:'+id,'Delete show'):'')+btn('copy:'+id,'Copy show link'))+
 '<p>'+(s.off?'Outside the rotation. ':'')+(s.svc?'Listed on '+esc(s.svc)+' in December 2026. ':'')+'Availability can change.</p>'+
 (s.bonus.length?'<h3>Also worth a look</h3>'+s.bonus.map(b=>'<p>'+esc(b.filter(Boolean).join(' · '))+'</p>').join(''):''))
}
function download(blob,name){
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;sheet.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
function settings(){
 const host=panel('settings','Family settings','<p>Progress stays in this browser. Save a copy before moving to another device.</p>'+actions(btn('backup','Save backup')+btn('reset','Clear watched marks'))+'<label>Restore a saved copy <input type="file" accept=".json" id="restore"></label>'+actions(btn('sound','Music & sound')+btn('ambient','Ambient mode')+(document.fullscreenEnabled?btn('screen','Toggle full screen'):'')))
 $('restore').onchange=async ev=>{
  const f=ev.target.files[0],rev=db.revision;if(!f)return
  try{if(f.size>1048576)throw Error('Choose a file under 1 MB.')
   const t=await f.text(),c=db.inspectBackup(t)
   if(!host.isConnected)return
   confirmPanel('Replace local collection?',c.shows+' shows and '+c.watched+' watched lights. This replaces your progress, shows and preferences.',()=>{const error=db.restore(t,rev);if(error)return notify(error);location.reload()})
  }catch(err){notify(err.message)}
 }
}
function confirmPanel(title,text,fn){
 panel('confirm',title,'<p>'+esc(text)+'</p>'+actions(btn('browse','Cancel')+'<button id="yes" class="primary">Confirm</button>'))
 $('yes').onclick=fn
}
function speak(e,el){
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return notify('Speech is unavailable in this browser.')
 if(!jazz.enabled)return notify('Turn sound on to read aloud.')
 if(el.textContent==='Stop reading')return stopSpeech()
 stopSpeech()
 const u=new SpeechSynthesisUtterance([e.show.title,e.title,e.when,e.line,e.pair?'Pairs with '+e.pair:''].join('. '))
 jazz.duck(true);el.textContent='Stop reading'
 const finish=()=>{u.onend=u.onerror=null;jazz.duck(false);el.textContent='Read aloud';stopSpeech=()=>{}}
 stopSpeech=()=>{finish();speechSynthesis.cancel()}
 u.onend=finish;u.onerror=()=>{finish();notify('Speech is unavailable.')};speechSynthesis.speak(u)
}
async function go(action,el){
 const [a,id]=action.split(':'),e=byId(id),s=byShow(id),rev=db.revision
 try{switch(a){
 case 'close':return sheet.close()
 case 'browse':return browse()
 case 'find':cleanup=findShow(panel('find','Find a show'),{added:show,notify});return
 case 'show':return show(id)
 case 'next':case 'starters':{
 const list=a==='next'?db.shows.filter(v=>!v.off).map(v=>v.list.find(x=>!done(x))):db.starters.map(byId).filter(x=>x&&!x.show.off)
 return panel(a,a==='next'?'Up next':'Where to start',list.filter(Boolean).map(x=>row(x,true)).join('')||'<p>No unwatched picks left in your rotation.</p>')}
 case 'bingo':cleanup=openBingo(panel('bingo','Christmas bingo'),notify);return
 case 'settings':return settings()
 case 'choose':if(e.show.off)db.enable(e.show.id,true);db.select(id);return sheet.close()
 case 'mark':if(e)mark(e);return
 case 'enable':db.enable(id,s.off);return show(id)
 case 'detail':return panel('detail',e.show.title,row(e,true)+actions(btn('show:'+e.show.id,'All episodes')+btn('bingo','Bingo')+btn('settings','Family settings')))
 case 'read':return speak(e,el)
 case 'remove':return confirmPanel('Delete '+s.title+'?', 'This removes this show and its watched history.',()=>{const err=db.remove(id,rev);if(err)notify(err);else browse()})
 case 'reset':return confirmPanel('Clear watched marks?','This turns off all watched lights, including shows outside the rotation.',()=>{const err=db.reset(rev);if(err)notify(err);else browse()})
 case 'backup':return download(new Blob([db.backup()],{type:'application/json'}),'Christmas-Throwbacks.json')
 case 'save':case 'share':{
 const file=await makePicture(e)
 if(a==='share'&&navigator.canShare?.({files:[file]}))return await navigator.share({files:[file],title:e.title})
 download(file,file.name);if(a==='share')notify('Share the saved picture from your downloads.');return}
 case 'copy':{
 const url=location.protocol==='file:'?'https://the-christmas-episodes.vercel.app/#'+id:location.href
 if(s.custom)return notify('Added shows are local to this browser.')
 try{await navigator.clipboard.writeText(url);notify('Link copied.')}catch{notify(url)}return}
 case 'screen':if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();return
 case 'sound':
 panel('sound','Music & sound','<p>Christmas jazz begins with the first shake.</p><label><input id="musicOn" type="checkbox" '+(jazz.enabled?'checked':'')+'> Sound on</label><label>Music volume <input id="volume" type="range" min="0" max="1" step=".01" value="'+jazz.level+'"></label><label><input id="effects" type="checkbox" '+(jazz.fx?'checked':'')+'> Shake and watched sounds</label>'+actions(btn('ambient','Ambient mode')+(document.fullscreenEnabled?btn('screen','Toggle full screen'):'')))
 $('musicOn').onchange=ev=>jazz.mute(!ev.target.checked);$('volume').oninput=ev=>jazz.volume(+ev.target.value);$('effects').onchange=ev=>jazz.effects(ev.target.checked);return
 case 'ambient':if(sheet.open)sheet.close();ambient(true);return
 }}catch(err){if(err.name!=='AbortError')notify(err.message||'Please try again.')}
}
function ambient(on){
 document.body.classList.toggle('ambient',on);globe.ambient(on)
 document.querySelector('.heirloom').inert=on
 if(!on)$('ambient').focus({preventScroll:true})
}
let wakeUntil=0
for(const type of ['pointerdown','keydown','wheel','click','pointermove'])window.addEventListener(type,ev=>{
 if(type==='click'&&performance.now()<wakeUntil){ev.preventDefault();ev.stopImmediatePropagation();wakeUntil=0;return}
 if(type==='pointerdown')wakeUntil=0
 if(!document.body.classList.contains('ambient'))return
 ev.preventDefault();ev.stopImmediatePropagation();ambient(false)
 if(type==='pointerdown')wakeUntil=performance.now()+750
},{capture:true,passive:false})
document.addEventListener('keydown',ev=>{
 if(ev.defaultPrevented||!ev.key.startsWith('Arrow')||ev.target.matches('input,select,textarea')||ev.metaKey||ev.altKey)return
 const nodes=[...(sheet.open?sheet:document.querySelector('.heirloom')).querySelectorAll('button:enabled,a[href],input,summary')].filter(n=>n.getClientRects().length)
 const i=nodes.indexOf(document.activeElement),dir=['ArrowUp','ArrowLeft'].includes(ev.key)?-1:1
 if(nodes.length){
  ev.preventDefault()
  const vert=['ArrowUp','ArrowDown'].includes(ev.key),origin=nodes[i]?.getBoundingClientRect()
  let best=Infinity,target
  if(origin)for(const node of nodes){
   const r=node.getBoundingClientRect(),x=r.left+r.width/2-origin.left-origin.width/2,y=r.top+r.height/2-origin.top-origin.height/2
   const along=dir*(vert?y:x),off=Math.abs(vert?x:y),score=along+off*2
   if(along>5&&score<best){best=score;target=node}
  }
  ;(target||nodes[(i+dir+nodes.length)%nodes.length]).focus()
 }
})
for(const id of ['browse','find','sound','ambient'])$(id).onclick=()=>go(id)
$('showName').onclick=()=>db.pick?show(db.pick.show.id):browse()
$('more').onclick=()=>db.pick&&go('detail:'+db.pick.id)
function route(){const id=location.hash.slice(1);if(id==='collection')browse();else if(id==='find')go('find');else if(byShow(id))show(id);else if(sheet.open)sheet.close()}
window.addEventListener('hashchange',route)
update('boot');route()
})()
