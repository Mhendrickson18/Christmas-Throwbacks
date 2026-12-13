// Run with node --test tests/data.test.cjs. Deterministic localStorage and
// calendar fixtures in Node VM contexts. These are not physical-device tests.
const {test}=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const code=['identity','destinations','selection','season','data'].map(name=>fs.readFileSync(path.join(__dirname,'../src/'+name+'.js'),'utf8')).join('\n;\n');
const k=name=>'xmas-episodes-'+name+'-v1', W=k('watched'),O=k('off'),C=k('custom'),T=k('tonight'),S=k('sound'),B=k('bingo');
const F=k('favorites'),R=k('services'),H=k('offers');
const office='the-office-2-10',double='the-office-3-10',first='modern-family-1-10',show='the-office',day='2026-12-8';
const json=JSON.stringify,copy=o=>JSON.parse(json(o));
const item=(title='One',e=1)=>({title,eps:[{s:1,e,title:'Christmas',year:2025}]});
// Existing storage tests exercise resuming a saved card. Ordinary UI
// starts and explicit episode URLs are exercised separately below.
function app(values={},shared=null,blocked=false,returning=true,requested){
 const records=shared||new Map(Object.entries(values).map(([k,v])=>[k,json(v)]));
 const writes=[],events=[],listeners={},timers=new Map();
 let now=new Date(2026,11,8,14),timer=0;
 const state={records,writes,events,timers,fail:()=>false,blocked,draws:0,random:0,
  read:key=>records.has(key)?JSON.parse(records.get(key)):null,
  set:(key,value)=>records.set(key,json(value)),trigger:(type,e={})=>{for(const fn of listeners[type]||[])fn(e)},
  advance:(day,hour=0)=>{now=new Date(2026,11,day,hour)},
  count:key=>writes.filter(([k])=>k===key).length};
 function write(key,value){
  writes.push([key,value]);
  if(state.fail(key,value))throw Error('Quota');
  if(value===null)records.delete(key);else records.set(key,value);
 }
 const storage={
  getItem(key){if(state.blocked)throw Error('Disabled');return records.get(key)??null},
  setItem:write,removeItem:key=>write(key,null)
 };
 const win={
  localStorage:storage,addEventListener:(k,f)=>(listeners[k]??=[]).push(f),
  dispatchEvent:e=>events.push(e.detail.reason)
 };
 const context={
  window:win,document:win,CustomEvent:class{constructor(type,data){this.type=type;Object.assign(this,data)}},
  Set,URL,URLSearchParams,TextEncoder,Math:Object.assign(Object.create(Math),{random(){state.draws++;return state.random}}),
  Date:class extends Date{static now(){return +now}constructor(...args){super(...(args.length?args:[now]))}},
  setTimeout:(fn,ms)=>{timers.set(++timer,{fn,ms});return timer},clearTimeout:id=>timers.delete(id)
 };
 vm.runInNewContext(code,context);
 win.db.start(requested,returning);
 return {...Object.defineProperty(state,'db',{value:win.db,enumerable:true}),state};
}
test('Golden built-ins, ordered starter IDs, tropes, exact URLs, weighted lights and bonus copy',()=>{
 const {db,writes}=app();
 const golden={
  shows:db.shows.slice(0,9).map(({list,from,to,count,off,...show})=>show),starters:db.starters,tropes:db.tropes,
  links:db.all.slice(0,47).map(e=>db.baseLinks(e).map(l=>l.url).filter(url=>url!=='https://tv.apple.com/us/episode/seasons-greetings/umc.cmc.6w9uxxa2izw7f77edxhi339ry?showId=umc.cmc.6u71oc2i9xonb73wtftcd2lg6'))
 };
 assert.equal(crypto.createHash('sha256').update(json(golden)).digest('hex'),'5efa1a1d522711c78982d0e0dd332cef13fff29e8cb5fc1efde1554329b3071b');
 assert.equal(db.shows.length,13); assert.equal(db.all.length,90); assert.equal(db.all.reduce((n,e)=>n+e.n,0),92);
 assert.equal(db.all.filter(e=>db.baseLinks(e)[0].label.includes('Peacock')).length,13);
 assert.equal(db.all.filter(e=>db.baseLinks(e).some(l=>l.url.includes('/us/episode/'))).length,42);
 assert.equal(db.all.filter(e=>db.baseLinks(e)[0].label.includes('series')).length,5);
 assert.equal(db.baseLinks(db.all.find(e=>e.id==='raymond-6-12'))[0].url,'https://tv.apple.com/us/episode/seasons-greetings/umc.cmc.6w9uxxa2izw7f77edxhi339ry?showId=umc.cmc.6u71oc2i9xonb73wtftcd2lg6');
 assert.equal(db.shows.flatMap(s=>s.bonus).length,4);
 assert.equal(db.pick.id,office);assert.equal(db.previous,null);assert.deepEqual(writes.map(([k])=>k),[T,H]);
 for(const e of db.all){
  const links=db.baseLinks(e);
  assert.equal(links.at(-1).url,'https://www.justwatch.com/us/search?q='+encodeURIComponent(e.show.id==='christmas-classics'?e.title:e.show.title));
  assert.equal(links[0].label.includes('Part 1'),e.n===2);
 }
});
test('Initial restoration, explicit promotion, repeated intention, previous and persisted offer history',()=>{
 const {state:a,db}=app({[T]:{id:first,date:day}});
 assert.equal(db.pick.id,first);assert.equal(db.previous,null);assert.equal(a.writes.length,0);
 assert(!db.select(first));assert(!db.back());assert(!db.select('toString'));
 assert(db.select(double));assert.equal(db.previous.id,first);assert.equal(a.count(T),1);
 assert(db.back());assert.equal(db.pick.id,first);assert.equal(db.previous,null);assert.equal(a.count(T),2);
 a.random=.999999;assert(db.shake());assert(![first,double].includes(db.pick.id));
 assert.equal(a.draws,1);assert.equal(a.count(T),3);assert.equal(a.count(W),0);
 assert.deepEqual(a.events,['select','back','shake']);
 assert.equal(app({},a.records).db.previous.id,first);
});
test('Unknown, malformed, future, stale and inactive picks are replaced without overwriting corrupt data',()=>{
 for(const v of [{date:day,id:'constructor'},null,['id'],{date:'2027-1-1',id:first},{date:'2026-12-7',id:first},{date:day,id:first}]){
  const {db,writes}=app({[T]:v,[O]:['modern-family']});
  assert.equal(db.pick.id,office);assert.deepEqual(writes.map(([key])=>key),Array.isArray(v)?[]:[T,H]);
 }
});
test('Double episodes count twice, explicit undo, duplicate requests do not write, unknown IDs persist inert',()=>{
 const {db,state:a}=app({[W]:['a-retired-episode','__proto__','constructor',office,office]});
 const lit=()=>db.all.reduce((n,e)=>n+(db.watched(e.id)?e.n:0),0);
 assert.equal(lit(),1);assert.equal(db.watched('constructor'),false);assert(!db.mark('constructor',true));
 assert(db.mark(double,true));assert.equal(lit(),3);assert(!db.mark(double,true));assert.equal(a.count(W),1);
 assert(db.enable(show,false));assert.equal(lit(),0);assert(db.enable(show,true));assert.equal(lit(),3);
 assert(db.mark(double,false));assert.equal(lit(),1);assert.equal(a.count(W),2);
 assert.deepEqual(a.read(W),['a-retired-episode','__proto__','constructor',office]);
});
test('Off discards current, retains eligible previous and allows one-tap recovery with no random draw',()=>{
 const {db,state:a}=app();
 db.select(first);db.enable('modern-family',false);
 assert(db.pick);assert.notEqual(db.pick.show.id,'modern-family');assert.equal(a.read(T).id,db.pick.id);assert.equal(db.previous.id,office);
 assert(db.back());assert.equal(a.count(T),4);assert.equal(a.draws,1);assert.equal(db.pick.id,office);
 db.enable(show,false);assert.notEqual(db.pick.show.id,show);assert.notEqual(db.previous?.show.id,show);
});
test('Unwatched by default, reruns after completion, all off and singleton are no-ops',()=>{
 const all=app().db.all.map(e=>e.id);
 const {db,state:a}=app({[W]:all.filter(id=>id!==double)});
 assert.equal(db.pick.id,double);assert(!db.shake());assert.equal(db.pick.id,double);
 db.mark(double,true);assert(db.completed());assert.equal(db.pool().length,all.length);
 assert.equal(db.filters.reruns,false);assert(db.shake());assert.notEqual(db.pick.id,double);assert.equal(a.draws,1);
 db.setFilters({...db.filters,reruns:true});assert(db.shake());assert.equal(a.draws,2);
 for(const show of db.shows)db.enable(show.id,false);
 assert.equal(db.all.length,0);assert.equal(db.pick,null);assert(!db.shake());assert.equal(a.draws,2);
 assert.equal(db.add(item()),'');assert(db.pick.show.custom);assert(!db.shake());assert.equal(a.draws,2);
});
test('Two contexts merge edits even before receipt of storage events. Incoming events perform no writes',()=>{
 const {state:a}=app(),{state:b}=app({},a.records);
 a.db.mark(double,true);b.db.mark(first,true);assert.deepEqual(a.read(W),[double,first]);
 a.trigger('storage',{key:W});assert(a.db.watched(first));assert.equal(a.count(W),1);
 b.db.enable('monk',false);a.db.enable('coach',false);assert.deepEqual(a.read(O),['monk','coach']);
 b.db.select(first);a.trigger('storage',{key:T});assert.equal(a.db.pick.id,first);assert.equal(a.count(T),1);
});
test('Quota failure projects local state. Retry merges memberships but never overwrites a newer scalar',()=>{
 const {state:a,db}=app();
 a.fail=()=>true;db.mark(double,true);db.select(first);db.enable('psych',false);
 assert(db.warning);assert(db.watched(double));assert.equal(db.pick.id,first);
 a.set(W,[office]);a.set(O,['coach']);a.set(T,{date:day,id:double});a.fail=()=>false;
 db.retry();assert.equal(db.warning,'');assert.deepEqual(a.read(W),[office,double]);
 assert.deepEqual(a.read(O),['coach','psych']);assert.equal(db.pick.id,double);assert.equal(a.count(T),2);
});
test('Corrupt and inaccessible records are not overwritten. Read recovery retains pending marks',()=>{
 const {db,state:a}=app({[W]:[office,42],[C]:false,[O]:['constructor']});
 assert(db.warning);assert(db.watched(office));db.mark(double,true);db.add(item());
 assert.equal(a.writes.length,0);assert.deepEqual(a.read(W),[office,42]);
 const b=app({[W]:[first]},null,true).state;
 b.db.mark(office,true);assert.equal(b.writes.length,0);assert(b.db.warning);
 b.blocked=false;b.db.retry();assert.deepEqual(b.read(W),[first,office]);assert.equal(b.db.warning,'');
});
test('Local midnight expires the old pick once, preserves marks, a newly committed pick wins',()=>{
 const {state:a}=app();a.db.select(double);a.db.mark(double,true);a.advance(9);
 const scheduled=[...a.timers.values()][0];assert.equal(scheduled.ms,10*3600*1000+20);scheduled.fn();
 a.trigger('focus');a.trigger('pageshow');a.trigger('visibilitychange');
 assert(![office,double].includes(a.db.pick.id));assert.equal(a.db.previous.id,double);assert.equal(a.count(T),3);assert(a.db.watched(double));
 a.db.select(office);a.advance(10);a.set(T,{id:double,date:'2026-12-10'});a.trigger('pageshow');
 assert.equal(a.db.pick.id,double);assert.equal(a.count(T),4);
});
test('Custom validation, manual appends, same-title remake, capacity and exact limits',()=>{
 const {db,state:a}=app();
 assert(db.add(item('The Office')));assert(db.add(item('Bad',61)));assert(db.add(item('X'.repeat(81))));
 assert(db.add({...item(),id:'__proto__'}));assert(db.add({...item(),eps:Array(17).fill({})}));
 assert.equal(db.add(item('The Office (2001)')),'');assert(db.add(item('the office (2001)')));
 assert.equal(db.add(item('the OFFICE (2001)',2)),'');
 const c=db.shows.at(-1);assert.equal(c.count,2);assert.equal(db.baseLinks(c.list[1]).length,1);
 assert.equal(app({},a.records).db.shows.at(-1).count,2);
 for(let i=0;i<12;i++){
  const title=i?'Family '+i:'The Office (2001)';
  assert.equal(db.add({title,eps:Array.from({length:i?16:14},(_,j)=>item(title,j+(i?1:3)).eps[0])}),'');
 }
 assert.equal(db.all.length,282);assert.equal(db.all.reduce((n,e)=>n+e.n,0),284);
 assert(db.add(item('Over capacity')));assert(db.add(item('Family 1',17)));
});
test('Stale removal is rejected. A confirmed removal drops only its related records',()=>{
 const {db,state:a}=app();db.add(item());const c=db.shows.at(-1),ep=c.list[0];
 db.select(ep.id);db.mark(ep.id,true);const rev=db.revision;
 a.set(W,[ep.id,first]);assert(db.remove(c.id,rev));assert.equal(db.shows.length,14);
 assert.equal(db.remove(c.id,db.revision),'');assert.deepEqual(a.read(W),[first]);
 assert(db.pick&&!db.pick.show.custom);assert.equal(db.previous.id,office);assert.equal(db.shows.length,13);
});
test('Partial custom removal rolls back until every affected record matches',()=>{
 const {state:a,db}=app();db.add(item());const c=db.shows.at(-1),ep=c.list[0];
 db.mark(ep.id,true);db.enable(c.id,false);const before=[...a.records];
 a.fail=k=>k===C;assert(db.remove(c.id));assert.deepEqual([...a.records],before);
 assert.equal(db.shows.length,14);assert(db.watched(ep.id));assert.equal(db.warning,'');
});
test('Failed rollback names damaged keys, blocks destructive changes and exposes a recovery backup',()=>{
 const {state:a,db}=app();db.add(item());const c=db.shows.at(-1),ep=c.list[0];db.mark(ep.id,true);
 a.fail=k=>k===C||k===W&&a.count(W)>2;assert(db.remove(c.id));assert.match(db.warning,/watched/);
 a.fail=()=>false;assert(db.reset());assert.deepEqual(JSON.parse(db.backup()).records[W],[ep.id]);
});
test('Backup contains exactly six approved keys. Restore validates every record before writing, expires a past pick and preserves unknown history',()=>{
 const {state:a,db}=app({other:'private',[W]:[double,'retired-ep'],[S]:false,[B]:{c:Array.from({length:16},(_,i)=>i),m:[0,1,2,3],won:true}});
 db.add(item());db.select(first);const body=db.backup(),backup=JSON.parse(body);
 assert.deepEqual(Object.keys(backup.records).sort(),[C,W,O,T,S,B].sort());
 assert.equal(db.inspectBackup(body).watched,2);
 assert.equal(db.reset(),'');assert.deepEqual(a.read(W),['retired-ep']);
 const n=a.writes.length;
 for(const bad of ['{','x'.repeat(1048577),json({...backup,version:2}),json({...backup,records:{...backup.records,other:1}}),
  json({...backup,records:{...backup.records,[B]:{c:[],m:[],won:false}}}),json({...backup,records:{...backup.records,[T]:{date:day,id:'bad'}}})]){
   assert(db.restore(bad));assert.equal(a.writes.length,n);
 }
 a.advance(9);db.refresh();assert.equal(db.restore(body),'');
 assert.equal(a.read(T).date,'2026-12-9');assert.equal(a.read(T).id,db.pick.id);assert.deepEqual(a.read(W),[double,'retired-ep']);assert.equal(a.read('other'),'private');
});
test('Pending custom addition rebases alongside another tab. Only saved episodes receive persistent marks',()=>{
 const {db,state:a}=app(),other=app({},a.records).db;
 a.fail=k=>k===C;assert.equal(db.add(item('North')),'');const n=db.shows.at(-1);
 db.mark(n.list[0].id,true);assert.equal(a.count(W),0);
 other.add(item('South'));a.trigger('storage',{key:C});
 assert(db.warning);assert.equal(db.shows.length,15);
 a.fail=()=>false;db.retry();assert.equal(db.warning,'');
 assert.deepEqual(a.read(C).map(s=>s.title),['South','North']);assert.deepEqual(a.read(W),[n.list[0].id]);
});
test('Retired off IDs and watched rows cannot be revived through a new custom record',()=>{
 const {db}=app({[W]:['c-hello-1-1'],[O]:['c-hello']});
 assert(db.add({...item('Hello'),id:'c-hello'}));assert.equal(db.add(item('Hello')),'');
 const sh=db.shows.at(-1);assert.notEqual(sh.id,'c-hello');assert(!sh.off);assert(!db.watched(sh.list[0].id));
});
test('Queued progress, eligibility and pick for a deleted custom show must not transfer to a new show with the same ID',()=>{
 const {state:a,db}=app();db.add(item());
 const c=db.shows.at(-1),id=c.list[0].id;
 const other=app({},a.records).db;
 a.fail=()=>true;
 db.select(id);db.mark(id,true);db.enable(c.id,false);
 assert.equal(other.remove(c.id),'');
 a.fail=()=>false;db.retry();
 assert.equal(a.read(W)?.includes(id)??false,false);
 assert.equal(a.read(O)?.includes(c.id)??false,false);
 assert.equal(a.read(T)?.id===id,false);
 assert.equal(db.warning,'');
});
test('A queued custom pick expires if its show is removed remotely while a save is pending',()=>{
 const {state:a,db}=app();db.add(item());
 const c=db.shows.at(-1),id=c.list[0].id;
 const other=app({},a.records).db;
 a.fail=()=>true;db.select(id);
 assert.equal(other.remove(c.id),'');
 a.fail=()=>false;db.retry();
 assert.equal(a.read(T)?.id===id,false);
 assert(db.pick&&!db.pick.show.custom);assert.equal(db.warning,'');
});
test('Queued additions can merge separate simultaneous additions, then save the dependent pick and mark',()=>{
 const {state:a,db}=app(),other=app({},a.records).db;
 a.fail=k=>k===C;db.add(item());const id=db.shows.at(-1).list[0].id;
 db.select(id);db.mark(id,true);
 assert.equal(a.count(T),1);assert.equal(a.count(W),0);
 other.add(item('Another'));
 a.fail=()=>false;db.retry();
 assert.equal(a.read(C).length,2);assert.equal(a.read(T).id,id);assert.deepEqual(a.read(W),[id]);
 assert.equal(db.warning,'');
});
test('Episode evidence matches built-in shelf entries while distinguishing remakes and year-qualified additions',()=>{
 const {db}=app();
 const ep=db.pick;
 assert.equal(db.matchShow('The Office',2005,[ep]).title,'The Office');
 assert.equal(db.matchShow('The Office',2001,[ep]),undefined);
 db.add(item('Sample (1993)'));
 assert.equal(db.matchShow('Sample',1993,[]).title,'Sample (1993)');
});

