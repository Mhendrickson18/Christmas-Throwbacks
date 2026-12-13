'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {createCanvas,Image}=require('@napi-rs/canvas')
const source=fs.readFileSync(path.resolve(__dirname,'../src/postcard.js'),'utf8')
const sample={year:2026,count:38,minutes:840,missing:0,show:'The Office',ruling:'Bartlet for America',
  verdict:'Objection!',personality:'Sentimental with a dash of Festivus',plate:'the-office'}

function setup({deny=false,missing=false}={}){
  const lines=[],requests=[]
  const window={asset:key=>{
    requests.push(key)
    if(missing)return ''
    return 'data:image/webp;base64,'+fs.readFileSync(path.resolve(__dirname,'..',key)).toString('base64')
  }}
  const document={createElement:kind=>{
    assert.equal(kind,'canvas')
    const c=createCanvas(1,1),g=c.getContext('2d')
    const fill=g.fillText.bind(g)
    if(deny)g.getImageData=()=>{throw Error('readback denied')}
    g.fillText=(text,x,y,max)=>{
      assert(g.measureText(text).width<=max)
      assert(x-max/2>40&&x+max/2<1040&&y>45&&y<1300)
      lines.push(text)
      fill(text,x,y,max)
    }
    return c
  }}
  vm.runInNewContext(source,{window,document,Image,setTimeout,clearTimeout})
  return {render:window.makePostcard,lines,requests}
}

test('Keepsake uses one embedded miniature and captures the supplied season’s stats and verdict',async()=>{
  const {render,lines,requests}=setup()
  const result=await render(sample)
  assert.equal(result.width,1080);assert.equal(result.height,1350)
  assert.deepEqual(requests,['assets/the-office.webp'])
  assert(lines.includes('2026'))
  assert(lines.some(text=>/38 episodes.*≈ 14h$/.test(text)))
  assert(lines.some(text=>text.includes(sample.ruling)&&text.includes(sample.verdict)))
  assert(lines.includes(sample.show)&&lines.includes(sample.personality))
  assert.equal(result.toBuffer('image/png').subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  const noArt=await setup({missing:true}).render(sample)
  assert(!result.toBuffer('image/png').equals(noArt.toBuffer('image/png')))
})
test('Print bounds survive long strings. A partial runtime and a missing ruling remain explicit',async()=>{
  const {render,lines,requests}=setup()
  await render({...sample,count:1,minutes:0,missing:1,show:'W'.repeat(260),plate:'../user',verdict:'',personality:'A'.repeat(400)})
  assert.deepEqual(requests,[])
  assert(lines.includes('1 episode'))
  assert(!lines.includes('CHRISTMAS COURT'))
  assert(lines.some(t=>t.endsWith('…')))
  lines.length=0
  await render({...sample,ruling:'X'.repeat(95),minutes:139,missing:3})
  assert(lines.includes(sample.verdict))
  assert(lines.some(t=>t.includes('2h 19m known')))
})
test('Blocked canvas readback yields the same exportable illustration as unavailable art',async()=>{
  const a=await setup({missing:true}).render(sample)
  const b=await setup({deny:true}).render(sample)
  assert(a.toBuffer('image/png').equals(b.toBuffer('image/png')))
})
