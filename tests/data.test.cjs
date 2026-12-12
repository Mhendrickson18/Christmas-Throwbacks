// Run with node --test tests/data.test.cjs. Deterministic localStorage and
// calendar fixtures in Node VM contexts. These are not physical-device tests.
const {test}=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const code=fs.readFileSync(path.join(__dirname,'../src/data.js'),'utf8');
const k=name=>'xmas-episodes-'+name+'-v1', W=k('watched'),O=k('off'),C=k('custom'),T=k('tonight'),S=k('sound'),B=k('bingo');
const office='the-office-2-10',double='the-office-3-10',first='modern-family-1-10',show='the-office',day='2026-12-8';
const json=JSON.stringify,copy=o=>JSON.parse(json(o));
const item=(title='One',e=1)=>({title,eps:[{s:1,e,title:'Christmas',year:2025}]});
function app(values={},shared=null,blocked=false){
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
  TextEncoder,Math:Object.assign(Object.create(Math),{random(){state.draws++;return state.random}}),
  Date:class extends Date{constructor(...args){super(...(args.length?args:[now]))}},
  setTimeout:(fn,ms)=>{timers.set(++timer,{fn,ms});return timer},clearTimeout:id=>timers.delete(id)
 };
 vm.runInNewContext(code,context);
 return {...Object.defineProperty(state,'db',{value:win.db,enumerable:true}),state};
}
test('Golden built-ins, ordered starter IDs, tropes, exact URLs, weighted lights and bonus copy',()=>{
 const {db,writes}=app();
 const golden={
  shows:db.shows.map(({list,from,to,count,off,...show})=>show),starters:db.starters,tropes:db.tropes,
  links:db.all.map(e=>db.links(e).map(l=>l.url).filter(url=>url!=='https://tv.apple.com/us/episode/seasons-greetings/umc.cmc.6w9uxxa2izw7f77edxhi339ry?showId=umc.cmc.6u71oc2i9xonb73wtftcd2lg6'))
 };
 assert.equal(crypto.createHash('sha256').update(json(golden)).digest('hex'),'5efa1a1d522711c78982d0e0dd332cef13fff29e8cb5fc1efde1554329b3071b');
 assert.equal(db.shows.length,9); assert.equal(db.all.length,47); assert.equal(db.all.reduce((n,e)=>n+e.n,0),49);
 assert.equal(db.all.filter(e=>db.links(e)[0].label.includes('Peacock')).length,13);
 assert.equal(db.all.filter(e=>db.links(e).some(l=>l.url.includes('/us/episode/'))).length,42);
 assert.equal(db.all.filter(e=>db.links(e)[0].label.includes('series')).length,5);
 assert.equal(db.links(db.all.find(e=>e.id==='raymond-6-12'))[0].url,'https://tv.apple.com/us/episode/seasons-greetings/umc.cmc.6w9uxxa2izw7f77edxhi339ry?showId=umc.cmc.6u71oc2i9xonb73wtftcd2lg6');
 assert.equal(db.shows.flatMap(s=>s.bonus).length,4);
 assert.equal(db.pick.id,office);assert.equal(db.previous,null);assert.deepEqual(writes,[]);
 for(const e of db.all){
  const links=db.links(e);
  assert.equal(links.at(-1).url,'https://www.justwatch.com/us/search?q='+encodeURIComponent(e.show.title));
  assert.equal(links[0].label.includes('Part 1'),e.n===2);
 }
});
test('Initial restoration, explicit promotion, repeated intention, previous and equal-weight row drawing',()=>{
 const {state:a,db}=app({[T]:{id:first,date:day}});
 assert.equal(db.pick.id,first);assert.equal(db.previous,null);assert.equal(a.writes.length,0);
 assert(!db.select(first));assert(!db.back());assert(!db.select('toString'));
 assert(db.select(double));assert.equal(db.previous.id,first);assert.equal(a.count(T),1);
 assert(db.back());assert.equal(db.pick.id,first);assert.equal(db.previous.id,double);assert.equal(a.count(T),2);
 a.random=.999999;assert(db.shake());assert.equal(db.pick.id,db.all.at(-1).id);
 assert.equal(a.draws,1);assert.equal(a.count(T),3);assert.equal(a.count(W),0);
 assert.deepEqual(a.events,['select','back','shake']);
 assert.equal(app({},a.records).db.previous,null);
});
test('Unknown, malformed, future, stale and inactive picks do not play or save',()=>{
 for(const v of [{date:day,id:'constructor'},null,['id'],{date:'2027-1-1',id:first},{date:'2026-12-7',id:first},{date:day,id:first}]){
  const {db,writes}=app({[T]:v,[O]:['modern-family']});
  assert.equal(db.pick.id,office);assert.equal(writes.length,0);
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
 assert.equal(db.pick,null);assert.equal(a.read(T),null);assert.equal(db.previous.id,office);
 assert(db.back());assert.equal(a.count(T),3);assert.equal(a.draws,0);assert.equal(db.pick.id,office);
 db.enable(show,false);assert.equal(db.previous,null);assert(!db.back());
});
test('Unwatched alternatives preferred, all watched allows reruns, all off and singleton are no-ops',()=>{
 const all=app().db.all.map(e=>e.id);
 const {db,state:a}=app({[W]:all.filter(id=>id!==double)});
 db.shake();assert.equal(db.pick.id,double);db.shake();assert.notEqual(db.pick.id,double);
 db.mark(double,true);assert(db.shake());assert.equal(a.draws,3);
 for(const show of db.shows)db.enable(show.id,false);
 assert.equal(db.all.length,0);assert.equal(db.pick,null);assert(!db.shake());assert.equal(a.draws,3);
 assert.equal(db.add(item()),'');assert(db.shake());assert.equal(a.draws,4);assert(!db.shake());assert.equal(a.draws,4);
});
test('Two contexts merge edits even before receipt of storage events. Incoming events perform no writes',()=>{
 const {state:a}=app(),{state:b}=app({},a.records);
 a.db.mark(double,true);b.db.mark(first,true);assert.deepEqual(a.read(W),[double,first]);
 a.trigger('storage',{key:W});assert(a.db.watched(first));assert.equal(a.count(W),1);
 b.db.enable('monk',false);a.db.enable('coach',false);assert.deepEqual(a.read(O),['monk','coach']);
 b.db.select(first);a.trigger('storage',{key:T});assert.equal(a.db.pick.id,first);assert.equal(a.count(T),0);
});
test('Quota failure projects local state. Retry merges memberships but never overwrites a newer scalar',()=>{
 const {state:a,db}=app();
 a.fail=()=>true;db.mark(double,true);db.select(first);db.enable('psych',false);
 assert(db.warning);assert(db.watched(double));assert.equal(db.pick.id,first);
 a.set(W,[office]);a.set(O,['coach']);a.set(T,{date:day,id:double});a.fail=()=>false;
 db.retry();assert.equal(db.warning,'');assert.deepEqual(a.read(W),[office,double]);
 assert.deepEqual(a.read(O),['coach','psych']);assert.equal(db.pick.id,double);assert.equal(a.count(T),1);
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
 assert.equal(a.db.pick,null);assert.equal(a.db.previous,null);assert.equal(a.count(T),2);assert(a.db.watched(double));
 a.db.select(first);a.advance(10);a.set(T,{id:double,date:'2026-12-10'});a.trigger('pageshow');
 assert.equal(a.db.pick.id,double);assert.equal(a.count(T),3);
});
test('Custom validation, manual appends, same-title remake, capacity and exact limits',()=>{
 const {db,state:a}=app();
 assert(db.add(item('The Office')));assert(db.add(item('Bad',61)));assert(db.add(item('X'.repeat(81))));
 assert(db.add({...item(),id:'__proto__'}));assert(db.add({...item(),eps:Array(17).fill({})}));
 assert.equal(db.add(item('The Office (2001)')),'');assert(db.add(item('the office (2001)')));
 assert.equal(db.add(item('the OFFICE (2001)',2)),'');
 const c=db.shows.at(-1);assert.equal(c.count,2);assert.equal(db.links(c.list[1]).length,1);
 assert.equal(app({},a.records).db.shows.at(-1).count,2);
 for(let i=0;i<12;i++){
  const title=i?'Family '+i:'The Office (2001)';
  assert.equal(db.add({title,eps:Array.from({length:i?16:14},(_,j)=>item(title,j+(i?1:3)).eps[0])}),'');
 }
 assert.equal(db.all.length,239);assert.equal(db.all.reduce((n,e)=>n+e.n,0),241);
 assert(db.add(item('Over capacity')));assert(db.add(item('Family 1',17)));
});
test('Stale removal is rejected. A confirmed removal drops only its related records',()=>{
 const {db,state:a}=app();db.add(item());const c=db.shows.at(-1),ep=c.list[0];
 db.select(ep.id);db.mark(ep.id,true);const rev=db.revision;
 a.set(W,[ep.id,first]);assert(db.remove(c.id,rev));assert.equal(db.shows.length,10);
 assert.equal(db.remove(c.id,db.revision),'');assert.deepEqual(a.read(W),[first]);
 assert.equal(db.pick,null);assert.equal(db.previous.id,office);assert.equal(db.shows.length,9);
});
test('Partial custom removal rolls back until every affected record matches',()=>{
 const {state:a,db}=app();db.add(item());const c=db.shows.at(-1),ep=c.list[0];
 db.mark(ep.id,true);db.enable(c.id,false);const before=[...a.records];
 a.fail=k=>k===C;assert(db.remove(c.id));assert.deepEqual([...a.records],before);
 assert.equal(db.shows.length,10);assert(db.watched(ep.id));assert.equal(db.warning,'');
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
 assert.equal(a.read(T),null);assert.deepEqual(a.read(W),[double,'retired-ep']);assert.equal(a.read('other'),'private');
});
test('Pending custom addition rebases alongside another tab. Only saved episodes receive persistent marks',()=>{
 const {db,state:a}=app(),other=app({},a.records).db;
 a.fail=k=>k===C;assert.equal(db.add(item('North')),'');const n=db.shows.at(-1);
 db.mark(n.list[0].id,true);assert.equal(a.count(W),0);
 other.add(item('South'));a.trigger('storage',{key:C});
 assert(db.warning);assert.equal(db.shows.length,11);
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
 assert.equal(db.pick,null);assert.equal(db.warning,'');
});
test('Queued additions can merge separate simultaneous additions, then save the dependent pick and mark',()=>{
 const {state:a,db}=app(),other=app({},a.records).db;
 a.fail=k=>k===C;db.add(item());const id=db.shows.at(-1).list[0].id;
 db.select(id);db.mark(id,true);
 assert.equal(a.count(T),0);assert.equal(a.count(W),0);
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