test('Production shake offers each eligible row once per pass through reloads, midnight and exhaustion',()=>{
 for(const progress of ['none','some','all']){
  const rows=app().db.all;
  const marks=rows.filter((_,i)=>progress==='all'||progress==='some'&&i%3===0).map(e=>e.id);
  let a=app({[W]:marks,[k('filters')]:{services:[],kids:false,quick:false,reruns:true}}).state;
  const seen=new Set([a.db.pick.id]);
  assert.equal(a.db.links(a.db.pick)[0].level,1);
  for(let i=1;i<rows.length;i++){
   const old=a.db.pick.id;
   if(i===19){a.advance(9);a.trigger('focus')}
   else assert(a.db.shake());
   assert.equal(a.db.previous.id,old);
   const id=a.db.pick.id;
   assert(!seen.has(id),'repeat '+id);
   if(i<rows.length-marks.length)assert(!a.db.watched(id));
   seen.add(id);
   if(i<19&&i%4===0){
    a=app({},a.records).state;
    assert.equal(a.db.pick.id,id);assert.equal(a.db.previous.id,old);
    assert.equal(a.writes.length,0);assert.equal(a.draws,0);
   }
  }
  const last=a.db.pick.id;
  assert(a.db.shake());assert.notEqual(a.db.pick.id,last);assert.equal(a.db.previous.id,last);
  assert.deepEqual(a.read(H).ids,[a.db.pick.id]);
  assert.deepEqual(a.read(W),copy(marks));
 }
});
test('Two choices alternate across pass boundaries. Explicit Previous and manual picks preserve remaining offers',()=>{
 const {state:a,db}=app();
 assert(db.shake());const second=db.pick.id;
 const b=app({},a.records);
 assert(b.db.back());assert.equal(b.db.pick.id,office);
 assert(b.db.shake());assert(![office,second].includes(b.db.pick.id));
 assert(b.db.select(second));assert(b.db.shake());assert.equal(b.state.read(H).ids.length,4);
 const two=app({[O]:db.shows.map(s=>s.id)});
 assert.equal(two.db.pick,null);assert(!two.db.shake());
 assert.equal(two.db.add({title:'Duo',eps:[{s:1,e:1,title:'One'},{s:1,e:2,title:'Two'}]}),'');
 for(let i=0;i<10;i++){
   const old=two.db.pick;assert(two.db.shake());assert.notEqual(two.db.pick.id,old.id);
 }
});
test('Preferences are ordered, validated, independent across tabs, and browser-local through restore',()=>{
 const {state:a,db}=app(),{state:b}=app({},a.records);
 const before=db.backup();
 assert(!db.setServices(['apple']));assert(!db.setServices('peacock'));
 assert(!db.favorite('constructor',true));assert(!db.favorite(show,'yes'));
 assert(db.setServices(['paramount','peacock','paramount','hulu','netflix']));
 assert(b.db.favorite('monk',true));assert(db.favorite('psych',true));
 a.trigger('storage',{key:F});b.trigger('storage',{key:R});
 assert.deepEqual(copy(b.db.services),['paramount','peacock','hulu','netflix']);
 assert.deepEqual(copy(b.db.favorites),['monk','psych']);
 db.services.pop();db.favorites.pop();
 assert.equal(db.services.length,4);assert.equal(db.favorites.length,2);
 assert.equal(db.backup(),before);assert.equal(db.restore(before),'');
 assert.equal(db.services.length,4);assert.equal(db.favorites.length,2);
 assert(a.events.includes('preferences'));assert.equal(a.count(R),1);assert.equal(b.count(R),0);
});
test('New offers favor preferred destinations and favorite shows while keeping active picks and truthful links',()=>{
 const a=app({[R]:['peacock'],[F]:['modern-family']});
 assert.equal(a.db.pick.show.id,'modern-family');
 const route=a.db.links(a.db.pick)[0];
 assert.equal(route.level,1);assert(route.preferred&&route.verified);
 const old=a.db.pick.id;
 assert(a.db.setServices([]));assert.equal(a.db.pick.id,old);
 assert(a.db.favorite('modern-family',false));assert(a.db.favorite('psych',true));
 assert(a.db.shake());assert.equal(a.db.pick.show.id,'psych');
 const pair=a.db.all.find(e=>e.id===double);
 assert.equal(pair.parts.length,2);assert.equal(a.db.links(pair,2)[0].part,2);
 assert.notEqual(a.db.links(pair,1)[0].url,a.db.links(pair,2)[0].url);
 assert.equal(a.db.links({id:'unknown'}).length,0);
});
test('Pending preferences merge independently and deleted custom IDs lose favorites and offers',()=>{
 const {state:a,db}=app();
 assert.equal(db.add(item()),'');const custom=db.shows.at(-1);
 a.fail=k=>k===F||k===R;
 assert(db.favorite(custom.id,true));assert(db.setServices(['peacock']));assert(db.warning);
 a.set(F,['psych']);a.set(R,['netflix']);a.fail=()=>false;db.retry();
 assert.deepEqual(copy(db.favorites),['psych',custom.id]);assert.deepEqual(copy(db.services),['netflix']);
 assert(db.select(custom.list[0].id));assert.equal(db.remove(custom.id),'');
 assert.deepEqual(a.read(F),['psych']);assert(!a.read(H).ids.includes(custom.list[0].id));
 assert(!db.pick.show.custom);assert.equal(db.warning,'');
});
test('Inaccessible storage still supports a local pass, marks, Undo and service preferences',()=>{
 const {state:a,db}=app({},null,true);
 const id=db.pick.id;
 db.mark(id,true);assert.equal(db.pick.id,id);db.mark(id,false);assert.equal(db.pick.id,id);
 db.setServices(['peacock']);assert.deepEqual(copy(db.services),['peacock']);
 const ids=new Set([id]);
 for(let i=1;i<db.all.length;i++){assert(db.shake());assert(!ids.has(db.pick.id));ids.add(db.pick.id)}
 assert.equal(a.writes.length,0);assert(db.warning);
});
test('Previous walks A, B, C backwards across reloads without reopening rejected choices',()=>{
 const a=app().state, start=a.db.pick.id;
 assert(a.db.shake());const second=a.db.pick.id;
 assert(a.db.shake());const third=a.db.pick.id;
 const b=app({},a.records).state;
 assert(b.db.back());assert.equal(b.db.pick.id,second);
 assert(b.db.back());assert.equal(b.db.pick.id,start);
 assert(!b.db.back());assert.equal(b.draws,0);
 assert(b.db.shake());assert(![start,second,third].includes(b.db.pick.id));
 assert.equal(b.read(H).ids.length,4);
});
test('Dismiss a sheet result without changing tonight, the Previous stack, progress or the rest of the pass',()=>{
 const control=app().db;
 assert(control.shake());assert.equal(control.pick.id,first);
 const a=app().state;
 assert(a.db.dismiss(first));assert(!a.db.dismiss(first));assert(!a.db.dismiss(office));
 assert(!a.db.dismiss('not-an-episode'));assert.equal(a.draws,1);assert.equal(a.count(W),0);
 assert.equal(a.count(T),1);assert.equal(a.db.pick.id,office);assert.equal(a.db.previous,null);
 const b=app({},a.records).state,seen=new Set([office,first]);
 for(let i=0;i<88;i++){
  assert(b.db.shake());assert(!seen.has(b.db.pick.id));seen.add(b.db.pick.id);
 }
 assert.equal(seen.size,90);assert.equal(b.draws,88);
 const c=app().state;
 assert(c.db.select(double));assert(c.db.dismiss(first));
 const d=app({},c.records).db;
 assert.equal(d.pick.id,double);assert.equal(d.previous.id,office);
 assert(d.back());assert.equal(d.pick.id,office);assert.equal(d.previous,null);
});
test('Disabled choices stay outside the pass. Dismissing the final option allows a new pass',()=>{
 const {db,state:a}=app();
 db.enable('monk',false);
 assert(!db.dismiss('monk-4-9'));assert(!a.read(H).ids.includes('monk-4-9'));
 for(const e of db.all)if(e.id!==office&&e.id!==first)assert(db.dismiss(e.id));
 assert(db.dismiss(first));assert.equal(a.read(H).ids.length,db.all.length);
 assert(db.shake());assert(![office,first].includes(db.pick.id));
 assert.deepEqual(a.read(H).ids,[db.pick.id]);assert.equal(db.previous.id,office);
 const two=app({[O]:db.shows.map(s=>s.id)}).db;
 assert(!two.dismiss(first));
 assert.equal(two.add({title:'Pair',eps:[{s:1,e:1,title:'One'},{s:1,e:2,title:'Two'}]}),'');
 const alternative=two.all.find(e=>e!==two.pick);
 assert(two.dismiss(alternative.id));assert(two.shake());assert.equal(two.pick.id,alternative.id);
});
test('A preferred service respects the last two shows across reloads',()=>{
 const a=app({[R]:['netflix'],[O]:['the-west-wing','christmas-classics']}).state;
 assert.equal(a.db.pick.show.id,'seinfeld');assert(a.db.links(a.db.pick)[0].preferred);
 assert(a.db.shake());assert.notEqual(a.db.pick.show.id,'seinfeld');
 const b=app({},a.records).db;
 assert(b.shake());assert.notEqual(b.pick.show.id,'seinfeld');
 assert(b.shake());assert.equal(b.pick.show.id,'seinfeld');
 for(const services of [[],['peacock']]){
  const {db}=app({[R]:services});
  const opener=db.pick;assert(db.shake());assert.notEqual(db.pick.show.id,opener.show.id);
  if(services.length)assert(db.links(db.pick)[0].preferred);
 }
});

