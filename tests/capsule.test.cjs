const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const source=fs.readFileSync(require.resolve('../src/capsule.js'),'utf8')
function boot(data=new Map()){
 const window={localStorage:{
  key:i=>[...data.keys()][i],get length(){return data.size},
  getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)
 }}
 vm.runInNewContext(source,{window})
 return window.capsule
}
const lights=[{bit:0,id:'a',runtime:22},{bit:1,id:'a',runtime:21},{bit:2,id:'b',runtime:31}]
const episodes=new Map([['a',{title:'Double',show:{id:'one',title:'The Office',off:true}}],['b',{title:'Special',show:{id:'two',title:'Classics'},plate:'santa'}]])
const court={level:e=>e.title==='Special'?2:null,verdict:e=>e.title==='Special'?'Objection!':'I’ll allow it'}
const ratings={a:{level:3,moods:['laugh']},b:{level:5,moods:['feels']}}
const summary=(c,lit=[0,1,2])=>c.summarize(2026,lights,new Set(lit),episodes,court,ratings)
test('Postcards count each lit installment once, including disabled shows, and select the largest ruling change',()=>{
 const c=boot(),card=summary(c)
 assert.equal(card.count,3);assert.equal(card.minutes,74);assert.equal(card.show,'The Office')
 assert.equal(card.ruling,'Special');assert.equal(card.verdict,'Objection!')
 assert.equal(card.plate,'one');assert.equal(card.personality,'Laughing all the way')
 assert.equal(summary(c,[1]).minutes,21);assert.equal(summary(c,[2]).plate,'santa')
 assert.equal(summary(c,[1,2]).show,'The Office & Classics')
 assert.equal(summary(c,[]).count,0)
})
test('Explicit local keepsakes survive reset and reopen, protect newer edits and remove just one year',()=>{
 const data=new Map([['other','intact']]),c=boot(data),card=summary(c)
 assert.equal(c.store(card,null),'')
 const original=c.archive()[0]
 assert.equal(c.store({...card,year:2027},null),'')
 assert.equal(c.store(summary(c,[2]),original.raw),'')
 assert(c.store(card,original.raw,true))
 const saved=boot(data).archive()
 assert.equal(saved.length,2);assert.equal(saved[0].card.year,2027)
 assert.equal(saved[1].card.count,1)
 assert.equal(c.store(saved[1].card,saved[1].raw,true),'')
 assert.equal(c.archive().length,1);assert.equal(data.get('other'),'intact')
})
test('Corrupt, malicious or unavailable local records cannot fill the archive or erase progress',()=>{
 const data=new Map([['xmas-episodes-postcard-v1:2026','{bad']])
 const c=boot(data)
 assert.equal(c.archive().length,0);assert(c.store(summary(c),null))
 assert(c.store({...summary(c),year:2027,plate:'../invalid'},null))
 assert.equal(data.size,1)
 const denied=boot({get(){throw Error()},keys(){throw Error()},size:1})
 assert.equal(denied.archive().length,0);assert.match(denied.store(summary(c),null),/download/)
})
