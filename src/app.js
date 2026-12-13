(() => {
'use strict'
const $=id=>document.getElementById(id), sheet=/** @type {HTMLDialogElement} */ ($('sheet')), globe=createGlobe($('world'))
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const byShow=id=>db.shows.find(s=>s.id===id), byId=id=>db.shows.flatMap(s=>s.list).find(e=>e.id===id)
const total=list=>list.reduce((n,e)=>n+e.n,0)
const lit=list=>list.reduce((n,e)=>n+Number(db.partWatched(e.id,1))+Number(e.n===2&&db.partWatched(e.id,2)),0)
const done=e=>db.watched(e.id)
// An outbound link tells us only what was requested. Keep its return card
// local to this tab. Never write a watched mark from focus or navigation.
const sessionKey='xmas-episodes-viewing-v1'
function restoreViewing(){
 try{
  const {pending,partTwo,visits}=JSON.parse(sessionStorage.getItem(sessionKey))||{}
  return {pending,partTwo,visits}
 }catch{return {}}
}
const viewing=restoreViewing()
function remember(){
 // Only actual outbound visits take priority over a fresh draw on reload.
 const pending=viewing.pending?.transient?null:viewing.pending
 try{sessionStorage.setItem(sessionKey,JSON.stringify({...viewing,pending}))}catch{} // memory still works
}
const snapshot=e=>({id:e.id,title:e.title,show:e.show.title})
function resolve(saved){
 const e=saved&&byId(saved.id)
 return e&&e.title===saved.title&&e.show.title===saved.show?e:null
}
// First-part confirmations were tab-local before the 49-light edition.
// Import only a previously confirmed part of the same reviewed story.
for(const ep of db.all)if(ep.n===2&&!done(ep)&&resolve(viewing.partTwo?.[ep.id])===ep)db.mark(ep.id,true,1)
delete viewing.partTwo
const partFlags=e=>Number(db.partWatched(e.id,1))+2*Number(db.partWatched(e.id,2))
function reconcileViewing(reason){
 if(['reset','restore','lights'].includes(reason)){
  viewing.pending=null
  viewing.visits={}
 }
 // Preserve explicit visits to a particular half when Previous returns to
 // that story. Volatile URLs are re-resolved, never replayed from history.
 const visits={}
 for(const row of window.season.lights)if(row.part===2){
  const visit=viewing.visits?.[row.id],ep=byId(row.id)
  if(visit&&[1,2].includes(visit.part)&&visit.flags===partFlags(ep)&&!ep.show.off)visits[row.id]=visit
 }
 viewing.visits=visits
 const p=viewing.pending,e=resolve(p)
 if(!e||!Number.isInteger(p.part)||p.part<1||p.part>e.n||p.watched!==done(e)||p.off!==e.show.off||
   (p.flags!=null&&p.flags!==partFlags(e))||
   ['shake','select','back','filters'].includes(reason))viewing.pending=null
 const visit=visits[db.pick?.id]
 if(reason==='back'&&visit&&visit.part!==db.nextPart(db.pick))rememberLaunch(db.pick,visit.part,false)
 remember()
}
const current=()=>resolve(viewing.pending)||db.pick
const partOf=e=>viewing.pending?.id===e.id?viewing.pending.part:db.nextPart(e)
function getLink(e,part=partOf(e)){
 const links=db.links(e,part)
 // Reopen the chosen alternative only while it is still a catalog link.
 const url=viewing.pending?.id===e.id&&viewing.pending.part===part?viewing.pending.url:null
 return (url&&links.find(v=>v.url===url))||links[0]
}
const canSkip=()=>viewing.pending&&(viewing.pending.sheet||viewing.pending.id!==db.pick?.id)
function rememberLaunch(e,part,fromSheet,url,outbound=false){
 viewing.pending={...snapshot(e),part,url,transient:!outbound,watched:done(e),flags:partFlags(e),off:e.show.off,sheet:fromSheet||!!canSkip()}
 remember()
}
function skip(){
 const id=viewing.pending.id,same=id===db.pick?.id
 viewing.pending=null
 if(!(same?db.shake():db.dismiss(id)))update('skip')
 $('stream').focus()
}
function otherPart(e){
 if(e?.n!==2||done(e))return 0
 const other=3-partOf(e)
 return db.partWatched(e.id,other)||other===1?other:0
}
function switchPart(){
 const e=current()
 const part=otherPart(e)
 if(part){
  const provider=getLink(e).provider
  const alternate=db.links(e,part).find(link=>link.provider===provider&&link.kind==='episode')
  const fromSheet=canSkip()
  if(db.partWatched(e.id,part))db.mark(e.id,false,part)
  rememberLaunch(e,part,fromSheet,alternate?.url)
  update('part')
 }
 $('stream').focus()
}
let timer,lastId='',page='',cleanup,stopSpeech=()=>{},afterImport
function notify(text,quiet=false,finale=false){
 clearTimeout(timer);$('toast').hidden=true
 const box=sheet.open?$('message'):$('toast')
 box.classList.toggle('finale',finale)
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
 const state=jazz.state
 const label=({muted:jazz.explicitMute||!jazz.level?'Music muted · Open sound settings':'Music off · Play music and open sound settings',
  playing:'Music playing · Open sound settings',starting:'Starting music · Open sound settings',
  paused:'Music paused · Play music and open sound settings',unavailable:'Music unavailable · Open sound settings'})[state]
 speaker.title=label
 speaker.setAttribute('aria-label',label)
 speaker.setAttribute('aria-pressed',String(state==='playing'))
 speaker.dataset.muted=String(state!=='playing'&&state!=='starting')
 speaker.dataset.state=state
 if(!jazz.enabled)stopSpeech()
 if($('musicOn')){
  $('musicOn').checked=jazz.enabled
  $('effects').checked=jazz.fx
  $('volume').value=String(jazz.level)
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
// The card gets one line. Episode details keeps the full hook for each part.
const cardHooks={
 'modern-family-1-10':'Who burned the Dunphys’ couch?',
 'modern-family-3-10':'Christmas starts poolside. Dinner’s tonight.',
 'modern-family-5-10':'Gloves on, Manny. Jay wants a real tree.',
 'modern-family-7-9':'Gloria’s snowy getaway hits a heat wave.',
 'modern-family-10-10':'Phil borrows the tree one time too many.',
 'modern-family-11-9':'Why does Cam need everyone to be happy?',
 'raymond-1-12':'Did Mickey Mantle really sign that ball?',
 'raymond-2-12':'Ray and Debra want a little privacy.',
 'raymond-3-12':'Did Ray’s parents like the toaster?',
 'raymond-4-11':'Who gets to be in Ray’s family portrait?',
 'raymond-5-11':'Debra’s gift comes with a golf trip for Ray.',
 'raymond-6-12':'Who gets final say on the family newsletter?',
 'raymond-7-11':'Ray promised a thoughtful gift. Now what?',
 'raymond-8-10':'Can CDs make up for Dad’s ruined vinyl?',
 'the-nanny-1-8':'Fran’s bonus is spent before it arrives.',
 'the-nanny-3-12':'A Swiss convent or a kibbutz for Maggie?',
 'the-nanny-3-14':'Fran and a talking dog head north.',
 'coach-3-12':'Hayden’s ex has a cure for the Christmas blues.',
 'coach-5-12':'Did Dauber just propose by mistake?',
 'coach-6-12':'Luther finds a whole party of Van Dams.',
 'coach-9-8':'The playoffs or his son’s first Christmas?',
 'seinfeld-3-12':'Bargain cashmere. One tiny catch.',
 'seinfeld-4-12':'Elaine checks her photo a little too late.',
 'seinfeld-6-10':'Kramer takes a stand in a Santa suit.',
 'seinfeld-7-10':'How much can one stick of gum cost Jerry?',
 'seinfeld-8-10':'Can George outdo a shipwreck survivor?',
 'seinfeld-9-10':'Get the pole. Frank has grievances.',
 'the-office-2-10':'Yankee Swap puts Pam’s teapot up for grabs.',
 'the-office-3-10':'One bad card sends Michael to Benihana.',
 'the-office-3-10/2':'Pam and Karen fight back with karaoke.',
 'the-office-5-11':'Phyllis throws a party that catches fire.',
 'the-office-6-13':'Phyllis is Santa. Michael takes it personally.',
 'the-office-7-11':'Jim picks a snowball fight with Dwight.',
 'the-office-7-11/2':'Dwight turns the lot into a battlefield.',
 'the-office-8-10':'Andy grants wishes. Erin has mixed feelings.',
 'the-office-9-9':'Dwight takes charge of Christmas in Scranton.',
 'the-west-wing-1-10':'A coat connects Toby to a stranger.',
 'the-west-wing-2-10':'A Christmas song stirs memories for Josh.',
 'the-west-wing-3-9':'Leo remembers a campaign born on a napkin.',
 'the-west-wing-4-11':'Toby’s father turns up in a snowstorm.',
 'the-west-wing-5-9':'Three daughters come home. So does politics.',
 'the-west-wing-6-9':'Bartlet has a summit. Josh has an asteroid.',
 'psych-2-10':'Dinner at the Gusters’. Dad’s the suspect.',
 'psych-3-9':'A little girl needs Santa out of jail.',
 'psych-5-14':'What if Shawn had never come back?',
 'monk-4-9':'A regifted bottle becomes Monk’s next case.',
 'monk-5-9':'Forty years later, Monk rides with Dad.',
 'monk-6-10':'A rooftop Santa brings traffic to a halt.',
 'monk-7-9':'Stottlemeyer pins his hopes on a fountain.',
 'christmas-classics-charlie-brown':'Can the cast stop dancing and rehearse?',
 'christmas-classics-rudolph':'A bright nose meets a would-be dentist.',
 'christmas-classics-grinch':'Whoville’s decorations are in danger.',
 'christmas-classics-frosty':'The magician wants Frosty’s hat back.',
 'christmas-classics-santa-claus':'Kris has toys to deliver. The mayor says no.',
 'christmas-classics-year-without-santa':'Santa calls in sick. Enter the Miser brothers.',
 'christmas-classics-claymation':'Two dinosaurs host a Christmas concert.',
 'christmas-classics-garfield':'Garfield finds a kindred spirit in Grandma.',
 'christmas-classics-mickey':'Scrooge McDuck meets Dickens.',
 'christmas-classics-emmet-otter':'Two secret entries in one talent show.',
 'christmas-classics-snowman':'At midnight, the snowman has plans.',
 'christmas-classics-drummer-boy':'One boy, one drum, a road to Bethlehem.',
 'christmas-classics-twas-the-night':'One rude letter. A whole town on thin ice.',
 'christmas-classics-magoo':'Magoo takes the stage as Scrooge.',
 'christmas-classics-charlie-brown-again':'Sally’s big moment in the play is coming.',
 'christmas-classics-muppets-letters':'Gonzo forgot to mail three letters.',
 'christmas-classics-prep-landing':'After 227 years, Wayne gets a rookie.',
 'christmas-classics-naughty-nice':'Wayne calls in the Coal Bucket Brigade.',
 'doctor-who-2005':'Earth is on the Sycorax wish list.',
 'doctor-who-2006':'A bride lands in the TARDIS. She’s late.',
 'doctor-who-2007':'The Titanic crashes into the TARDIS.',
 'doctor-who-2008':'Victorian London has two Doctors. Or does it?',
 'doctor-who-2009':'The Master returns. Wilf steps up.',
 'doctor-who-2010':'One Christmas Eve to change a miser’s heart.',
 'doctor-who-2011':'The caretaker brings a mysterious present.',
 'doctor-who-2012':'The snow in Victorian London fights back.',
 'doctor-who-2013':'A strange signal interrupts Clara’s dinner.',
 'doctor-who-2014':'The Doctor calls for backup. Santa answers.',
 'doctor-who-2015':'River Song sweeps the Doctor into a caper.',
 'doctor-who-2016':'A masked hero joins the Doctor in NYC.',
 'doctor-who-2017':'Two Doctors meet in the snow.',
 'doctor-who-2023':'Ruby’s Christmas mystery leads to goblins.',
 'doctor-who-2024':'Joy checks in. Dinosaurs are on the itinerary.',
 'glee-2-10':'Sue rigs Secret Santa. Brittany still believes.',
 'glee-3-9':'Two Christmas gigs. One New Directions.',
 'glee-4-10':'Separate holiday stories start to overlap.',
 'glee-5-8':'A living Nativity and a gig as mall elves.',
 'christmas-classics-snowdog':'A snow puppy with socks for ears.',
 'bobs-burgers-4-8':'The Belchers flee a giant candy cane.',
 'bobs-burgers-9-10':'Save the sledding hill. Knit three scarves.',
 'christmas-classics-pluto-tree':'Only Pluto sees who’s hiding in the tree.',
 'christmas-classics-shaun-flight':'Shaun comes home one lamb short.',
 'christmas-classics-guardians-holiday':'Did anyone ask Kevin Bacon?',
}
function update(reason){
 reconcileViewing(reason)
 const e=current(), n=total(db.all),url=e&&getLink(e)
 const title=e?.title??(n?'No matching picks':'Choose a show')
 $('episode').textContent=title
 $('episode').dataset.size=title.length>30?'long':title.length>18?'medium':''
 $('showLabel').textContent=$('showName').textContent=e?.show.title??'The collection'
 $('stage').toggleAttribute('data-compact',!!e?.show.custom&&(title.length>30||e.show.title.length>22))
 const part=e&&partOf(e)
 if(e?.n===2&&e===db.pick){
  viewing.visits[e.id]={part,flags:partFlags(e)}
  remember()
 }
 const item=e?.parts[part-1]||e
 $('hook').title=item?.hook||''
 $('hook').textContent=item?.hook?cardHooks[e.id+(part===2?'/2':'')]||item.hook:''
 $('hook').hidden=!item?.hook
 $('vibes').innerHTML=(item?.vibes||[]).map(v=>'<span>'+esc(v)+'</span>').join('')
 $('vibes').hidden=!item?.vibes?.length
 const display=e?.n===2?'Season '+item.s+' · Episode '+item.e+' · '+e.year:e?.display
 $('meta').textContent=e?[display,item.runtime?item.runtime+'m':'',e.n===2?'Part '+part:'',e.show.off?'Outside rotation':''].filter(Boolean).join(' · '):n?'Try another filter or include watched episodes.':'Turn on a show to start.'
 const stream=$('stream')
 // Keep purchase, rental, directory and stale-link labels honest.
 let label=url?.label
 if(url?.verified&&url.kind==='episode'){
  if(url.access==='subscription')label=label.replace(/^Part [12] · /,'Open on ')
  if(url.access==='ad-supported')label=label.replace(/^(.+?)(?: player)? · (?:With ads|Ads)$/,'Open on $1 · Ads')
 }
 stream.textContent=label??'Browse shows'
 stream.href=url?.url??'#collection'
 stream.dataset.episode=e?.id||''
 stream.dataset.part=part||''
 stream.dataset.kind=url?.verified&&url.kind==='episode'&&url.access==='subscription'?'episode':'options'
 if(url)stream.setAttribute('aria-label',label+' · '+title+' (opens in a new tab)')
 else stream.removeAttribute('aria-label')
 stream.hidden=false
 const watch=$('watch'),watched=!!e&&db.partWatched(e.id,part)
 watch.setAttribute('aria-pressed',String(watched))
 watch.textContent=!e?'':watched?'Watched ✓ — Undo':e.n===2?'Watched part '+part:'We watched it'
 watch.setAttribute('aria-label',watched?'Watched · Undo'+(e.n===2?' part '+part:''):watch.textContent)
 watch.hidden=$('more').hidden=!e
 const previous=$('previous'),skippable=canSkip()
 previous.hidden=previous.disabled=!skippable&&!db.previous
 previous.textContent=previous.hidden?'':skippable?'Skip':'Previous pick'
 const continuation=otherPart(e)
 $('partAction').hidden=!continuation
 if(continuation)$('partAction').textContent=db.partWatched(e.id,continuation)?'Undo part '+continuation:'Back to part 1'
 $('rule').hidden=!e||!!e.show.custom
 if(!$('rule').hidden){
  $('rule').textContent='Christmas Court'
  $('rule').title='Christmas Court · '+title+(christmasCourt.verdict(e)?' · Review verdict':'')
  $('rule').setAttribute('aria-label',$('rule').title)
 }
 $('tune').classList.toggle('active',cheer.active())
 const nextOnly=cheer.active()&&e&&!cheer.matches(e)
 $('tune').querySelector('span').textContent=(nextOnly?'Next shake · ':'')+cheer.label()
 $('tune').setAttribute('aria-label','Cheer-O-Meter · '+(cheer.active()?$('tune').querySelector('span').textContent:'Surprise me'))
 lights.draw()
 filters.draw()
 if(reason==='shake'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const card=$('decision')
  card.getAnimations?.().forEach(animation=>animation.cancel())
  card.animate?.([{transform:'translateY(3px) rotate(-.6deg)',opacity:.82},
    {transform:'translateY(-1px) rotate(.22deg)',offset:.55},{transform:'none',opacity:1}],
    {duration:300,easing:'ease-out'})
 }
 if(lastId!==e?.id||reason==='shake'){
   stopSpeech();lastId=e?.id;globe.set(e,['shake','back','select'].includes(reason))
 }
 sound()
 if(sheet.open&&['refresh','retry','mark','reset','remove','enable','preferences'].includes(reason)){
  const focus=document.activeElement?.dataset?.do,top=sheet.scrollTop
  if(page==='settings')return serviceControls()
  if(page==='import')return lights.importLink()
  if(page==='progress')return lights.progress($('inside').dataset.list==='lit')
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
 if(!db.pool().length)return cheer.active()?tuner.open():filters.open()
 if(viewing.pending&&viewing.pending.id!==db.pick?.id){
  if(db.pool().includes(db.pick)){skip();jazz.shake();return}
  // A streamed return card may differ from a now ineligible saved pick.
  db.select(viewing.pending.id)
 }
 viewing.pending=null
 if(db.shake())jazz.shake()
 else{update('only');globe.set(db.pick,true);jazz.shake();notify('One pick left. Change filters for more choices.')}
}
$('shake').onclick=shake
$('previous').onclick=()=>{
 if(canSkip())return skip()
 const restoreFocus=document.activeElement===$('previous')
 if(db.back()&&restoreFocus&&$('previous').hidden){
  const next=$('shake').hidden?$('resetFilters'):$('shake')
  next.focus({preventScroll:true})
 }
}
$('partAction').onclick=switchPart
function mark(e,on,part){
 if(!e)return
 const onCard=!sheet.open&&current()?.id===e.id
 const returning=onCard?viewing.pending:null
 db.refresh()
 // A different tab can replace an added show (including its old slug).
 if(!resolve(snapshot(e))||!db.mark(e.id,on,part))return
 if(onCard&&(e.id!==db.pick?.id||part!==db.nextPart(e))){
  rememberLaunch(e,part,returning?.sheet,returning?.url)
  update('part')
 }
 if(on){
  if(!onCard&&(e.id===db.pick?.id||!db.pool().includes(db.pick)))db.shake()
  const finished=!e.show.custom&&db.lightBits().size===season.lights.length
  globe.reward();jazz.reward(finished)
  if(finished){
   if(sheet.open)sheet.addEventListener('close',()=>{
    if(db.lightBits().size===season.lights.length)globe.celebrate()
   },{once:true})
   else globe.celebrate()
   return notify('All lights lit! Find your postcard in Season progress.',false,true)
  }
 }
 notify(!on?'Watched mark removed.':e.show.custom?'Marked watched.':e.n===2&&!part?'Both parts watched.':'One more light on the tree.',!e.show.off)
}
// Cancel the release if a cross-tab refresh changed the target mid-press.
let pressed,lastMarkPress
// Guard only the watched action. Opening the next link stays immediate.
// Some touch browsers report a second tap as another single click.
function repeatedMark(ev){
 if(!ev.detail)return false
 const last=lastMarkPress
 lastMarkPress={time:ev.timeStamp,x:ev.clientX,y:ev.clientY}
 // A touch click count can carry across a reload at the same coordinates.
 return !!last&&(ev.detail>1||ev.timeStamp-last.time<425&&Math.hypot(ev.clientX-last.x,ev.clientY-last.y)<40)
}
const watchAction=()=>[current()?.id,$('watch').textContent,$('stream').dataset.part].join('/')
$('watch').onpointerdown=()=>{pressed=watchAction()}
$('watch').onclick=event=>{
 const e=current()
 if(!e||(event.detail&&pressed&&pressed!==watchAction()))return
 const part=partOf(e),watched=db.partWatched(e.id,part)
 if(!watched&&repeatedMark(event))return
 if(!watched&&e.n===2&&!db.partWatched(e.id,3-part)){
  const provider=getLink(e).provider
  const next=db.links(e,3-part).find(v=>v.provider===provider&&v.kind==='episode')
  const fromSheet=canSkip()
  if(!db.mark(e.id,true,part))return
  rememberLaunch(e,3-part,fromSheet,next?.url)
  update('part')
  globe.reward();jazz.reward()
 }else mark(e,!watched,part)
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
 rememberLaunch(e,part,fromSheet,a.href,true)
 // Leave the anchor and its default navigation intact. A return from
 // Browse or Find lands on the same episode even after a tab reload.
 if(fromSheet){
  sheet.close();hash();update('return')
  $('stream').focus()
 }
}
document.addEventListener('click',event=>{
 if(!(event.target instanceof Element)||!event.target.closest('#watch,[data-do^="mark:"]'))lastMarkPress=null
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
 sheet.dataset.page=id
 sheet.innerHTML='<div class="rail">'+(back?btn(back,back==='progress'?'‹  Progress':'‹  Collection'):'<span></span>')+btn('close','Close ×')+'</div><div class="leaf"><h2 id="sheetTitle" tabindex="-1">'+esc(title)+'</h2><div id="message" role="status" hidden></div><div id="inside">'+html+'</div></div>'
 moveNotice(sheet.querySelector('.rail'))
 if(!sheet.open)sheet.showModal()
 sheet.scrollTop=0;$('sheetTitle').focus({preventScroll:true})
 if(story)hash('details',{story:story.id})
 else if(id!=='import')hash(id==='browse'?'collection':id==='find'||byShow(id)?id:'')
 return $('inside')
}
sheet.onclose=()=>{
 if(sheet.open)return
 moveNotice(mast);release();page=''
 if(afterImport){afterImport();afterImport=null;route()}else hash()
}
sheet.onclick=ev=>{
 const el=ev.target.closest('[data-do]')
 if(!el||el.dataset.do.startsWith('mark:')&&repeatedMark(ev))return
 go(el.dataset.do,el)
}
function pace(){
 const now=new Date(),y=now.getFullYear(),xmas=now.getMonth()===11&&now.getDate()===25
 const target=new Date(y+Number(now>=new Date(y,11,26)),11,25)
 const ms=Math.max(0,target.getTime()-now.getTime()),n=total(db.all),left=n-lit(db.all),p=left/Math.max(1,Math.ceil(ms/86400000))
 const status=!n?'Turn a show on to begin.':!left?'Mission complete. Every light is on. Go to bed.':xmas?'It is Christmas. No deadlines today. Carry on.':p<=1?'One a night and you coast in.':p<=2.5?'Two a night keeps you on schedule.':p<=4?'Tight. Skip the dishes.':p<=7?'Aggressive. Cancel something.':'Heroic. Clear the calendar and the couch.'
 const clock=xmas?'Merry Christmas!':Math.floor(ms/86400000)+'d '+Math.floor(ms/3600000%24)+'h '+Math.floor(ms/60000%60)+'m '+Math.floor(ms/1000%60)+'s to Christmas'
 return lit(db.all)+' of '+n+' watched in rotation · '+clock+(left&&!xmas?' · '+p.toFixed(1)+' a night':'')+'<br>'+status
}
setInterval(()=>{if(!document.hidden&&$('pace'))$('pace').innerHTML=pace()},1000)
function favoriteButton(s){
 const active=db.favorites.includes(s.id)
 return '<button data-do="favorite:'+esc(s.id)+'" aria-pressed="'+active+'">'+(active?'Remove favorite':s.id==='christmas-classics'?'Favorite collection':'Favorite show')+'</button>'
}
function browse(){
 const pick=current()
 const shortcuts=actions(btn('find','Find or add','primary')+(pick?btn('detail:'+pick.id,'Episode details')+btn('show:'+pick.show.id,'Browse '+pick.show.title):''))
 const favorites=db.favorites.map(byShow).filter(Boolean)
 const shelf=db.shows.slice().sort((a,b)=>Number(!!b.collection)-Number(!!a.collection))
 panel('browse','The collection',shortcuts+'<p class="stats" id="pace">'+pace()+'</p><div id="collectionBulbs" class="string" role="group" aria-label="Season lights"></div><small id="collectionHint" hidden></small>'+actions(btn('progress','Season progress')+btn('next','Up next')+btn('starters','Start here')+btn('bingo','Bingo')+btn('showdown','Christmas Showdown')+btn('settings','Family settings'))+
 (favorites.length?'<nav class="actions favorites" aria-label="Favorite shows"><small>Favorites</small>'+favorites.map(s=>btn('show:'+s.id,s.title+(s.custom?' · Yours':''))).join('')+'</nav>':'')+
 '<div class="shelf">'+shelf.map(s=>'<button data-do="show:'+esc(s.id)+'"><img alt="" loading="lazy" src="'+asset('assets/'+(s.custom?'custom':s.list[0].plate||s.id)+'.webp')+'"><strong>'+esc(s.title)+'</strong><small>'+(s.custom?'Yours · ':'')+(s.off?'Off the list':lit(s.list)+' of '+s.count+' lights')+'</small></button>').join('')+'</div>','')
 lights.fill($('collectionBulbs'),$('collectionHint'))
}
function providerLink(e,part,v,primary){
 const label=v.label
 return '<a class="'+(primary?'primary':'')+'" data-episode="'+esc(e.id)+'" data-part="'+part+'" href="'+esc(v.url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(label+' · '+e.title)+' (opens in a new tab)">'+esc(label)+'</a>'
}
function row(e,full=false){
 const d=window.details?.[e.id],note=e.displayNote??e.note,part=partOf(e)
 const links=db.links(e,part).slice(0,full?undefined:1).map((v,i)=>providerLink(e,part,v,!i))
 if(full&&e.n===2)links.splice(1,0,providerLink(e,3-part,getLink(e,3-part),false))
 const item=e.parts[part-1]||e
 return '<article class="episodePreview"><h3>'+esc(e.title)+'</h3><small>'+esc(full?e.show.title+'  ·  ':'')+esc(e.display)+(item.runtime?' · '+item.runtime+'m':'')+(e.n===2?' · Part '+part:'')+'</small>'+
 (item.hook?'<span class="episodeHook">'+esc(item.hook)+'</span><span class="episodeVibes">'+item.vibes.map(v=>'<span>'+esc(v)+'</span>').join('')+'</span>':'')+
 (full&&e.line&&e.line!==item.hook?'<p>'+esc(e.line)+'</p>':'')+
 (note?'<p>'+esc(note)+'</p>':'')+
 (full?'<p>'+(e.pair?'Pairs with '+esc(e.pair)+'.':'')+'</p>'+(d?'<p class="clue">Look for the '+esc(d.label.toLowerCase())+'. '+esc(d.why)+'</p>':''):'')+
 actions(links.join('')+
 btn('choose:'+e.id,e.show.off?'Enable & pick':'Pick this')+btn('mark:'+e.id,done(e)?'Watched · Undo':e.n===2?'Watched both':'We watched it')+
 (full?btn('read:'+e.id,'Read aloud')+btn('save:'+e.id,'Save picture')+btn('share:'+e.id,'Share'):btn('detail:'+e.id,'Details')) )+'</article>'
}
const availability='<p class="stats">U.S. links. Access depends on your plan and location. Apple TV lists viewing or purchase options.</p>'
function show(id){
 const s=byShow(id);if(!s)return browse()
 panel(id,s.title,'<div class="actions"><small>'+lit(s.list)+' of '+s.count+' lights'+(s.from?' · '+s.from+(s.to!==s.from?'–'+s.to:''):'')+'</small>'+favoriteButton(s)+'</div>'+s.list.map(e=>row(e)).join('')+'<h3 class="manage">'+(s.id==='christmas-classics'?'About this collection':'About this show')+'</h3>'+actions(btn('enable:'+id,s.off?'Add to rotation':'Remove from rotation')+(s.custom?btn('remove:'+id,'Delete show'):'')+btn('copy:'+id,s.id==='christmas-classics'?'Copy collection link':'Copy show link'))+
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
 const host=panel('settings','Family settings','<h3>Our services</h3><p>Choose in order of preference. These services and favorite shows get priority. To limit shakes to specific services, use My Streamers in the pick filters.</p>'+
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
 if(Object.hasOwn(lights.actions,a))return lights.actions[a](id)
 try{switch(a){
 case 'close':return sheet.close()
 case 'browse':return browse()
 case 'find':cleanup=findShow(panel('find','Find a show or episode'),{added:show,notify,getLink});return
 case 'show':return show(id)
 case 'next':case 'starters':{
 const list=a==='next'?db.shows.filter(v=>!v.off).map(v=>v.list.find(x=>!done(x))):db.starters.map(byId).filter(x=>x&&!x.show.off)
 return panel(a,a==='next'?'Up next':'Where to start',list.filter(Boolean).map(x=>row(x,true)).join('')||'<p>No unwatched picks left in your rotation.</p>')}
 case 'capsule':return capsule.open({panel,download,notify,btn})
 case 'showdown':return showdown(current())
 case 'court':if(e)ruleOn(e);return
 case 'bingo':cleanup=openBingo(panel('bingo','Christmas bingo'),notify);return
 case 'settings':return settings()
 case 'choose':viewing.pending=null;if(e.show.off)db.enable(e.show.id,true);if(!db.select(id))update('select');return sheet.close()
 case 'mark':if(e)mark(e,!done(e));return
 case 'favorite':if(s)db.favorite(s.id,!db.favorites.includes(id));return
 case 'enable':db.enable(id,s.off);return show(id)
 case 'detail':return panel('detail',e.show.title,row(e,true)+availability+actions((e.show.custom?'':btn('court:'+id,'Christmas Court · '+cheer.rating(e)+'/5'))+favoriteButton(e.show)+btn('show:'+e.show.id,'All episodes')+btn('bingo','Bingo')+btn('settings','Family settings')),'browse',e)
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
 if(!jazz.explicitMute&&jazz.level&&!jazz.starting&&!jazz.playing)jazz.play()
 sound()
 return
 case 'ambient':if(sheet.open)sheet.close();ambient(true);return
 }}catch(err){if(err.name!=='AbortError')notify(err.message||'Please try again.')}
}
function ambient(on){
 document.body.classList.toggle('ambient',on);globe.ambient(on)
 document.querySelector('.heirloom').toggleAttribute('inert',on)
 if(!on)($('ambient').offsetWidth?$('ambient'):$('sound')).focus({preventScroll:true})
}
const modified=ev=>ev.defaultPrevented||ev.isComposing||ev.metaKey||ev.altKey||ev.ctrlKey||ev.shiftKey
const editing=node=>node instanceof HTMLElement&&(node.isContentEditable||
 !!node.closest('input,textarea,select,[role="textbox"]'))
const blocked=ev=>document.querySelector('dialog[open]')||editing(ev.target)||editing(document.activeElement)
let wakeUntil=0
for(const type of ['pointerdown','keydown','wheel','click','pointermove'])window.addEventListener(type,ev=>{
 if(type==='click'&&performance.now()<wakeUntil){ev.preventDefault();ev.stopImmediatePropagation();wakeUntil=0;return}
 if(type==='pointerdown')wakeUntil=0
 if(!document.body.classList.contains('ambient'))return
 if(type==='keydown'&&blocked(ev))return
 ev.preventDefault();ev.stopImmediatePropagation();ambient(false)
 if(type==='pointerdown')wakeUntil=performance.now()+750
},{capture:true,passive:false})
// Give native dialogs a reliable return target even on browsers that don't
// focus a button on tap. Navigating within the same sheet keeps its opener.
document.addEventListener('click',ev=>{
 if(!(ev.target instanceof Element))return
 const opener=ev.target.closest('[aria-haspopup="dialog"],[data-do^="court:"],[data-do="showdown"]')
 if(opener instanceof HTMLElement)opener.focus({preventScroll:true})
},true)

// Search inputs can consume Escape to clear text. Handle one dismissal per
// press before nested dialogs' local key handlers stop propagation.
document.addEventListener('keydown',ev=>{
 if(ev.key!=='Escape'||modified(ev))return
 const top=document.activeElement?.closest('dialog[open]')||[...document.querySelectorAll('dialog[open]')].at(-1)
 if(!(top instanceof HTMLDialogElement))return
 ev.preventDefault()
 if(!ev.repeat)top.close()
},true)

function navigate(ev,root){
 const nodes=[...root.querySelectorAll('button:enabled,a[href],input:enabled,summary')].filter(n=>n.tabIndex>=0&&n.getClientRects().length)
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
}
// Keep TV remote navigation local to the current sheet. Only the service
// checklist opts into Enter and directional navigation from a form control.
sheet.addEventListener('keydown',ev=>{
 const target=ev.target
 if(modified(ev)||!(target instanceof HTMLElement)||!sheet.open)return
 if(target.matches('input[data-service]')){
  if(ev.key==='Enter'){ev.preventDefault();if(!ev.repeat)target.click();return}
 }else if(editing(target))return
 if(ev.repeat&&ev.key==='Enter'&&target.matches('button,a'))ev.preventDefault()
 if(ev.key.startsWith('Arrow'))navigate(ev,sheet)
})
document.addEventListener('keydown',ev=>{
 const target=ev.target
 if(modified(ev)||!(target instanceof HTMLElement)||blocked(ev))return
 const key=ev.key.toLowerCase()
 const action=key==='m'?()=>jazz.toggle():key==='w'?()=>$('watch').click():
  key==='arrowleft'?()=>$('previous').click():
  key===' '&&!target.closest('button,summary')?shake:null
 if(action){ev.preventDefault();if(!ev.repeat)action();return}
 if(ev.repeat&&ev.key==='Enter'&&target.matches('button,a'))ev.preventDefault()
 if(!ev.key.startsWith('Arrow'))return
 if(document.activeElement===document.body){
  ev.preventDefault();$('stream').focus();return
 }
 navigate(ev,document.querySelector('.heirloom'))
})
for(const id of ['browse','sound','ambient'])$(id).onclick=()=>go(id)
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
function jump({id,part}){
 const e=byId(id)
 if(!e)return
 if(sheet.open)sheet.close()
 viewing.pending=null
 if(!e.show.off)db.select(id)
 if(e.show.off||part!==db.nextPart(e))rememberLaunch(e,part,e.show.off)
 update('jump')
 $('stream').focus({preventScroll:true})
}
const lights=createLights({$,panel,btn,esc,notify,byId,jump,finishImport:fn=>afterImport=fn})
const filters=createFilters({$,panel,esc,notify})
function showdown(first){
 openShowdown({first,choose:ep=>{
  db.refresh()
  const chosen=db.pool().find(row=>row.id===ep.id&&row.title===ep.title&&row.show.title===ep.show.title)
  if(!chosen)return notify('The finalists changed. Try another round.')
  jump({id:chosen.id,part:db.nextPart(chosen)})
 }})
}
function ruleOn(e){
 if(!e||e.show.custom)return
 christmasCourt.open(e,()=>{
  update('ruling')
  const button=sheet.querySelector('[data-do^="court:"]')
  if(button)button.textContent='Christmas Court · '+cheer.rating(e)+'/5'
 },showdown)
}
$('rule').onclick=()=>ruleOn(current())
const tuner=createCheerPanel({$,panel,draw:()=>{
 viewing.pending=null
 if(db.shake())jazz.shake()
 else update('only')
}})
window.addEventListener('hashchange',()=>{if(!afterImport)route()})
const requested=byId(new URLSearchParams(location.search).get('episode'))
if(requested)viewing.pending=null
reconcileViewing('boot')
db.start(requested?.id,!!viewing.pending)
// A direct link can preview a disabled show without adding it to the rotation.
if(requested?.show.off)rememberLaunch(requested,db.nextPart(requested),true)
update('boot')
$('stage').removeAttribute('aria-busy')
if(!lights.importLink())route()
})()
