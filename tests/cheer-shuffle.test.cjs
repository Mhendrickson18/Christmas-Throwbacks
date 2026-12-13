'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')
const window={}
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/selection.js'),'utf8'),{window})
const {recommend}=window.episodeSelection
const story=(id,show=id)=>({id,show:{id:show}})
const base={offered:[],watched:new Set(),favorites:new Set(),link:()=>({level:1,verified:true})}
const pick=(input,random)=>recommend({...base,...input,random})

// Step evenly through the probability interval so these checks never flake.
function chances(input,n=1200){
  const counts=new Map()
  for(let i=0;i<n;i++){
    const {next}=pick(input,()=>(i+.5)/n)
    counts.set(next.id,(counts.get(next.id)||0)+1)
  }
  return input.rows.map(row=>counts.get(row.id)||0)
}

test('Shuffle balances small series without losing the larger show’s breadth',()=>{
  const rows=[story('solo'),...Array.from({length:4},(_,i)=>story('ep'+i,'series'))]
  assert.deepEqual(chances({rows}),[400,200,200,200,200])
})

test('Cheer, favorites, service and precision shift the odds while even an unknown route can win',()=>{
  const rows=[story('a'),story('b')]
  assert.deepEqual(chances({rows}),[600,600])
  assert.deepEqual(chances({rows,affinity:ep=>ep.id==='a'?3:1}),[900,300])
  assert.deepEqual(chances({rows,favorites:new Set(['a'])}),[800,400])
  const result=chances({rows,link:ep=>ep.id==='a'?{verified:true,level:1,preferred:true}:undefined})
  assert(result[0]>result[1]&&result[1]>0)
  for(const invalid of [undefined,0,NaN,-1,Infinity])
    assert.deepEqual(chances({rows,affinity:ep=>ep.id==='a'?invalid:1},20),[10,10])
})

test('A favorite with preferred service and exact cheer still yields to another show',()=>{
  const current=story('one','doctor-who'),previous=story('two','doctor-who')
  const rows=[story('third','doctor-who'),story('other')]
  const input={rows,current,favorites:new Set(['doctor-who']),
    affinity:ep=>ep.id==='other' ? .18 : 1,
    link:ep=>ep.id==='other'?undefined:{level:1,verified:true,preferred:true}}
  assert.deepEqual(chances(input),[0,1200])
  assert.deepEqual(chances({...input,previous,offered:['other','third','one']}),[0,1200])
  assert.equal(pick(input).next,rows[1])
})

test('A refill still discounts dismissed cards, and a lone series can advance',()=>{
  const current=story('one','series'),previous=story('two','series')
  const rows=[story('third'),story('other')]
  const refill=chances({rows,current,offered:['other','third','one']})
  assert(refill[0]>0&&refill[0]<refill[1])
  assert.equal(pick({rows:[current,previous],current,previous,offered:['two','one']},()=>0).next,previous)
  assert.equal(pick({rows:[current],current},()=>0),null)
  assert.equal(pick({rows:[]},()=>0),null)
})

test('Save enough alternatives to separate a large series all the way to the final card',()=>{
  for(const gap of [1,2]){
    const rows=Array.from({length:gap*3},(_,i)=>story('other'+i))
    for(let i=0;i<4;i++)rows.push(story('ep'+i,'doctor-who'))
    const offered=[],history=[]
    while(offered.length<rows.length){
      const {next}=pick({rows,offered,current:history.at(-1),previous:history.at(-2),
        affinity:e=>e.show.id==='doctor-who' ? .001 : 1},()=>0)
      assert.equal(next.show.id==='doctor-who',offered.length%(gap+1)===0)
      offered.push(next.id)
      history.push(next)
    }
    assert.equal(new Set(offered).size,rows.length)
  }
})

test('A seeded pass never repeats, ignores dismissed cards and completes fresh choices before reruns',()=>{
  const rows=Array.from({length:24},(_,i)=>story('ep'+i,'show'+i%4))
  function simulate(){
    const offered=['ep0']
    const watched=new Set(['ep1','ep2'])
    let current=rows[0],previous,seed=21,draws=0
    const random=()=>{draws++;seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32}
    while(offered.length<rows.length){
      const {next,refill}=pick({rows,offered,watched,current,previous,affinity:e=>watched.has(e.id)?50:1},random)
      assert(!refill&&!offered.includes(next.id))
      if(offered.length<rows.length-watched.size)assert(!watched.has(next.id))
      offered.push(next.id)
      previous=current
      current=next
    }
    assert.equal(draws,rows.length-1)
    const result=pick({rows,offered,watched,current,previous},random)
    assert(result.refill&&result.next!==current)
    return offered
  }
  assert.deepEqual(simulate(),simulate())
})

test('Without an RNG only an equally ranked Office opener wins the tie',()=>{
  const rows=[story('alternative'),story('the-office-2-10')]
  assert.equal(pick({rows}).next,rows[1])
  assert.equal(pick({rows,affinity:e=>e===rows[0]?3:1}).next,rows[0])
  assert.equal(pick({rows},()=>0).next,rows[1])
  assert.equal(pick({rows},()=>.99).next,rows[0])
})
