/* A reproducible, synthetic reject-every-pick workload. No analytics. */
const {execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path')
const vm=require('node:vm'),assert=require('node:assert/strict')
process.chdir(path.resolve(__dirname,'..'))
const pin='d9d6bfd85649219c401a0b1c88d8a0a8b5806c8a'
const read=p=>fs.readFileSync(p,'utf8')
const old=new vm.Script(process.env.BASELINE_DATA?read(process.env.BASELINE_DATA):execFileSync('git',['show',pin+':src/data.js'],{encoding:'utf8'}))
const current=new vm.Script(['identity','destinations','selection','season','data'].map(f=>read('src/'+f+'.js')).join('\n;\n'))
const ledger=JSON.parse(read('docs/playback/destinations.json'))
const known=new Set(ledger.records.filter(x=>x.status==='verified'&&x.kind==='episode').map(x=>x.id+' '+x.url))
const now=Date.parse(ledger.checkedAt+'T17:00Z')
class Today extends Date{
 constructor(...args){super(...(args.length?args:[now]))}
 static now(){return now}
}
function boot(script,seed,providers=[]){
 const storage=new Map([['xmas-episodes-services-v1',JSON.stringify(providers)]])
 const w={addEventListener(){},dispatchEvent(){},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}}
 const math=Object.create(Math)
 math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 script.runInNewContext({window:w,document:w,TextEncoder,CustomEvent,Date:Today,Math:math,setTimeout(){},clearTimeout(){}})
 return w.db
}
function run(script,N,services=[]){
 let duplicates=0,distinct=0,sameShow=0,exact=0,preferred=0
 for(let seed=1;seed<=N;seed++){
  const db=boot(script,seed,services),ids=new Set()
  for(let i=0;i<47;i++){
   const e=db.pick
   ids.add(e.id)
   if(i<10){
    const url=db.links(e)[0].url
    if(known.has(e.id+' '+url))exact++
    const match=ledger.records.find(r=>r.url===url&&e.id===r.id&&r.status==='verified'&&r.access==='subscription')
    if(match&&services.includes(match.provider.toLowerCase().replace('+','')))preferred++
   }
   if(i===9&&ids.size<10)duplicates++
   if(i===46)break
   assert(db.shake())
   if(e.show.id===db.pick.show.id)sameShow++
  }
  distinct+=ids.size
 }
 return {N,services,firstTenWithRepeat:duplicates,meanDistinctIn47:distinct/N,sameShowOf46N:sameShow,exactOf10N:exact,preferredRoutesOf10N:services.length?preferred:null}
}
const size=Number(process.env.TRIALS||1000)
const report={pin,asOf:ledger.checkedAt,node:process.version,baseline:run(old,size),candidate:run(current,size)}
for(const service of [['peacock'],['hulu','netflix'],['paramount']]){
 const key=service.join('-')
 report[key]={baseline:run(old,50,service),candidate:run(current,50,service)}
}
assert.equal(report.candidate.meanDistinctIn47,47)
assert.equal(report.candidate.firstTenWithRepeat,0)
console.log(JSON.stringify(report,null,2))
