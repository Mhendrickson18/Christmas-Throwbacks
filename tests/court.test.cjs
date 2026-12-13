'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {JSDOM}=require(process.env.REVIEW_JSDOM||'jsdom')
const source=readFileSync(require.resolve('../src/court.js'),'utf8')
const ep={id:'the-west-wing-3-9',title:'Bartlet for America',show:{title:'The West Wing'}}
function setup(t){
  const {window:w}=new JSDOM('<body></body>',{url:'https://example.org',runScripts:'outside-only'})
  t.after(()=>w.close())
  const dialog=w.HTMLDialogElement.prototype
  dialog.showModal=function(){this.open=true}
  dialog.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))}
  w.cheerData={[ep.id]:{level:1},classic:{level:5}}
  w.eval(source)
  return {w,c:w.christmasCourt,find:selector=>w.document.querySelector(selector)}
}
test('A family can rule, amend and clear a verdict without changing unrelated progress',t=>{
  const {w,c,find}=setup(t)
  w.localStorage.setItem('xmas-episodes-watched-v1','["kept"]')
  const classic={...ep,id:'classic'}
  let changes=0
  c.open(ep,()=>changes++)
  assert.equal(c.level(ep),null)
  find('[data-ruling=yes]').click()
  assert.equal(c.verdict(ep),'Absolutely')
  assert.equal(c.level(ep),4)
  assert.equal(c.level(classic),null)
  find('[data-done]').click()
  w.eval(source)
  assert.equal(w.christmasCourt.level(ep),4)
  c.open(ep,()=>changes++)
  assert.equal(find('[aria-pressed=true]').dataset.ruling,'yes')
  find('[data-ruling=allow]').click()
  assert.equal(c.level(ep),3)
  find('[data-clear]').click()
  assert.equal(c.verdict(ep),null)
  assert.equal(c.level(ep),null)
  assert.equal(changes,3)
  assert.equal(w.localStorage.length,1)
  assert.equal(w.localStorage.getItem('xmas-episodes-watched-v1'),'["kept"]')
  find('[data-done]').click()
  c.open(classic)
  find('[data-ruling=no]').click()
  assert.equal(c.level(classic),2)
  assert.equal(c.verdict(classic),'Objection!')
})
test('A failed write leaves the original decision visible and storage failure stays local',t=>{
  const {w,c,find}=setup(t)
  c.open(ep)
  find('[data-ruling=yes]').click()
  const deny=()=>{throw Error('blocked')}
  w.Storage.prototype.setItem=deny
  w.Storage.prototype.removeItem=deny
  find('[data-ruling=no]').click()
  assert.match(find('#courtStatus').textContent,/Couldn’t save/)
  assert.equal(find('[aria-pressed=true]').dataset.ruling,'yes')
  find('[data-clear]').click()
  assert.equal(c.level(ep),4)
  w.Storage.prototype.getItem=deny
  assert.equal(c.level(ep),null)
  find('[data-done]').click()
  c.open(ep)
  assert.match(find('#courtStatus').textContent,/unavailable/)
})
test('Court contains keyboard shortcuts and treats all episode text as plain text',t=>{
  const {w,c,find}=setup(t)
  c.open({...ep,title:'<i>title</i>',show:{title:'<img>'}})
  assert.equal(find('i,img'),null)
  let globalKeys=0
  w.document.addEventListener('keydown',()=>globalKeys++)
  const b=find('[data-ruling=yes]')
  b.focus()
  for (const key of ['w','m','ArrowDown']) b.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true}))
  assert.equal(w.document.activeElement.dataset.ruling,'allow')
  assert.equal(globalKeys,0)
  const key='xmas-episodes-court-v1:'+ep.id
  w.localStorage.setItem(key,'invalid')
  assert.equal(c.verdict(ep),null)
  w.localStorage.setItem(key,'no')
  w.dispatchEvent(new w.StorageEvent('storage',{key}))
  assert.equal(find('[aria-pressed=true]').dataset.ruling,'no')
  assert.equal(c.level(ep),1)
  find('[data-done]').click()
  assert.equal(find('dialog'),null)
})
