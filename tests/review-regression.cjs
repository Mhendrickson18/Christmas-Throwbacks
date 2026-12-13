// Independent comparison. Run in Node 22+ with the unmodified R3 original HTML.
const fs = require('node:fs'), path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const root=path.join(__dirname,'..')
// Isolated event and storage simulation. No browser APIs or real preferences.
function isolated(){
  class Storage{
    constructor(){this.data=new Map()}
    getItem(k){return this.data.get(k)??null}
    setItem(k,v){this.data.set(k,String(v))}
    removeItem(k){this.data.delete(k)}
  }
  class StorageEvent extends Event {constructor(t,props){super(t);Object.assign(this,props)}}
  const target=new EventTarget()
  const w=vm.createContext({Storage,StorageEvent,Event,CustomEvent,TextEncoder,URL,localStorage:new Storage(),document:new EventTarget(),
    clearInterval(){},clearTimeout(){},setTimeout(){return 1},addEventListener:target.addEventListener.bind(target),dispatchEvent:target.dispatchEvent.bind(target)})
  w.window=w
  w.eval=src=>vm.runInContext(src,w)
  w.eval('window.Math=Math;window.Date=Date')
  return {window:w}
}
const source=name=>fs.readFileSync(path.join(root,name),'utf8')
const baseline=process.env.REVIEW_BASELINE?fs.readFileSync(process.env.REVIEW_BASELINE,'utf8'):require('node:child_process').execFileSync('git',['show','0afe7f91af1e750c787ddbbc66671bf29e5423e9:index.html'],{encoding:'utf8'})
const base={}
vm.runInNewContext(baseline.slice(baseline.indexOf('var SHOWS='),baseline.indexOf('var $=function'))+
  baseline.slice(baseline.indexOf('var streams='),baseline.indexOf('function streamLinks(')),base)
