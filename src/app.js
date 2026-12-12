(() => {
'use strict'
const $=id=>document.getElementById(id), sheet=$('sheet'), globe=createGlobe($('world'))
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const byShow=id=>db.shows.find(s=>s.id===id), byId=id=>db.shows.flatMap(s=>s.list).find(e=>e.id===id)
const total=list=>list.reduce((n,e)=>n+e.n,0), lit=list=>total(list.filter(e=>db.watched(e.id)))
const done=e=>db.watched(e.id)
// An outbound link tells us only what was requested. Keep its return card
// local to this tab. Never write a watched mark from focus or navigation.
const sessionKey='xmas-episodes-viewing-v1'
function restoreViewing(){
 try{
  const {pending,partTwo,recent}=JSON.parse(sessionStorage.getItem(sessionKey))||{}
  return {pending,partTwo,recent}
 }catch{return {}}
}
const viewing=restoreViewing()
function remember(){
 try{sessionStorage.setItem(sessionKey,JSON.stringify(viewing))}catch{} // memory still works
}
const snapshot=e=>({id:e.id,title:e.title,show:e.show.title})
function resolve(saved){
 const e=saved&&byId(saved.id)
 return e&&e.title===saved.title&&e.show.title===saved.show?e:null
}
function reconcileViewing(reason){
 if(['reset','restore'].includes(reason)){
  viewing.pending=viewing.partTwo=viewing.recent=null
 }
 const p=viewing.pending,e=resolve(p),last=resolve(viewing.recent)
 if(!e||!Number.isInteger(p.part)||p.part<1||p.part>e.n||p.watched!==done(e)||p.off!==e.show.off||
   ['shake','select','back'].includes(reason))viewing.pending=null
 // Accept only the reviewed multipart stories still present on the shelf.
 const parts={}
 for(const show of db.shows)for(const ep of show.list){
  if(ep.n!==2)continue
  const saved=viewing.partTwo?.[ep.id]
  if(saved&&saved.off===show.off&&!done(ep)&&resolve(saved)===ep)parts[ep.id]=saved
 }
 viewing.partTwo=parts
 if(!last||!done(last))viewing.recent=null
 remember()
}
const current=()=>resolve(viewing.pending)||db.pick
const partOf=e=>viewing.pending?.id===e.id?viewing.pending.part:viewing.partTwo[e.id]?2:1
function getLink(e,part=partOf(e)){
 const links=db.links(e,part)
 // Reopen the chosen alternative only while it is still a catalog link.
 const url=viewing.pending?.id===e.id&&viewing.pending.part===part?viewing.pending.url:null
 return (url&&links.find(v=>v.url===url))||links[0]
}
const canSkip=()=>viewing.pending&&(viewing.pending.sheet||viewing.pending.id!==db.pick?.id)
function rememberLaunch(e,part,fromSheet,url){
 viewing.pending={...snapshot(e),part,url,watched:done(e),off:e.show.off,sheet:fromSheet||!!canSkip()}
 remember()
}
function skip(){
 const id=viewing.pending.id,same=id===db.pick?.id
 viewing.pending=null
 if(!(same?db.shake():db.dismiss(id)))update('skip')
 $('stream').focus()
}
function undo(){
 const e=current()
 if(e&&partOf(e)===2){
  delete viewing.partTwo[e.id]
  if(viewing.pending){
   const provider=getLink(e,2).provider
   const first=db.links(e,1).find(link=>link.provider===provider&&link.kind==='episode')
   viewing.pending.part=1
   viewing.pending.url=first?.url
  }
  update('part')
 }else{
  const last=resolve(viewing.recent)
  if(last&&done(last))mark(last,false)
 }
 $('stream').focus()
}
let timer,lastId='',page='',cleanup,stopSpeech=()=>{}
function notify(text,quiet=false){
 clearTimeout(timer);$('toast').hidden=true
 const box=sheet.open?$('message'):$('toast')
 box.classList.toggle('quiet',quiet)
 box.hidden=false;box.textContent=text;timer=setTimeout(()=>box.hidden=true,4700)
}
// A modal makes the rest of the page inert. Keep the same warning and
// working retry control in the active header, including a scrolled sheet.
const notice=$('notice'),mast=document.querySelector('.mast')
function moveNotice(header){
 if(notice.firstChild)notice.firstChild.open=false
 header.prepend(notice)
}
moveNotice(mast)
document.addEventListener('pointerdown',ev=>{
 if(notice.firstChild&&!notice.contains(ev.target))notice.firstChild.open=false
})
function sound(){
 const speaker=$('sound')
 const label=jazz.enabled&&jazz.available&&jazz.level&&!jazz.playing?'Play music and open sound settings':'Music and sound settings'
 speaker.title=label
 speaker.setAttribute('aria-label',label)
 speaker.dataset.muted=String(!jazz.enabled)
 if(!jazz.enabled)stopSpeech()
 if($('musicOn')){
  $('musicOn').checked=jazz.enabled
  $('volume').value=jazz.level
  $('volume').parentElement.hidden=jazz.deviceVolume
  $('deviceLevel').hidden=!jazz.deviceVolume
  $('musicPlay').disabled=!jazz.available||jazz.starting
  $('musicPlay').textContent=jazz.playing?(jazz.excerpt?'Retry full set':'Restart music'):'Play music'
  const status=!jazz.available?'Audio unavailable in this browser.':
    !jazz.enabled?'Sound is off.':!jazz.level?'Music volume is at zero.':
    jazz.starting?'Starting music…':jazz.playing?'Playing “'+jazz.title+'”'+(jazz.excerpt?' (short clip)':''):'Music paused.'
  if($('musicState').textContent!==status)$('musicState').textContent=status
 }
 const msg=[db.warning,jazz.warning].filter(Boolean).join(' ')
 if(notice.dataset.message===msg)return
 notice.dataset.message=msg
 notice.hidden=!msg
 notice.innerHTML=msg?'<details><summary>'+(db.warning?'Not saved':'Sound issue')+'</summary><div>'+esc(msg)+'</div></details>'+
   (db.warning?'<button id="retry">Retry</button>':''):''
 if($('retry'))$('retry').onclick=()=>db.retry()
}
function update(reason){
 reconcileViewing(reason)
 const e=current(), count=lit(db.all), n=total(db.all),url=e&&getLink(e)
 const title=e?.title??(n?'Shake for a new pick':'Choose a show')
 $('episode').textContent=title
 $('episode').dataset.size=title.length>30?'long':title.length>18?'medium':''
 $('showName').textContent=e?.show.title??'Christmas Throwbacks'
 $('stage').toggleAttribute('data-compact',!!e?.show.custom&&(title.length>30||e.show.title.length>22))
 const part=e&&partOf(e),second=part===2
 $('meta').textContent=e?[e.display,e.n===2?'Part '+part:'',e.show.off?'Outside rotation':''].filter(Boolean).join(' · '):n?'Ready when you are.':'Turn on a show to start.'
 const stream=$('stream')
 stream.textContent=url?.label??'Browse shows'
 stream.href=url?.url??'#collection'
 stream.dataset.episode=e?.id||''
 stream.dataset.part=part||''
 stream.dataset.kind=url?.verified&&url.kind==='episode'&&url.access==='subscription'?'episode':'options'
 if(url)stream.setAttribute('aria-label',url.label+' · '+title+' (opens in a new tab)')
 else stream.removeAttribute('aria-label')
 $('watch').hidden=$('more').hidden=!e
 $('watch').setAttribute('aria-pressed',!!e&&done(e))
 $('watch').textContent=e&&done(e)?'Watched · Undo':e?.n===2?second?'Watched both':'Watched part 1':'We watched it'
 $('previous').textContent=canSkip()?'Skip':'Previous pick'
 $('previous').disabled=!canSkip()&&!db.previous;$('shake').disabled=!n
 const last=resolve(viewing.recent)
 $('undo').hidden=!second&&(!last||last.id===e?.id)
 $('undo').textContent=second?(viewing.partTwo[e.id]?'Undo part 1':'Back to part 1'):'Undo watched'
 $('undo').title=$('undo').textContent+' · '+(second?title:last?.title||'')
 $('undo').setAttribute('aria-label',$('undo').title)
 $('count').textContent=count+' of '+n+' lights'
 $('bulbs').innerHTML=Array.from({length:Math.min(6,n)},(_,i)=>'<i class="'+(i<count?'lit':'')+'"></i>').join('')
 if(lastId!==e?.id||reason==='shake'){
   stopSpeech();lastId=e?.id;globe.set(e,['shake','back','select'].includes(reason))
 }
 sound()
 if(sheet.open&&['refresh','retry','mark','reset','remove','enable','preferences'].includes(reason)){
  const focus=document.activeElement?.dataset?.do,top=sheet.scrollTop
  if(page==='settings')return serviceControls()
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
function shake(){
 if(!db.all.length)return $('browse').click()
 if(viewing.pending&&viewing.pending.id!==db.pick?.id){skip();jazz.shake();return}
 viewing.pending=null
 if(db.shake())jazz.shake()
 else{update('only');globe.set(db.pick,true);jazz.shake();notify('Only one pick in rotation. Add more in Browse shows.')}
}
$('shake').onclick=shake
$('previous').onclick=()=>canSkip()?skip():db.back()
$('undo').onclick=undo
function mark(e,on){
 if(!e)return
 db.refresh()
 // A different tab can replace an added show (including its old slug).
 if(!resolve(snapshot(e))||!db.mark(e.id,on))return
 if(on){
  viewing.recent=snapshot(e)
  // If another pick is already waiting behind a return card, keep it.
  if(e.id!==db.pick?.id||!db.shake())update('watched')
  globe.reward();jazz.reward()
 }
 notify(!on?'Watched mark removed.':e.show.off?'Marked watched outside the rotation.':e.n===2?'Two more lights on the tree.':'One more light on the tree.',!e.show.off)
}
// Cancel the release if a cross-tab refresh changed the target mid-press.
let pressed,lastMarkPress
// Guard only the watched action. Opening the next link stays immediate.
// Some touch browsers report a second tap as another single click.
function repeatedMark(ev){
 if(!ev.detail)return false
 const last=lastMarkPress
 lastMarkPress={time:ev.timeStamp,x:ev.clientX,y:ev.clientY}
 return ev.detail>1||!!last&&ev.timeStamp-last.time<425&&Math.hypot(ev.clientX-last.x,ev.clientY-last.y)<40
}
const watchAction=()=>[current()?.id,$('watch').textContent,$('stream').dataset.part].join('/')
$('watch').onpointerdown=()=>{pressed=watchAction()}
$('watch').onclick=event=>{
 const e=current()
 if(!e||repeatedMark(event)||(event.detail&&pressed&&pressed!==watchAction()))return
 if(!done(e)&&e.n===2&&partOf(e)===1){
  viewing.partTwo[e.id]={...snapshot(e),off:e.show.off}
  const provider=getLink(e).provider
  const next=db.links(e,2).find(v=>v.provider===provider&&v.kind==='episode')
  rememberLaunch(e,2,false,next?.url)
  update('part')
 }else mark(e,!done(e))
 // A subsequent keyboard activation targets the link, not the next mark.
 $('stream').focus()
}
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
$('stream').onclick=e=>{if(!current()){e.preventDefault();$('browse').click()}}
function launch(event){
 const a=event.target.closest('a[target="_blank"][href^="https:"]')
 if(!a||event.defaultPrevented)return
 lastMarkPress=null
 stopSpeech();jazz.leave()
 const e=byId(a.dataset.episode),part=Number(a.dataset.part)
 if(!e||!Number.isInteger(part)||part<1||part>e.n)return
 const fromSheet=sheet.contains(a)
 rememberLaunch(e,part,fromSheet,a.href)
 // Leave the anchor and its default navigation intact. A return from
 // Browse or Find lands on the same episode even after a tab reload.
 if(fromSheet){
  sheet.close();hash();update('return')
  $('stream').focus()
 }
}
document.addEventListener('click',event=>{
 if(!event.target.closest('#watch,[data-do^="mark:"]'))lastMarkPress=null
 launch(event)
})
document.addEventListener('auxclick',ev=>{if(ev.button===1)launch(ev)})
const btn=(a,label,cls='')=>'<button class="'+cls+'" data-do="'+esc(a)+'">'+esc(label)+'</button>'
const actions=html=>'<div class="actions">'+html+'</div>'
function release(){cleanup?.();cleanup=null;stopSpeech()}
function hash(id='',state=null){
 if(location.hash.slice(1)===id)return
 try{history[id?'pushState':'replaceState'](state,'',location.pathname+location.search+(id?'#'+id:''))}catch{}
}
function panel(id,title,html='',back='browse',story=null){
 // Browser Back should return from a deep row to the same control and scroll
 // position. Keep the row key in history state, out of public share links.
 if(story&&page===story.show.id&&location.hash==='#'+page){
  try{history.replaceState({row:story.id,top:sheet.scrollTop},'')}catch{}
 }
 release();page=id
 sheet.innerHTML='<div class="rail">'+(back?btn(back,'‹  Collection'):'<span>Christmas Throwbacks</span>')+btn('close','Close ×')+'</div><div class="leaf"><h2 id="sheetTitle" tabindex="-1">'+esc(title)+'</h2><div id="message" role="status" hidden></div><div id="inside">'+html+'</div></div>'
 moveNotice(sheet.querySelector('.rail'))
 if(!sheet.open)sheet.showModal()
 sheet.scrollTop=0;$('sheetTitle').focus({preventScroll:true})
 if(story)hash('details',{story:story.id})
 else hash(id==='browse'?'collection':id==='find'||byShow(id)?id:'')
 return $('inside')
}
sheet.onclose=()=>{if(!sheet.open){moveNotice(mast);release();page='';hash()}}
sheet.onclick=ev=>{
 const el=ev.target.closest('[data-do]')
 if(!el||el.dataset.do.startsWith('mark:')&&repeatedMark(ev))return
 go(el.dataset.do,el)
}
function pace(){
 const now=new Date(),y=now.getFullYear(),xmas=now.getMonth()===11&&now.getDate()===25
 const target=new Date(y+Number(now>=new Date(y,11,26)),11,25)
 const ms=Math.max(0,target-now),n=total(db.all),left=n-lit(db.all),p=left/Math.max(1,Math.ceil(ms/86400000))
 const status=!n?'Turn a show on to begin.':!left?'Mission complete. Every light is on. Go to bed.':xmas?'It is Christmas. No deadlines today. Carry on.':p<=1?'One a night and you coast in.':p<=2.5?'Two a night keeps you on schedule.':p<=4?'Tight. Skip the dishes.':p<=7?'Aggressive. Cancel something.':'Heroic. Clear the calendar and the couch.'
 const clock=xmas?'Merry Christmas!':Math.floor(ms/86400000)+'d '+Math.floor(ms/3600000%24)+'h '+Math.floor(ms/60000%60)+'m '+Math.floor(ms/1000%60)+'s to Christmas'
 return lit(db.all)+' of '+n+' lights · '+clock+(left&&!xmas?' · '+p.toFixed(1)+' a night':'')+'<br>'+status
}
setInterval(()=>{if(!document.hidden&&$('pace'))$('pace').innerHTML=pace()},1000)
function favoriteButton(s){
 const active=db.favorites.includes(s.id)
 return '<button data-do="favorite:'+esc(s.id)+'" aria-pressed="'+active+'">'+(active?'Remove favorite':'Favorite show')+'</button>'
}
function browse(){
 const favorites=db.favorites.map(byShow).filter(Boolean)
 panel('browse','The collection','<p class="stats" id="pace">'+pace()+'</p><div class="string" aria-hidden="true">'+Array.from({length:total(db.all)},(_,i)=>'<i class="'+(i<lit(db.all)?'lit':'')+'"></i>').join('')+'</div>'+actions(btn('find','Find or add')+btn('next','Up next')+btn('starters','Start here')+btn('bingo','Bingo')+btn('settings','Family settings'))+
 (favorites.length?'<nav class="actions favorites" aria-label="Favorite shows"><small>Favorites</small>'+favorites.map(s=>btn('show:'+s.id,s.title)).join('')+'</nav>':'')+
 '<div class="shelf">'+db.shows.map(s=>'<button data-do="show:'+esc(s.id)+'"><img alt="" loading="lazy" src="'+asset('assets/'+(s.custom?'custom':s.id)+'.webp')+'"><strong>'+esc(s.title)+'</strong><small>'+(s.off?'Off the list':lit(s.list)+' of '+s.count+' lights')+'</small></button>').join('')+'</div>','')
}
function providerLink(e,part,v,primary){
 const label=v.label
 return '<a class="'+(primary?'primary':'')+'" data-episode="'+esc(e.id)+'" data-part="'+part+'" href="'+esc(v.url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(label+' · '+e.title)+' (opens in a new tab)">'+esc(label)+'</a>'
}
function row(e,full=false){
 const d=window.details?.[e.id],note=e.displayNote??e.note,part=partOf(e)
 const links=db.links(e,part).slice(0,full?undefined:1).map((v,i)=>providerLink(e,part,v,!i))
 if(full&&e.n===2)links.splice(1,0,providerLink(e,3-part,getLink(e,3-part),false))
 return '<article><small>'+esc(full?e.show.title+'  ·  ':'')+esc(e.display)+'</small><h3>'+esc(e.title)+'</h3>'+
 (full&&e.line?'<p>'+esc(e.line)+'</p>':'')+
 (note?'<p>'+esc(note)+'</p>':'')+
 (full?'<p>'+(e.pair?'Pairs with '+esc(e.pair)+'.':'')+'</p>'+(d?'<p class="clue">Look for the '+esc(d.label.toLowerCase())+'. '+esc(d.why)+'</p>':''):'')+
 actions(links.join('')+
 btn('choose:'+e.id,e.show.off?'Enable & pick':'Pick this')+btn('mark:'+e.id,done(e)?'Watched · Undo':e.n===2?'Watched both':'We watched it')+
 (full?btn('read:'+e.id,'Read aloud')+btn('save:'+e.id,'Save picture')+btn('share:'+e.id,'Share'):btn('detail:'+e.id,'Details')) )+'</article>'
}
const availability='<p class="stats">U.S. links. Access depends on your plan and location. Apple TV lists viewing or purchase options.</p>'
function show(id){
 const s=byShow(id);if(!s)return browse()
 panel(id,s.title,'<div class="actions"><small>'+lit(s.list)+' of '+s.count+' lights'+(s.from?' · '+s.from+(s.to!==s.from?'–'+s.to:''):'')+'</small>'+favoriteButton(s)+'</div>'+s.list.map(e=>row(e)).join('')+'<h3 class="manage">About this show</h3>'+actions(btn('enable:'+id,s.off?'Add to rotation':'Remove from rotation')+(s.custom?btn('remove:'+id,'Delete show'):'')+btn('copy:'+id,'Copy show link'))+
 availability+
 (s.bonus.length?'<h3>Also worth a look</h3>'+s.bonus.map(b=>'<p>'+esc(b.filter(Boolean).join(' · '))+'</p>').join(''):''))
}
function download(blob,name){
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;sheet.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
function serviceControls(){
 const host=$('services'),selected=db.services,all=destinations.services
 const active=document.activeElement,focus=active?.dataset?.service||active?.dataset?.first
 const order=selected.concat(all.map(x=>x.id).filter(id=>!selected.includes(id)))
 host.innerHTML=order.map((id,i)=>{
  const checked=selected.includes(id),name=esc(all.find(s=>s.id===id).name)
  return '<div><label><input type="checkbox" data-service="'+esc(id)+'" '+(checked?'checked':'')+'>'+
   (checked?(i+1)+'. ':'')+name+'</label>'+
   (checked&&i>0?'<button data-first="'+esc(id)+'" aria-label="Move '+name+' up">Move up</button>':'')+'</div>'
 }).join('')
 if(focus){
  const inputs=[...host.querySelectorAll('input,button')]
  const next=inputs.find(x=>x.dataset.first===focus&&active.dataset.first)||inputs.find(x=>x.dataset.service===focus)
  next?.focus({preventScroll:true})
 }
}
function settings(){
 const host=panel('settings','Family settings','<h3>Our services</h3><p>Optional. Choose in order of preference. These services and your favorite shows get priority on future shakes.</p>'+
 '<div id="services" role="group" aria-label="Our services"></div>'+availability+
 '<h3>Our collection</h3><p>Save a copy of your shows and progress. Favorites, service choices and pick history stay on this browser.</p>'+
 actions(btn('backup','Save backup')+btn('reset','Clear watched marks'))+'<label>Restore a saved copy <input type="file" accept=".json" id="restore"></label>'+actions(btn('sound','Music & sound')+btn('ambient','Ambient mode')+(document.fullscreenEnabled?btn('screen','Toggle full screen'):'')))
 serviceControls()
 $('services').onchange=ev=>{
  const {checked,dataset:{service:id}}=ev.target
  db.refresh()
  const ids=db.services.filter(x=>x!==id)
  if(checked)ids.push(id)
  db.setServices(ids)
 }
 $('services').onclick=ev=>{
  const id=ev.target.dataset.first
  if(!id)return
  db.refresh()
  const ids=db.services,i=ids.indexOf(id)
  if(i>0){ids.splice(i,1);ids.splice(i-1,0,id);db.setServices(ids)}
 }
 $('restore').onchange=async ev=>{
  const f=ev.target.files[0],rev=db.revision;if(!f)return
  try{if(f.size>1048576)throw Error('Choose a file under 1 MB.')
   const t=await f.text(),c=db.inspectBackup(t)
   if(!host.isConnected)return
   confirmPanel('Replace local collection?',c.shows+' shows and '+c.watched+' watched lights. This replaces your progress, shows and sound settings. Service choices stay local.',()=>{const error=db.restore(t,rev);if(error)return notify(error);location.reload()})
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
 case 'find':cleanup=findShow(panel('find','Find a show or episode'),{added:show,notify,getLink});return
 case 'show':return show(id)
 case 'next':case 'starters':{
 const list=a==='next'?db.shows.filter(v=>!v.off).map(v=>v.list.find(x=>!done(x))):db.starters.map(byId).filter(x=>x&&!x.show.off)
 return panel(a,a==='next'?'Up next':'Where to start',list.filter(Boolean).map(x=>row(x,true)).join('')||'<p>No unwatched picks left in your rotation.</p>')}
 case 'bingo':cleanup=openBingo(panel('bingo','Christmas bingo'),notify);return
 case 'settings':return settings()
 case 'choose':viewing.pending=null;if(e.show.off)db.enable(e.show.id,true);if(!db.select(id))update('select');return sheet.close()
 case 'mark':if(e)mark(e,!done(e));return
 case 'favorite':if(s)db.favorite(s.id,!db.favorites.includes(id));return
 case 'enable':db.enable(id,s.off);return show(id)
 case 'detail':return panel('detail',e.show.title,row(e,true)+availability+actions(favoriteButton(e.show)+btn('show:'+e.show.id,'All episodes')+btn('bingo','Bingo')+btn('settings','Family settings')),'browse',e)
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
 panel('sound','Music & sound','<p id="musicState" role="status"></p>'+
   '<p><small>Performed by the U.S. Air Force Band’s Airmen of Note</small></p>'+
   '<button id="musicPlay" class="primary">Play music</button>'+
   '<label><input id="musicOn" type="checkbox"> Sound on</label>'+
   '<label>Music volume <input id="volume" type="range" min="0" max="1" step=".01"></label>'+
   '<p id="deviceLevel" hidden>Use your device’s volume buttons.</p>'+
   '<label><input id="effects" type="checkbox" '+(jazz.fx?'checked':'')+'> Shake and watched sounds</label>'+
   (jazz.song&&!jazz.song.startsWith('data:')?'<p><a id="musicFile" target="_blank" rel="noopener">Open the full set in a new tab</a></p>':'')+
   actions(btn('ambient','Ambient mode')+(document.fullscreenEnabled?btn('screen','Toggle full screen'):'')))
 if($('musicFile')){
  $('musicFile').href=jazz.song
  $('musicFile').onclick=()=>jazz.leave()
 }
 $('musicPlay').onclick=()=>jazz.play(jazz.playing)
 $('musicOn').onchange=ev=>jazz.mute(!ev.target.checked)
 $('volume').oninput=ev=>jazz.volume(+ev.target.value)
 $('volume').onchange=()=>{if(jazz.enabled&&jazz.level&&!jazz.playing&&!jazz.starting)jazz.play()}
 $('effects').onchange=ev=>jazz.effects(ev.target.checked)
 if(jazz.enabled&&jazz.level&&!jazz.starting)jazz.play()
 sound()
 return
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
 if(!ev.defaultPrevented&&ev.key==='Enter'&&ev.target.matches('input[data-service]')){
  ev.preventDefault();if(!ev.repeat)ev.target.click()
  return
 }
 if(ev.repeat&&ev.key==='Enter'&&ev.target.matches('button,a')){ev.preventDefault();return}
 if(ev.defaultPrevented||!ev.key.startsWith('Arrow')||ev.target.matches('input:not([type=checkbox]),select,textarea')||ev.metaKey||ev.altKey)return
 if(!sheet.open&&document.activeElement===document.body){
  ev.preventDefault();$('stream').focus();return
 }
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
$('showName').onclick=()=>current()?show(current().show.id):browse()
$('more').onclick=()=>current()&&go('detail:'+current().id)
function route(){
 const id=location.hash.slice(1),state=history.state
 if(id==='collection')browse()
 else if(id==='find')go('find')
 else if(id==='details'&&byId(state?.story))go('detail:'+state.story)
 else if(byShow(id)){
  show(id)
  if(byId(state?.row)?.show.id===id){
   const row=[...sheet.querySelectorAll('[data-do]')].find(el=>el.dataset.do==='detail:'+state.row)
   sheet.scrollTop=state.top
   row?.focus({preventScroll:true})
  }
 }else if(sheet.open)sheet.close()
}
window.addEventListener('hashchange',route)
update('boot');route()
})()
