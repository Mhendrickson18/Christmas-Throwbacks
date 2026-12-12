// Preview crawlers read the HTTP response before any client-side code runs.
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { JSDOM } = require('jsdom')
const { loadImage } = require('@napi-rs/canvas')

const root = path.resolve(__dirname, '..')
const site = 'https://the-christmas-episodes.vercel.app/'
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
const head = new JSDOM(html.slice(0, html.indexOf('<style>')) + '</head>').window.document.head
function meta(key) {
  const attr = key.startsWith('og:') ? 'property' : 'name'
  const tags = head.querySelectorAll('meta[' + attr + '="' + key + '"]')
  assert.equal(tags.length, 1, key)
  assert.ok(tags[0].content.trim())
  return tags[0].content
}

test('Link previews are present before the stylesheet and use the public site', () => {
  assert.ok(Buffer.byteLength(html) < 1_000_000)
  assert.equal(head.querySelector('link[rel=canonical]').href, site)
  assert.equal(meta('og:url'), site)
  assert.equal(meta('og:type'), 'website')
  assert.equal(meta('og:site_name'), 'Christmas Throwbacks')
  assert.equal(meta('description'), meta('og:description'))
  assert.equal(meta('twitter:card'), 'summary_large_image')
  for (const key of ['title', 'description', 'image', 'image:alt']) {
    assert.equal(meta('twitter:' + key), meta('og:' + key))
  }
})

test('The wide JPEG and square Messages icon match the declared sizes', async () => {
  const photo = meta('og:image')
  assert.equal(meta('og:image:secure_url'), photo)
  assert.equal(meta('og:image:type'), 'image/jpeg')
  assert.equal(meta('og:image:width'), '1200')
  assert.equal(meta('og:image:height'), '630')
  const icon = head.querySelector('link[rel=apple-touch-icon]')
  assert.equal(icon.getAttribute('sizes'), '180x180')
  assert.equal(icon.href, head.querySelector('link[rel=icon]').href)
  for (const [url, width, height, magic] of [[photo,1200,630,'ffd8ff'], [icon.href,180,180,'89504e47']]) {
    assert.ok(url.startsWith(site + 'assets/'))
    const bytes = fs.readFileSync(path.join(root, new URL(url).pathname))
    assert.equal(bytes.subarray(0, magic.length / 2).toString('hex'), magic)
    const image = await loadImage(bytes)
    assert.deepEqual([image.width, image.height], [width, height])
    assert.ok(bytes.length < 300_000)
  }
})
