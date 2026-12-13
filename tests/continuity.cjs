/* Round-trip a real v1 export across both application versions.
 * Only isolated synthetic family records are touched.
 */
const fs=require('node:fs'),{execFileSync}=require('node:child_process')
const path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
process.chdir(path.resolve(__dirname,'..'))
const pin='d9d6bfd85649219c401a0b1c88d8a0a8b5806c8a'
const old=process.env.BASELINE_DATA?fs.readFileSync(process.env.BASELINE_DATA,'utf8'):
  execFileSync('git',['show',pin+':src/data.js'],{encoding:'utf8'})
const current=['identity','destinations','selection','season','data'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n;\n')
function boot(source, storage){
 const w={addEventListener(){},dispatchEvent(){},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}}
 vm.runInNewContext(source,{window:w,document:w,TextEncoder,CustomEvent,setTimeout(){},clearTimeout(){}})
 return w.db
}
const pre=new Map([
 ['xmas-episodes-sound-v1','false'],
 ['xmas-episodes-bingo-v1',JSON.stringify({c:Array.from({length:16},(_,i)=>i),m:[1,8],won:false})],
 ['xmas-episodes-watched-v1','["retired-1994","the-office-3-10","seinfeld-4-12"]']
])
const db=boot(old,pre)
for(let i=0;i<12;i++){
 const title=i===0?'The Office (2001)':'Snow & Ice '+i
 assert.equal(db.add({title,eps:Array.from({length:16},(_,j)=>({s:1,e:j+1,title:'Holidays '+j,year:2001}))}),'')
}
const chosen=db.all.at(-1).id
assert.equal(db.all.length,239)
assert(db.select(chosen));assert(db.mark(db.all.at(-2).id,true));assert(db.enable('coach',false))
const text=db.backup()
const upgraded=boot(current,pre)
assert.equal(upgraded.pick.id,chosen)
assert.equal(upgraded.backup(),text)
assert(upgraded.watched('seinfeld-4-12'));assert(upgraded.watched('the-office-3-10'))
const fresh=new Map(),restored=boot(current,fresh)
assert.equal(restored.restore(text),'')
assert.equal(restored.backup(),text)
assert(restored.setServices(['hulu','peacock']));assert(restored.favorite('the-office',true))
assert.equal(restored.backup(),text)
const legacy=boot(old,new Map())
assert.equal(legacy.restore(restored.backup()),'')
assert.equal(legacy.backup(),text)
assert.equal(legacy.pick.id,chosen)
console.log('PASS v1 → in-place upgrade → v1 restore → prior version. Exact six-key export, custom remake, 12 × 16 episodes, retired IDs, doubles, favorite isolation, disabled show, bingo and mute.')
assert(restored.enable('coach',true))
assert(restored.setFilters({...restored.filters,reruns:true}))
const ids=new Set([restored.pick.id])
const start=performance.now(),times=[]
assert.equal(restored.all.length,276)
for(let i=1;i<restored.all.length;i++){
 const a=performance.now()
 assert(restored.shake());times.push(performance.now()-a)
 assert(!ids.has(restored.pick.id));ids.add(restored.pick.id)
}
const ms=performance.now()-start
const resumed=boot(current,fresh)
for(let i=0;i<times.length;i++)assert(resumed.back())
assert.equal(resumed.pick.id,chosen)
console.log(JSON.stringify({distinct:ids.size,draws:times.length,previous:times.length,elapsedMs:ms,meanDrawMs:ms/times.length,maxDrawMs:Math.max(...times)}))