const epId=(s,[sn,en])=>s.id+'-'+sn+'-'+en
const rows=base.SHOWS.flatMap(s=>s.eps.map(row=>({s,row,id:epId(s,row)})))
const office='the-office-2-10',second='the-office-6-13',twice=rows.find(r=>r.row[7]===2).id,first=rows[0].id
const key=k=>'xmas-episodes-'+k+'-v1'
const normalized=value=>JSON.parse(JSON.stringify(value))
const same=(a,b)=>assert.deepEqual(normalized(a),normalized(b))
const zday=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}
const reports=[],pages=new Set()
function check(name,fn){
  try{ fn();reports.push({name,pass:true}) }
  catch(e){reports.push({name,pass:false,error:e.message,trace:e.stack.split('\n').filter(l=>l.includes('review-regression.cjs')).slice(0,2).map(l=>l.split('review-regression.cjs').at(-1))}); console.error(name,e.message)}
  finally{pages.clear()}
}
function tab(seed={},args={}){
  const page=isolated()
  pages.add(page)
  const w=page.window,storage=w.localStorage,events=[],writes=[]
  w.TextEncoder=TextEncoder
  const raw=(k,v)=>storage.setItem(key(k),v),put=(k,v)=>raw(k,JSON.stringify(v)),read=k=>JSON.parse(storage.getItem(key(k)))
  for(const[k,v] of Object.entries(seed))put(k,v)
  const proto=w.Storage.prototype,write=proto.setItem,readRaw=proto.getItem
  proto.setItem=function(k,v){
    if(args.fail===k)throw Error('quota')
    writes.push([k,v]);write.call(this,k,v)
    if(args.interleave)args.interleave(k,v,(k,v)=>write.call(this,k,v))
  }
  proto.getItem=function(k){if(args.denied)throw Error('denied');return readRaw.call(this,k)}
  w.addEventListener('dbchange',e=>events.push(e.detail.reason))
  for(const name of ['identity','destinations','selection','season','data'])w.eval(source('src/'+name+'.js'))
  w.eval(source('src/sound.js'))
  const notify=k=>w.dispatchEvent(new w.StorageEvent('storage',{key:k?key(k):null,storageArea:storage}))
  return {w,d:w.db,j:w.jazz,read,put,raw,notify,writes,events,args}
}
check('Complete R3 episode identity, title, season, year, description, pairing, note, count and bonus parity',()=>{
  const {d,writes}=tab()
  assert.equal(d.shows.length,13);assert.equal(d.all.length,rows.length+43)
  assert.equal(d.all.reduce((n,e)=>n+e.n,0),92)
  assert(d.pool().includes(d.pick));assert.equal(d.previous,null);same(writes.map(([k])=>k),[key('tonight'),key('offers')])
  for(const {s,row,id} of rows){
    const ep=d.all.find(x=>x.id===id)
    same([ep.show.title,ep.s,ep.e,ep.title,ep.year,ep.line,ep.pair,ep.note,ep.n],
      [s.title,...row.slice(0,6),row[6]||'',row[7]||1])
    same(ep.show.bonus,s.bonus)
  }
  same(d.starters,base.START);same(d.tropes,base.TROPES)
})
check('Exact R3 primary and alternate episode, series and JustWatch destinations',()=>{
  const {d}=tab()
  for(const ep of d.all.slice(0,rows.length)){
    const destinations=(base.streams[ep.id]||[]).slice().reverse()
    if(!destinations.length&&base.series[ep.show.id])destinations.push('https://tv.apple.com/us/show/'+base.series[ep.show.id])
    destinations.push('https://www.justwatch.com/us/search?q='+encodeURIComponent(ep.show.title))
    if(ep.id==='raymond-6-12')destinations.unshift('https://tv.apple.com/us/episode/seasons-greetings/umc.cmc.6w9uxxa2izw7f77edxhi339ry?showId=umc.cmc.6u71oc2i9xonb73wtftcd2lg6')
    same(d.baseLinks(ep).map(x=>x.url),destinations)
  }
})
check('Saved Office pick, previous across shows, no random draw on back, disabling current preserves prior',()=>{
  const {d,w,read}=tab({tonight:{date:zday(),id:second}})
  assert.equal(d.pick.id,second);d.select(first);d.enable(rows[0].s.id,false)
  assert(d.pick&&d.pick.show.id!==rows[0].s.id);assert.equal(d.previous.id,second)
  w.Math.random=()=>{throw Error('random draw while going back')};d.back()
  assert.equal(d.pick.id,second);assert.equal(read('tonight').id,second)
})
check('Double episodes count twice, history survives disabling and explicit undo',()=>{
  const {d,read}=tab({watched:['old-321']})
  d.mark(twice,true)
  const count=()=>d.all.reduce((n,e)=>n+(d.watched(e.id)?e.n:0),0)
  assert.equal(count(),2);d.enable('the-office',false);assert.equal(count(),0)
  d.enable('the-office',true);assert.equal(count(),2);d.mark(twice,false)
  assert.equal(count(),0);same(read('watched'),['old-321'])
})
check('Stale tab edit, quota failure, pending removal and retry preserve concurrent updates',()=>{
  const b=tab({watched:[office,first]})
  b.put('watched',[office,second,'legacy'])
  b.d.mark(twice,true)
  same(b.read('watched'),[office,second,'legacy',twice])
  b.args.fail=key('watched');b.d.mark(office,false)
  assert(b.d.warning);assert(!b.d.watched(office))
  b.args.fail=null;b.put('watched',[office,first,'legacy']);b.notify('watched')
  assert(!b.d.watched(office));assert(b.d.watched(first));b.d.retry()
  same(b.read('watched'),[first,'legacy']);assert.equal(b.d.warning,'')
})
check('Simulated competing write between set and verification is detected and merged on retry',()=>{
  const b=tab({watched:[office]})
  b.args.interleave=(k,v,set)=>{if(k===key('watched'))set(k,JSON.stringify([office,second]))}
  b.d.mark(twice,true);assert(b.d.warning)
  b.args.interleave=null;b.d.retry();same(b.read('watched'),[office,second,twice])
})
check('Malformed records remain byte-identical through retry, readable IDs still count',()=>{
  const b=tab({watched:[office,{}]})
  assert(b.d.watched(office));b.d.mark(twice,true);b.d.retry()
  assert(b.d.warning);same(b.read('watched'),[office,{}])
  b.raw('watched','{bad');b.writes.length=0;b.d.mark(first,true);b.d.retry()
  assert.equal(b.writes.length,0);assert.equal(b.w.localStorage.getItem(key('watched')),'{bad')
})
check('Storage unavailable at boot leaves a functional, explicitly temporary session',()=>{
  const b=tab({},{denied:true})
  assert(b.d.warning);const start=b.d.pick.id;assert(b.d.pool().includes(b.d.pick));b.d.shake();assert.notEqual(b.d.pick.id,start)
  b.d.mark(twice,true);assert(b.d.watched(twice));assert.equal(b.writes.length,0)
  b.args.denied=false;b.d.retry();same(b.read('watched'),[twice])
})
check('Focus return after midnight expires pick once without clearing progress',()=>{
  const b=tab({tonight:{date:zday(),id:second},watched:[office]})
  const D=b.w.Date,t=new D();t.setDate(t.getDate()+1)
  b.w.Date=class extends D{constructor(...args){super(...(args.length?args:[t.getTime()]))}}
  b.w.dispatchEvent(new b.w.Event('focus'));b.w.dispatchEvent(new b.w.Event('pageshow'))
  assert.equal(b.read('tonight').id,b.d.pick.id);assert.notEqual(b.d.pick.id,second);assert(b.d.watched(office));assert.equal(b.writes.length,2)
})
check('Custom addition, casefolded append, duplicate and range rejection, actual saved-format reload',()=>{
  const b=tab()
  const title='Étoile 🌟',a={s:1,e:10,title:'Encore'},z={s:1,e:2,title:'Deux',year:2024}
  assert.equal(b.d.add({title,eps:[a]}),'');assert.equal(b.d.add({title:title.toLowerCase(),eps:[z]}),'')
  assert(b.d.add({title,eps:[z]}));assert(b.d.add({title,eps:[{...z,e:61}]}))
  assert(b.d.add({title:'The Office',eps:[z]}))
  const c=tab({custom:b.read('custom')})
  assert.equal(c.d.shows.length,14);same(c.d.shows.at(-1).list.map(e=>e.e),[2,10])
  assert.equal(c.d.all.at(-1).year,0)
  for(const s of c.d.shows.filter(s=>!s.custom))c.d.enable(s.id,false)
  c.d.shake();assert(c.d.pick.show.custom)
  c.d.mark(c.d.pick.id,true);assert.equal(c.d.remove(c.d.pick.show.id),'')
  assert.equal(c.d.all.length,0);same(c.read('watched'),[]);assert.equal(c.read('tonight'),null)
})
check('A competing custom save does not silently discard pending additions',()=>{
  const a=tab(),b=tab(),eps=[{s:1,e:1,title:'December'}]
  a.args.fail=key('custom');a.d.add({title:'North',eps});assert(a.d.warning)
  b.d.add({title:'South',eps});a.args.fail=null;a.put('custom',b.read('custom'));a.notify('custom')
  assert(a.d.shows.some(s=>s.title==='North')||a.d.warning,'pending addition lost without a warning')
  assert(a.read('custom').some(s=>s.title==='South'),'competing saved addition was overwritten')
  a.d.retry()
  assert(a.read('custom').some(s=>s.title==='South'))
  assert(a.d.shows.some(s=>s.title==='North')||a.d.warning)
})
check('A new custom show cannot inherit the hidden or watched flags of a retired ID',()=>{
  const b=tab({watched:['c-hello-1-1'],off:['c-hello']})
  assert.equal(b.d.add({title:'Hello',eps:[{s:1,e:1,title:'December'}]}),'')
  const sh=b.d.shows.at(-1)
  assert.equal(sh.off,false)
  assert.equal(b.d.watched(sh.list[0].id),false)
  same(b.read('watched'),['c-hello-1-1']);same(b.read('off'),['c-hello'])
})
check('Custom removal rejected when a newer record arrives after confirmation began',()=>{
  const b=tab()
  b.d.add({title:'Winter',eps:[{s:1,e:1,title:'New'}]})
  const rev=b.d.revision
  b.put('watched',[first]);assert(b.d.remove('c-winter',rev));assert.equal(b.d.shows.length,14)
})
check('Custom removal rolls back pick and watch writes after partial failure',()=>{
  const b=tab()
  b.d.add({title:'Winter',eps:[{s:1,e:1,title:'New'}]})
  const ep=b.d.all.at(-1);b.d.select(ep.id);b.d.mark(ep.id,true)
  const before=b.d.backup()
  b.args.fail=key('custom');assert(b.d.remove(ep.show.id));assert.equal(b.d.backup(),before)
})
check('Mute preference loads, persists, and tracks a second tab',()=>{
  const b=tab({sound:false})
  assert.equal(b.j.enabled,false);b.j.mute(false);assert.equal(b.read('sound'),true)
  b.put('sound',false);b.notify('sound');assert.equal(b.j.enabled,false)
})
check('Every active subset draw prefers unseen within unoffered options and keeps previous across 1,000 deterministic draws',()=>{
  const b=tab()
  let seed=7
  b.w.Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<1000;i++){
    if(i%20===0){const s=b.d.shows[(i/20)%b.d.shows.length];b.d.enable(s.id,s.off)}
    const old=b.d.pick?.id,pool=b.d.all.filter(e=>e.id!==old&&!b.d.watched(e.id))
    const seen=new Set(b.read('offers')?.ids),remaining=pool.filter(e=>!seen.has(e.id))
    const candidates=remaining.length?remaining:pool
    const unseen=candidates.filter(e=>!b.d.watched(e.id))
    b.d.shake()
    if(!pool.length){assert.equal(b.d.pick?.id,old);continue}
    assert((unseen.length?unseen:candidates).some(e=>e.id===b.d.pick.id))
    assert.equal(b.d.previous?.id,old)
    b.d.mark(b.d.pick.id,i%4!==0)
  }
})
const result={kind:'Simulated Node VM storage and state checks, no browser rendering or live navigation',node:process.version,
  builtInRows:tab().d.all.length,activeLights:tab().w.season.lights.length,checked:reports.length,passed:reports.filter(r=>r.pass).length,reports}
fs.writeFileSync(path.join(root,'proof/review-regression.json'),JSON.stringify(result,null,2)+'\n')
console.log('Independent state checks:',result.passed+'/'+result.checked)
if(result.passed!==result.checked)process.exitCode=1