test('Doctor Who and every other shelf stay spaced across two full passes, a reload and a new day',()=>{
 let a=app({[F]:['doctor-who']}).state;
 const history=[],size=a.db.pool().length;
 let seed=20261212;
 for(let pass=0;pass<2;pass++){
  const seen=new Set();
  for(let i=0;i<size;i++){
   a.random=((seed=Math.imul(seed,1664525)+1013904223)>>>0)/2**32;
   if(pass===0&&i===20){a.advance(9);a.trigger('focus')}
   else if(pass||i)assert(a.db.shake());
   const ep=a.db.pick;
   assert(!seen.has(ep.id),ep.id);
   assert(!history.slice(-2).includes(ep.show.id),ep.show.id);
   seen.add(ep.id);
   history.push(ep.show.id);
   if(pass===0&&i===10){
    a=app({},a.records).state;
    assert.equal(a.db.pick.id,ep.id);assert.equal(a.draws,0);
   }
  }
  assert.equal(seen.size,size);
  assert.equal([...seen].filter(id=>id.startsWith('doctor-who-')).length,15);
 }
});

test('Permanent original and extended light order, complete sourced cards and exact installment labels',()=>{
 const {db}=app();
 const notes=require('../docs/playback/episodes.json').episodes;
 const entries=db.all.flatMap(e=>(e.parts.length?e.parts:[e]).map((item,i)=>({
  id:e.id,part:i+1,hook:item.hook,runtime:item.runtime,vibes:copy(item.vibes)
 })));
 assert.equal(entries.length,92);assert.equal(notes.length,92);
 assert.equal(new Set(entries.map(e=>e.hook)).size,92);
 const positions=entries.map(e=>e.id+'#'+e.part);
 assert.equal(crypto.createHash('sha256').update(positions.slice(0,86).join(',')).digest('hex'),'54d941c4ed9224ee804ee9bed4ccb0620bad6b0ca44e1c4f2012f834424c0db8');
 const signature=positions.slice(0,49).join(',');
 assert.equal(crypto.createHash('sha256').update(signature).digest('hex'),'9ff6b56abf626cdcf671b958f320b5efc2a3b4102e6dd8a62cf37dd1662ff094');
 for(const [bit,item] of entries.entries()){
  const {id,part,hook,runtime,vibes,source}=notes[bit];
  assert.equal(notes[bit].bit,bit);assert.match(source,/^https:\/\//);
  assert.deepEqual(item,{id,part,hook,runtime,vibes});
  assert(Number.isInteger(runtime)&&runtime>0);
  assert(hook.length>=75&&hook.length<=110&&hook===hook.trim()&&!/[\r\n]/.test(hook),hook);
  assert(hook.split(/\s+/).length<=18&&/^[^?!\.]+[.!?]$/.test(hook),hook);
  assert(!/^(in this christmas episode|the gang celebrates)/i.test(hook),hook);
  assert([2,3].includes(vibes.length)&&new Set(vibes).size===vibes.length);
  assert(vibes.every(v=>['90s/00s Nostalgia','Animated','Cozy & Heartfelt','Drama','Family Friction',
    'Kid-Friendly','Mystery','Offbeat Comedy','Sci-Fi','Workplace Chaos'].includes(v)));
 }
});

test('Subscription constraints override a different preference, preserve every alternative, and persist',()=>{
 for(const [service,n] of Object.entries({peacock:18,hulu:14,netflix:13,paramount:12,prime:9,disney:12,max:0,appletvplus:2})){
  const {state:a,db}=app({[R]:['peacock','hulu']});
  const original=db.all.map(e=>db.links(e).map(l=>l.url).sort());
  assert(db.setFilters({...db.filters,services:[service]}));
  assert.equal(db.pool().length,n);
  const b=app({},a.records).db;
  assert.deepEqual(copy(b.services),['peacock','hulu']);
  assert.deepEqual(copy(b.filters.services),[service]);
  const seen=new Set();
  for(let i=0;i<n;i++){
   if(i)assert(b.shake());
   assert(!seen.has(b.pick.id));seen.add(b.pick.id);
   const link=b.links(b.pick)[0];
   assert.equal(link.provider,service);assert.equal(link.access,'subscription');
   assert(link.verified&&link.level<=3);
  }
  if(!n)assert(!b.shake());
  assert.deepEqual(copy(b.all.map(e=>b.links(e).map(l=>l.url).sort())),copy(original));
  assert(b.setFilters());assert.equal(b.pool().length,90);
 }
});
test('No automatic reruns through exhaustion, persisted filters, empty filters, manual history and reset',()=>{
 const {db,state:a}=app();
 assert(db.setFilters({...db.filters,services:['netflix'],quick:true}));
 assert.equal(db.pool().length,6);
 const first=db.pick;
 assert(db.mark(first.id,true));assert.equal(db.pool().length,5);
 assert(db.shake());assert(db.back());assert.equal(db.pick,first);
 for(let i=0;i<15;i++){assert(db.shake());assert(!db.watched(db.pick.id));assert.equal(db.pick.show.id,'seinfeld')}
 for(const e of db.pool())db.mark(e.id,true);
 assert(!db.shake());assert(!app({},a.records).db.shake());
 assert(db.setFilters({...db.filters,reruns:true}));assert.equal(db.pool().length,6);
 assert(db.shake());assert(db.watched(db.pick.id));
 assert(db.setFilters());assert.equal(db.pool().length,84);
 assert(db.setFilters({...db.filters,kids:true}));assert(db.pool().length>0);
 assert(db.pool().every(e=>e.vibes.includes('Kid-Friendly')));
 assert(db.setFilters({...db.filters,services:['netflix']}));
 assert.deepEqual(copy(db.pool().map(e=>e.id)),['christmas-classics-shaun-flight']);
 assert(db.setFilters({...db.filters,quick:true}));assert(!db.shake());
 assert(!db.setFilters({...db.filters,services:['apple']}));assert(!db.setFilters({kids:'on'}));
 assert.equal(db.add(item()),'');assert.equal(db.pool().length,0);
 db.setFilters();assert(db.pool().some(e=>e.show.custom));
 db.setFilters({...db.filters,quick:true});assert(!db.pool().some(e=>e.show.custom));
});
test('One light per part, legacy completed IDs, partial backups, undo and symmetric out-of-order completion',()=>{
 for(const firstPart of [1,2]){
  const {db,state:a}=app();
  assert(db.mark(double,true,firstPart));assert(!db.watched(double));
  assert.equal(db.lightBits().size,1);assert.equal(db.inspectBackup(db.backup()).watched,1);
  const b=app().db;assert.equal(b.restore(db.backup()),'');
  assert(b.partWatched(double,firstPart));assert.equal(b.nextPart(b.all.find(e=>e.id===double)),3-firstPart);
  assert(db.mark(double,true,3-firstPart));
  assert.deepEqual(a.read(W),[double]);assert.equal(db.lightBits().size,2);
  assert(db.mark(double,false,firstPart));assert.equal(db.lightBits().size,1);
  assert(db.partWatched(double,3-firstPart));
  assert.equal(db.reset(),'');assert.deepEqual(a.read(W),[]);
 }
});
test('Retry composes complementary parts after a quota failure in one tab',()=>{
 const {db,state:a}=app(),b=app({},a.records).db;
 a.fail=k=>k===W;db.mark(double,true,1);
 assert(db.warning);assert(b.mark(double,true,2));a.fail=()=>false;db.retry();
 assert.equal(db.lightBits().size,2);assert(db.watched(double));
 assert(!db.pool().some(e=>e.id===double));
 assert.deepEqual(a.read(W),[double]);
});
test('Retry of a single-part undo preserves a different tab’s undo of the other half',()=>{
 const {db,state:a}=app({[W]:[double,'retired']}),b=app({},a.records).db;
 a.fail=k=>k===W;db.mark(double,false,1);
 assert(db.warning);assert(b.mark(double,false,2));a.fail=()=>false;db.retry();
 assert.equal(db.lightBits().size,0);assert(!db.watched(double));
 assert.deepEqual(a.read(W),['retired']);
});
test('The 49-bit Base64URL codec is canonical and independent of field ordering',()=>{
 const context={window:{},atob,btoa};
 vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../src/season.js'),'utf8'),context);
 const {decode,encode}=context.window.season;
 assert.equal(encode(new Set(),49),'AAAAAAAAAA');
 for(let bit=0;bit<49;bit++){
  const token=encode(new Set([bit]),49);
  const bytes=Buffer.alloc(7);bytes[bit>>3]=1<<(bit%8);
  assert.equal(token,bytes.toString('base64url'));
  assert.deepEqual([...decode(token)],[bit]);
 }
 const all=Array.from({length:49},(_,i)=>i);
 assert.deepEqual([...decode(encode(new Set(all),49))],all);
 for(const bad of [null,'','123','AAAAAAAAAB','AAAAAAAAAg','__________','+//*AA0A==','AAAAAAAAAAA','AAAAAAAAAA==']){
  assert.equal(decode(bad),null);
 }
});

test('Custom titles from before expansion keep their own IDs, backups and marks without duplicate draws',()=>{
 const custom=['Glee','Doctor Who','Christmas Classics'].map((title,i)=>({
   id:'c-local-'+i,title,hue:'#184632',motif:'tree',eps:[{
     title:['A Very Glee Christmas','The Christmas Invasion','A Charlie Brown Christmas'][i],
     s:i?1:2,e:i?1:10,year:[2010,2005,1965][i],line:'Our own note',pair:'Eggnog'
   }]
 }))
 const old='c-local-0-2-10'
 const {db}=app({[C]:custom,[W]:[old],[T]:{date:day,id:old}})
 assert.equal(db.pick.id,old);assert.equal(db.warning,'')
 assert(db.watched(old));assert(!db.watched('glee-2-10'))
 assert(!db.pool().some(e=>e.show.custom||e.id==='glee-2-10'))
 assert.equal(db.pool().length,89)
 assert.equal(db.pool({...db.filters,reruns:true}).length,90)
 const backup=db.backup(),restored=app().db
 assert.equal(restored.restore(backup),'');assert.equal(restored.backup(),backup)
 assert.equal(restored.pick.line,'Our own note')
 assert(restored.enable('doctor-who',false))
 assert(restored.pool().some(e=>e.id==='c-local-1-1-1'))
})

test('Extended lights are append-only and old snapshots only cover their original positions',()=>{
 const {db}=app()
 const context={window:{},atob,btoa}
 vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../src/season.js'),'utf8'),context)
 const {encode,unpack,lights}=context.window.season
 for(const {bit,id} of lights){
  const one=new Set([bit]),v2=unpack(encode(one))
  assert.equal(v2.count,92);assert.deepEqual([...v2.bits],[bit])
  assert.equal(db.applyLights(one,'replace'),'')
  assert.deepEqual([...db.lightBits()],[bit],id)
  assert.equal(db.applyLights(new Set(),'replace',db.revision,49),'')
  assert.deepEqual([...db.lightBits()],bit<49?[]:[bit])
 }
 const old86=unpack(encode(new Set([0,49,85]),86))
 assert.equal(old86.count,86)
 assert.equal(db.applyLights(new Set([3,86,91]),'replace'),'')
 assert.equal(db.applyLights(new Set(old86.bits),'replace',db.revision,old86.count),'')
 assert.deepEqual([...db.lightBits()],[0,49,85,86,91])
 assert(db.applyLights(new Set([49]),'replace',db.revision,49))
 for(const invalid of ['v2.49.AAAAAAAAAA','v2.0.','v2.93.AAAAAAAAAAAAAAAA','v2.86.______________8','v2.086.AAAAAAAAAAAAAAA','v2.86.AAAAAAAAAAAAAAB'])assert.equal(unpack(invalid),null)
})

test('Vibes match any selected tag, then intersect with services and unwatched picks across refills',()=>{
 const {db,state}=app();
 const vibes=['Mystery','Workplace Chaos'];
 const services=['peacock'];
 const streamable=db.pool({...db.filters,services});
 const expected=streamable.filter(e=>e.vibes.some(tag=>vibes.includes(tag)));
 assert(expected.some(e=>e.vibes.includes('Mystery')&&!e.vibes.includes('Workplace Chaos')));
 assert(expected.some(e=>!e.vibes.includes('Mystery')&&e.vibes.includes('Workplace Chaos')));
 assert(expected.length<streamable.length);
 assert(expected.length<db.pool({...db.filters,vibes}).length);
 assert(db.setFilters({...db.filters,services,vibes}));
 assert.deepEqual(db.pool(),expected);
 const removed=db.pick.id;
 assert(db.mark(removed,true));
 const allowed=new Set(expected.map(e=>e.id));
 allowed.delete(removed);
 for(let i=0;i<allowed.size*3;i++){
  assert(db.shake());
  assert(allowed.has(db.pick.id));
 }
 const restored=app({},state.records).db;
 assert.deepEqual(copy(restored.filters.vibes),vibes);
 assert.equal(restored.pool().length,allowed.size);
 assert(restored.pool().every(ep=>allowed.has(ep.id)));
 assert(restored.setFilters({...restored.filters,reruns:true}));
 assert(restored.pool().some(e=>e.id===removed));
});

test('Filters accept older saves, reject unknown tags, skip untagged imports and recover from zero matches',()=>{
 const old={services:['netflix'],kids:false,quick:true,reruns:false};
 const {db}=app({[k('filters')]:old});
 assert.deepEqual(copy(db.filters),{...old,vibes:[]});
 assert(!db.setFilters({...old,vibes:['invalid']}));
 assert(!db.setFilters({...old,vibes:'Sci-Fi'}));
 assert(db.setFilters({...old,vibes:['Sci-Fi','Sci-Fi']}));
 assert.deepEqual(copy(db.filters.vibes),['Sci-Fi']);
 assert.equal(db.pool().length,0);
 assert(!db.shake());
 assert(db.setFilters());
 assert(db.pool().includes(db.pick));
 assert.equal(db.add(item()),'');
 assert(db.setFilters({...db.filters,vibes:['Animated']}));
 assert(db.pool().length>0&&db.pool().every(ep=>!ep.show.custom&&ep.vibes.includes('Animated')));
});

test('Vibes track the next unwatched installment of a two-part story',()=>{
 const {db}=app(),id='the-office-7-11';
 const matches=tag=>db.pool({...db.filters,vibes:[tag]}).some(ep=>ep.id===id);
 assert(matches('Cozy & Heartfelt')&&!matches('Offbeat Comedy'));
 assert(db.mark(id,true,1));
 assert(!matches('Cozy & Heartfelt')&&matches('Offbeat Comedy'));
 assert(db.mark(id,false,1));
 assert(matches('Cozy & Heartfelt')&&!matches('Offbeat Comedy'));
});

test('Ordinary startup continues the pass without making a Previous entry and respects links',()=>{
 const {state:a,db}=app({[W]:[office]},null,false,false);
 assert(!db.watched(db.pick.id));assert.equal(db.previous,null);
 const seen=new Set([db.pick.id]), recent=[db.pick.show.id];
 for(let i=0;i<12;i++){
  const {db:b}=app({},a.records,false,false);
  assert(!b.watched(b.pick.id));assert(!seen.has(b.pick.id));assert.equal(b.previous,null);
  assert(!recent.slice(-2).includes(b.pick.show.id));
  seen.add(b.pick.id);recent.push(b.pick.show.id);
  const first=b.pick;assert(b.shake());assert.equal(b.previous.id,first.id);
  assert(!seen.has(b.pick.id));assert(!recent.slice(-2).includes(b.pick.show.id));
  seen.add(b.pick.id);recent.push(b.pick.show.id);
 }
 const linked=app({},a.records,false,false,office);
 assert.equal(linked.db.pick.id,office);assert.equal(linked.db.previous,null);
 assert.equal(linked.state.draws,0);assert.deepEqual(a.read(W),[office]);
});
