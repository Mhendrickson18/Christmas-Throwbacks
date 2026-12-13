// Lights 50–86 each carry their story detail inside the plate.
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm')
const { createHash } = require('node:crypto')
const { createCanvas, loadImage } = require('@napi-rs/canvas')
const root = path.resolve(__dirname, '..')

test('Lights 50–86 have distinct, self-contained plates with the original glass silhouette', async () => {
  const window = {}
  for (const name of ['season','globe','team-a','team-b','team-c','detail']) {
    vm.runInNewContext(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'), {window})
  }
  const g = createCanvas(1200,1320).getContext('2d')
  async function read(key) {
    const image = await loadImage(path.join(root,'assets',key+'.webp'))
    assert.deepEqual([image.width,image.height],[1200,1320],key)
    g.clearRect(0,0,1200,1320)
    g.drawImage(image,0,0)
    return g.getImageData(0,0,1200,1320).data
  }
  const reference = await read('the-office')
  const interiors = new Set()
  for (const row of window.season.lights.slice(49,86)) {
    const ep = {...row,show:{id:row.showId}}
    assert.equal(window.globePlate(ep),ep.id)
    assert.equal(ep.prop,null,ep.id)
    await window.prepareDetail(ep) // No Image constructor here. Any extra request must fail.
    const pixels = await read(ep.id)
    for (let i=3;i<pixels.length;i+=4) {
      if (reference[i]!==pixels[i]) assert.fail(ep.id+' alpha mismatch at pixel '+((i-3)/4))
    }
    const interior = g.getImageData(280,260,640,600).data
    const digest = createHash('sha256').update(interior).digest('hex')
    assert.ok(!interiors.has(digest),'Duplicate miniature '+ep.id)
    interiors.add(digest)
  }
  assert.equal(interiors.size,37)
})

test('The catalog fallback for a null prop is transparent', async () => {
  const image = await loadImage(path.join(root,'assets','props','null.webp'))
  assert.deepEqual([image.width,image.height],[1,1])
  const ctx = createCanvas(1,1).getContext('2d')
  ctx.drawImage(image,0,0)
  assert.equal(ctx.getImageData(0,0,1,1).data[3],0)
})
