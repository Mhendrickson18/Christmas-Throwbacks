'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {JSDOM}=require(process.env.REVIEW_JSDOM||'jsdom')
const source=require('node:fs').readFileSync(require.resolve('../src/showdown.js'),'utf8')
function round(t,{reduced=false,count=3}={}){
  const {window:w}=new JSDOM('<body></body>',{url:'https://example.org',runScripts:'outside-only'})
  t.after(()=>w.close())
  const chosen=[]
  const rows=Array.from({length:count},(_,i)=>({id:'ep'+i,title:'Episode <em>'+i+'</em>',show:{id:'s'+i,title:'Show '+i},display:'S1 E'+i}))
  const modal=w.HTMLDialogElement.prototype
  modal.showModal=function(){this.open=true}
  modal.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))}
  w.db={pool:()=>rows}
  w.Math.random=()=>0
  w.globePlate=ep=>ep.id
  w.asset=src=>src
  w.matchMedia=()=>({matches:reduced})
  let time=0,callback
  w.performance.now=()=>time
  w.requestAnimationFrame=fn=>{callback=fn;return 1}
  w.cancelAnimationFrame=()=>{callback=null}
  w.eval(source)
  w.openShowdown({first:rows[0],choose:ep=>chosen.push(ep.id)})
  const get=selector=>w.document.querySelector(selector)
  const click=selector=>get(selector).click()
  const play=duration=>{
    click('[data-start]')
    time+=duration
    callback?.()
    click('[data-stop]')
    assert(!callback)
  }
  return {w,rows,chosen,click,play,get}
}

test('Nominations are distinct, searchable and safe. Winner may pick either finalist',t=>{
  const {chosen,get,click}=round(t)
  assert.match(get('[data-change="0"]').textContent,/Show 0/)
  assert.match(get('[data-change="1"]').textContent,/Show 1/)
  assert(!get('em'))
  click('[data-change="1"]')
  const input=get('input')
  input.value='Show 0';input.oninput()
  assert(!get('.sdList button'))
  input.value='Show 2';input.oninput()
  click('.sdList button')
  click('[data-flip]')
  assert.match(get('.sdMessage').textContent,/Holly wins/)
  assert.deepEqual(chosen,[])
  click('[data-pick="1"]')
  assert.deepEqual(chosen,['ep2'])
  assert(!get('#showdown'))
})
test('Same speed, centered hit, tie, rematch, then Ivy wins',t=>{
  const {play,get,click,chosen}=round(t)
  play(800);play(800)
  assert.match(get('h3').textContent,/tie/)
  click('[data-again]')
  click('[data-stop]')
  play(800)
  assert.match(get('.sdMessage').textContent,/Ivy wins/)
  click('[data-pick="0"]')
  assert.deepEqual(chosen,['ep0'])
})
test('Reduced motion has equal over and under scoring, stable timer, and a tie coin toss',t=>{
  const {play,get,click}=round(t,{reduced:true})
  play(2950);play(3050)
  assert.match(get('h3').textContent,/tie/)
  click('[data-flip]')
  assert.match(get('.sdMessage').textContent,/Holly wins/)
  click('[data-again]')
  play(3010);play(2700)
  assert.match(get('.sdMessage').textContent,/Holly wins/)
})
test('An ineligible finalist cannot be picked after the pool changes',t=>{
  const {rows,click,get,chosen}=round(t)
  click('[data-flip]')
  rows.shift()
  click('[data-pick="0"]')
  assert.deepEqual(chosen,[])
  assert.match(get('.sdMessage').textContent,/changed/)
  assert(!get('dialog').textContent.includes('Show 0'))
})
test('Small pools and dismissal cannot mutate watched state or leak keyboard commands',t=>{
  for(const count of [0,1]){
    const {w,chosen,get,click}=round(t,{count})
    assert(!get('[data-flip]'))
    let keys=0
    w.document.onkeydown=()=>keys++
    get('[data-leave]').dispatchEvent(new w.KeyboardEvent('keydown',{key:'w',bubbles:true}))
    assert.equal(keys,0)
    click('[data-leave]')
    assert.deepEqual(chosen,count?['ep0']:[])
    assert.equal(w.localStorage.length,0)
    assert(!get('dialog'))
  }
})
