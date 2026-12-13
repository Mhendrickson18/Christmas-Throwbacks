// macOS offscreen WebKit checks for the portable app. No network or family storage.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto')
process.chdir(path.join(__dirname,'..'))
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'throwbacks-check-')),bin=path.join(dir,'WebKitReview')
const input=fs.readFileSync('Christmas-Throwbacks.html')
const sha256=createHash('sha256').update(input).digest('hex')
execFileSync('clang',['-fobjc-arc','-Wno-deprecated-declarations','tests/review-webkit.m','-framework','WebKit','-framework','AppKit','-framework','Foundation','-o',bin])
const sizes=[[320,568],[390,844],[430,932],[768,1024],[1440,900],[1920,1080],[3840,2160]]
const scope=process.argv.slice(2),want=n=>!scope.length||scope.includes(n)
function render(w,h,{script='',after='',delay=0.1,out,setup=''}={}){
  const dest=out||path.join(dir,'discard.png')
  const env={...process.env,REVIEW_SETUP:"window.fetch=async()=>{throw Error('Offline fixture')};"+setup}
  const expression='JSON.stringify({errors:qaErrors,result:(()=>{'+after+'})()})'
  const str=execFileSync(bin,[String(w),String(h),dest,script,String(delay),expression],{env,encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:2e6,timeout:45000})
  try{return JSON.parse(str)}
  catch{throw Error('Unrecognized result at '+w+' × '+h+' '+str.slice(0,500))}
}
function save(name,data){
  const result={sha256,environment:'macOS '+os.release()+' native WebKit WebView, offscreen at 1x. Test storage in memory. No external requests.',data}
  const file='proof/review-'+name+'.json'
  fs.writeFileSync(file,JSON.stringify(result,null,2)+'\n')
  console.log(file,JSON.stringify(data).slice(0,550))
}
function layout(){
  const $=id=>document.getElementById(id)
  const rect=id=>$(id).getBoundingClientRect()
  const ids=['browse','find','sound','globe','showName','episode','meta','stream','watch','shake','previous','more','ambient','lights']
  const first=Object.fromEntries(ids.map(id=>{const {x,y,width,height}=rect(id);return [id,[x,y,width,height].map(Math.round)]}))
  const checks={scroll:[],overflow:[],streamBelow:[],watchBelow:[],shakeBelow:[],small:[],overlap:[],linkMismatch:[]}
  let worstStream={y:0},lowestTarget=Infinity
  const active=['browse','find','sound','globe','showName','stream','watch','shake','previous','more','ambient']
  const originals=db.all.map(e=>e.id)
  for(const id of originals){
    db.select(id)
    const episode=db.pick,box=rect('stream'),x=innerWidth,y=innerHeight
    if(!id||episode.id!==id||$('stream').getAttribute('href')!==db.links(episode)[0].url)checks.linkMismatch.push(id)
    if(document.documentElement.scrollWidth>x||ids.some(key=>rect(key).left< -1||rect(key).right>x+1))checks.overflow.push(id)
    if(document.documentElement.scrollHeight>y+1)checks.scroll.push(id)
    if(box.bottom>y+1)checks.streamBelow.push(id)
    if(rect('watch').bottom>y+1)checks.watchBelow.push(id)
    if(rect('shake').bottom>y+1)checks.shakeBelow.push(id)
    if(box.bottom>worstStream.y)worstStream={y:Math.ceil(box.bottom),id}
    for(const [i,key] of active.entries()){
      const a=rect(key),size=Math.min(a.width,a.height)
      lowestTarget=Math.min(lowestTarget,size)
      if(size<43.99&&!checks.small.includes(key))checks.small.push(key)
      for(const other of active.slice(i+1)){
        const b=rect(other)
        const overlap=Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1
        if(overlap&&!checks.overlap.includes(key+' / '+other))checks.overlap.push(key+' / '+other)
      }
    }
  }
  return {viewport:[innerWidth,innerHeight],ua:navigator.userAgent,entries:originals.length,first,worstStream,lowestTarget,
    checks:Object.fromEntries(Object.entries(checks).map(([k,list])=>[k,{count:list.length,examples:list.slice(0,6)}]))}
}
if(want('screens')){
  fs.mkdirSync('proof/review-screens',{recursive:true})
  for(const [w,h] of sizes){
    const r=render(w,h,{out:'proof/review-screens/'+w+'x'+h+'.png',after:'return [document.body.scrollWidth, document.body.scrollHeight]'})
    console.log(w,h,r)
  }
}
if(want('geometry')){
  const out=[]
  for(const [w,h] of sizes){
    const r=render(w,h,{after:'return ('+layout+')()'})
    out.push(r)
    const {checks,worstStream}=r.result
    console.log(w,h,worstStream,Object.entries(checks).filter(([k,list])=>list.count).map(([k,list])=>[k,list.count]),r.errors)
  }
  save('geometry',out)
}
function simulatedClock(){
  Object.defineProperty(document,'hidden',{value:false,configurable:true,writable:true})
  window.IntersectionObserver=undefined
  window.qaTime=0
  let id=0
  const q=new Map()
  window.requestAnimationFrame=f=>{q.set(++id,f);return id}
  window.cancelAnimationFrame=n=>q.delete(n)
  window.tick=()=>{
    const callbacks=[...q.values()]
    q.clear()
    qaTime+=1000/60
    for(const f of callbacks)f(qaTime)
    return callbacks.length
  }
}
function measure(){
  const world=document.getElementById('world')
  const times=[],positions=[],ctx=world.getContext('2d')
  for(let i=0;i<100;i++){
    const start=performance.now(),count=tick()
    // Force the backing store to complete submitted commands before timing.
    ctx.getImageData(world.width>>1,world.height>>1,1,1)
    if(count)times.push(performance.now()-start)
    if([4,10,23,80].includes(i))positions.push(world.style.rotate)
  }
  times.sort((a,b)=>a-b)
  const p=ratio=>times.length?times[Math.floor(times.length*ratio)]:null
  document.hidden=true;document.dispatchEvent(new Event('visibilitychange'))
  const hidden=tick()
  document.hidden=false;document.dispatchEvent(new Event('visibilitychange'))
  const resumed=tick()
  return {frames:times.length,canvas:[world.width,world.height],positions,medianMs:p(.5),p95Ms:p(.95),maxMs:times.at(-1),
    over16ms:times.filter(t=>t>16.67).length,hiddenCallbacks:hidden,resumedCallbacks:resumed}
}
if(want('motion')){
  const runs=[]
  for(const [w,h] of [sizes[1],sizes[4],sizes[5],sizes[6]]){
    // Re-select the opening scene to hold image content constant across trials.
    const r=render(w,h,{setup:'('+simulatedClock+')()',script:"tick();db.select('the-office-6-13');db.select('the-office-2-10')",delay:0.4,after:'return ('+measure+')()'})
    runs.push({viewport:[w,h],...r})
    console.log(w,r)
  }
  save('motion',{method:'Real WebKit 2D canvas. Synthetic 60 Hz animation clock. 100 synchronous shake frames with one-pixel readback. Wall time includes drawing and readback. Excludes presentation, compositing and input. No FPS or physical-device inference.',runs})
}
function picture(){
  window.qaPictures=[]
  ;(async()=>{
    for(const ep of [db.pick,{id:'c-stress-1-1',title:'W'.repeat(90),show:{id:'c-stress',title:'W'.repeat(80),custom:true},s:1,e:1,n:1,year:2026}]){
      const file=await window.makePicture(ep)
      const img=new Image()
      img.src=URL.createObjectURL(file)
      await img.decode()
      qaPictures.push([ep.id,file.type,file.size,img.naturalWidth,img.naturalHeight])
      URL.revokeObjectURL(img.src)
    }
  })().catch(e=>qaErrors.push(String(e)))
}
if(want('pictures'))save('pictures',render(390,844,{script:'('+picture+')()',delay:2.5,after:'return window.qaPictures'}))
function captureWorld(){
  const c=document.querySelector('#world'),g=c.getContext('2d'),pixels=g.getImageData(0,0,c.width,c.height).data
  let code=1,opaque=0
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]>200)opaque++
    for(let j=0;j<4;j++)code=(Math.imul(code,31)+pixels[i+j])|0
  }
  return {show:db.pick.show.id,episode:db.pick.id,title:db.pick.title,coverage:Math.round(100*opaque*4/pixels.length),hash:code}
}
if(want('worlds')){
  const out=[]
  for(let i=0;i<=13;i++){
    const script=i<13?'db.select(db.shows['+i+'].list[0].id)':"db.add({title:'Winter',eps:[{s:1,e:1,title:'December'}]});db.select(db.all.at(-1).id)"
    const r=render(390,844,{script,delay:.55,out:path.join(dir,'review-world-'+i+'.png'),after:'return ('+captureWorld+')()'})
    out.push(r)
  }
  console.log('Local review images',dir)
  save('worlds',out)
}
const quiet="const mm=matchMedia; window.matchMedia=q=>q.includes('reduced-motion')?{matches:true,addEventListener(){}}:mm(q);"
function scenes(){
  const $=id=>document.getElementById(id)
  const rows=window.qaRows=[]
  const eps=db.all.slice()
  const wait=t=>new Promise(r=>setTimeout(r,t))
  ;(async()=>{
    const sheet=document.createElement('canvas'),g=sheet.getContext('2d')
    sheet.width=7*192;sheet.height=Math.ceil(eps.length/7)*226
    g.fillStyle='#071510';g.fillRect(0,0,sheet.width,sheet.height)
    g.fillStyle='#fff';g.font='12px sans-serif';g.textAlign='center'
    for(const [i,e] of eps.entries()){
      db.select(e.id)
      await wait(135)
      const frame=captureWorld()
      const found=rows.find(a=>a.hash===frame.hash)
      if(found)frame.identicalTo=found.episode
      frame.link=$('stream').getAttribute('href')===db.links(e)[0].url
      frame.titleMatch=$('episode').textContent===e.title
      frame.detail=window.details?.[e.id]?.label||e.prop||(e.prop===null&&e.plate===e.id&&e.plate)
      frame.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
      rows.push(frame)
      const x=i%7*192,y=Math.floor(i/7)*226
      g.drawImage($('world'),x,y,192,211);g.fillText(e.id,x+96,y+222)
    }
    sheet.style.cssText='position:fixed;inset:0;width:1344px;height:2712px;max-width:none;z-index:99999';document.body.append(sheet);window.qaDone=true
  })().catch(e=>qaErrors.push(String(e)))
}
if(want('art')){
  const r=render(1344,2712,{setup:quiet,script:captureWorld+';('+scenes+')()',delay:18,out:'proof/review-art.png',after:'return {rows:window.qaRows,done:window.qaDone}'})
  console.log('Artwork',r.result.rows.length,'issues',r.result.rows.filter(a=>a.identicalTo||!a.link||!a.titleMatch||!a.detail||a.coverage<35).map(a=>a.episode),r.errors)
  save('art',r)
  if(!r.result.done || r.errors.length || r.result.rows.length!==90 || r.result.rows.some(a=>a.identicalTo||!a.link||!a.titleMatch||!a.detail||a.coverage<35))throw Error('Incomplete or inconsistent artwork run')
}
function interact(){
  const $=id=>document.getElementById(id), q=s=>document.querySelector(s)
  const rows=window.qaRows=[]
  const check=(name,v)=>rows.push({name,pass:!!v})
  const wait=t=>new Promise(r=>setTimeout(r,t))
  const close=async()=>{if($('sheet').open)$('sheet').close();await wait(35)}
  const click=id=>$(id).click()
  const state=()=>JSON.stringify([db.pick?.id,db.previous?.id,db.all.filter(e=>db.watched(e.id)).map(e=>e.id)])
  ;(async()=>{
    const opening=db.pick.id
    check('Opening',opening==='the-office-2-10')
    jazz.mute(true)
    click('shake')
    check('Shake',db.pick.id!==opening&&db.previous.id===opening)
    click('previous')
    check('Previous',db.pick.id===opening)
    let diff=0
    for(let n=0;n<35;n++){
      const old=db.pick.id
      click('globe')
      if(db.pick.id!==old&&db.previous.id===old)diff++
    }
    check('35 rapid globe activations',diff===35)
    const twice=db.all.find(e=>e.n===2)
    db.select(twice.id)
    const v=state()
    $('stream').addEventListener('click',e=>e.preventDefault(),{once:true})
    click('stream')
    check('Provider click with navigation suppressed preserves state',v===state())
    click('watch')
    const continues=!db.watched(twice.id)&&$('stream').href===db.links(twice,2)[0].url
    click('watch')
    check('Double counts two after confirmation',continues&&db.watched(twice.id)&&$('count').textContent.startsWith('2 ')&&db.pick.id!==twice.id)
    click('undo')
    check('Undo',!db.watched(twice.id)&&db.partWatched(twice.id,1)&&$('count').textContent.startsWith('1 '))
    const beforeAmbient=state()
    click('ambient');await wait(70)
    check('Enter ambient',document.body.classList.contains('ambient'))
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))
    await wait(100)
    check('Escape ambient with state intact',beforeAmbient===state()&&!document.body.classList.contains('ambient'))
    for(const id of ['browse','showName','more','sound','find']){
      $(id).focus()
      click(id);await wait(75)
      check('Open '+id,$('sheet').open&&$('sheetTitle')?.textContent.trim())
      check('Focus inside '+id,$('sheet').contains(document.activeElement))
      check('Width '+id,$('sheet').scrollWidth<=$('sheet').clientWidth+2)
      if(id!=='find'){await close();check('Restore focus '+id,document.activeElement===$(id))}
    }
    const manual=q('.manualForm')
    check('Manual entry available',manual)
    if(manual){
      q('.manualEntry').open=true
      for(const [key,val] of Object.entries({show:'A Winter Night',episodeTitle:'Home',season:1,episode:5,year:2025}))manual.elements[key].value=val
      manual.requestSubmit()
      await wait(110)
      const item=db.all.find(e=>e.show.title==='A Winter Night')
      check('Add by hand',item?.title==='Home'&&item?.year===2025)
      check('Custom count',document.getElementById('count').textContent.includes('of 92 lights'))
    }
    window.qaDone=true
  })().catch(e=>qaErrors.push(String(e)))
}
if(want('interaction')){
  const reports=[]
  for(const [w,h] of [sizes[0],sizes[4]]){
    const r=render(w,h,{script:'('+interact+')()',delay:2.5,after:'return {rows:window.qaRows,done:window.qaDone}'})
    console.log(w,r.result.rows.length,r.result.rows.filter(row=>!row.pass),r.errors)
    reports.push({w,h,...r})
  }
  save('interaction',reports)
}
if(want('fallback')){
  const reports=[]
  for(const [kind,setup] of [['canvas','HTMLCanvasElement.prototype.getContext=()=>null'],['storage',"Object.defineProperty(window,'localStorage',{get(){throw Error('Denied')}})"],['motion',quiet]]){
    const r=render(390,844,{setup,script:"jazz.mute(true);document.getElementById('shake').click();document.getElementById('watch').click()",delay:.6,after:"return [db.pick?.id,db.watched(db.pick.id),db.warning,document.getElementById('world').style.rotate,document.getElementById('count').textContent]"})
    reports.push({kind,...r})
  }
  save('fallback',reports)
}
function extended(){
  const $=id=>document.getElementById(id),q=s=>document.querySelector(s),doIt=n=>q('[data-do="'+n+'"]').click()
  const out=window.qaRows=[],check=(name,v)=>out.push({name,pass:!!v})
  jazz.mute(true)
  $('browse').click()
  check('Thirteen shelves',document.querySelectorAll('.shelf button').length===13)
  doIt('show:the-office')
  check('First episode provider available after selecting a show',q('article a').href===db.links(db.pick)[0].url)
  localStorage.setItem('xmas-episodes-watched-v1','["the-office-2-10"]')
  db.refresh()
  check('Concurrent watched addition reflected in open show',q('[data-do="mark:the-office-2-10"]').textContent===$('watch').textContent)
  localStorage.setItem('xmas-episodes-watched-v1','[]')
  db.refresh()
  check('Concurrent removal reflected',q('[data-do="mark:the-office-2-10"]').textContent===$('watch').textContent)
  doIt('enable:the-office')
  check('Disable current show',db.pick?.show.id!=='the-office'&&db.all.includes(db.pick)&&db.all.every(e=>e.show.id!=='the-office'))
  doIt('choose:the-office-3-10')
  check('Enable and pick',db.pick?.id==='the-office-3-10'&&!$('sheet').open)
  $('browse').click();doIt('find')
  check('Add and Find same input',!!$('findTitle'))
  doIt('browse');doIt('starters')
  check('All starters',document.querySelectorAll('article').length===db.starters.length)
  doIt('browse');doIt('next')
  check('Up next all shows',document.querySelectorAll('article').length===13)
  doIt('browse');doIt('bingo')
  const cells=[...document.querySelectorAll('.tiles button')]
  check('Sixteen bingo squares',cells.length===16)
  cells[0].focus();cells[0].dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true}))
  check('Arrow moves down four',document.activeElement===cells[4])
  for(const b of cells.slice(0,4))b.click()
  check('Bingo winning line',document.querySelectorAll('.tiles .line').length===4)
  doIt('browse');doIt('bingo')
  check('Bingo win persists after reopening',document.querySelectorAll('.tiles .line').length===4)
  doIt('browse');doIt('settings')
  check('Backup and restore controls',q('[data-do="backup"]')&&$('restore'))
  doIt('sound');$('musicOn').click();check('Enable sound',jazz.enabled)
  $('musicOn').click();check('Mute sound',!jazz.enabled)
  $('sheet').close()
  db.add({title:'Snowdrift',eps:[{s:1,e:8,title:'The Party'}]})
  const custom=db.shows.at(-1).id
  $('browse').click();doIt('show:'+custom);doIt('remove:'+custom)
  check('Removal requires confirmation',!!$('yes')&&db.shows.length===14)
  $('yes').click()
  check('Custom show removed',db.shows.length===13)
  window.qaDone=true
}
if(want('extended')){
  const result=render(390,844,{script:'try{('+extended+')()}catch(e){qaErrors.push(String(e),e.stack)}',delay:.4,after:'return {rows:window.qaRows,done:window.qaDone}',out:'proof/review-collection.png'})
  console.log('Extended',result.result.rows.length,result.result.rows.filter(r=>!r.pass),result.errors)
  save('extended',result)
}
