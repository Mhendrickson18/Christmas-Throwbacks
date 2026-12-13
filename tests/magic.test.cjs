'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm')
const window={}
const load=file=>fs.readFileSync(path.join(__dirname,'../src/'+file+'.js'),'utf8')
vm.runInNewContext(load('magic'),{window})

function setup(day,hour=9,chance=.75) {
  let date=new Date(2026,11,day,hour)
  const magic=window.createChristmasMagic({now:()=>date,random:()=>chance})
  let balance=0,strokes=0,fills=0
  const ctx=new Proxy({
    save(){balance++},restore(){balance--},stroke(){strokes++},fill(){fills++},
    createRadialGradient(){return {addColorStop(){}}}
  },{get:(o,k)=>o[k]||((...numbers)=>assert(numbers.every(Number.isFinite)))})
  return {magic,setDate:d=>date=d,draw(time){
    strokes=fills=0
    magic.draw(ctx,time,300,330,280)
    assert.equal(balance,0)
    return {strokes,fills}
  }}
}

test('Eve drifting snow nearly doubles, including a tab left open across midnight',()=>{
  const x=setup(23)
  x.draw(1);assert.equal(x.magic.drift,112)
  x.setDate(new Date(2026,11,24,0));x.draw(32);assert.equal(x.magic.drift,216)
  x.setDate(new Date(2026,11,25,13));x.draw(63);assert.equal(x.magic.drift,112)
  assert(!x.magic.active)
})
test('Christmas morning fir arrives once per globe per year, never at noon',()=>{
  const x=setup(25)
  x.draw(0);assert(x.draw(3).fills>100)
  x.draw(8);assert(!x.magic.active)
  x.draw(45);assert(!x.magic.active)
  x.setDate(new Date(2027,11,25,8));x.draw(76);assert(x.magic.active)
  const noon=setup(25,12)
  noon.draw(0);assert(!noon.magic.active)
})
test('Rare flight, cooldown, comet and completion share one clock',()=>{
  const s=setup(10,6,.01)
  s.magic.shake(0);assert(s.draw(4).strokes>20)
  s.draw(8);s.magic.shake(9);assert(!s.magic.active)
  s.magic.celebrate(10);assert(s.draw(13).strokes>20)
  s.magic.cancel();assert.equal(s.draw(14).fills,0)
  const c=setup(10,6,.09)
  c.magic.shake(0)
  const trail=c.draw(2);assert(trail.fills>12&&!trail.strokes)
  c.draw(4);assert(!c.magic.active)
  const ordinary=setup(10)
  ordinary.magic.shake(0);ordinary.draw(2);assert(!ordinary.magic.active)
  ordinary.draw(300);assert(ordinary.magic.active)
})
test('No-canvas fallback accepts a completion celebration',()=>{
  vm.runInNewContext(load('globe'),{window})
  window.createGlobe({getContext:()=>null}).celebrate()
})
