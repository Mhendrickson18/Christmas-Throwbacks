// Composited beneath the moving snow and glass. A picture export uses the same
// source and anchors. Using the episode key avoids stale loads on rapid shakes.
(() => {
  'use strict'
  const cache = new Map()
  const patch = 'assets/props/office-empty.webp'
  const office = 'the-office'
  const gift = 'assets/props/coach-3-12.webp'
  const prop = ep => ep?.show?.custom ? gift : ep?.prop ? 'assets/props/'+ep.prop+'.webp' : window.details?.[ep?.id]?.asset

  function load(path) {
    const cached = cache.get(path)
    if (cached) return cached.ready
    const item = {}
    item.ready = new Promise((resolve,reject) => {
      const image = new Image()
      const timer = setTimeout(fail,8000)
      function finish() {
        clearTimeout(timer)
        image.onload = image.onerror = null
      }
      function fail() {
        finish()
        reject(Error('Could not load '+path))
      }
      image.onerror = fail
      image.onload = () => {
        finish()
        item.image = image
        resolve()
      }
      const src = window.asset(path)
      if (src) image.src = src
      else fail()
    }).catch(error => {
      cache.delete(path)
      throw error
    })
    cache.set(path,item)
    return item.ready
  }

  window.prepareDetail = async ep => {
    const path = prop(ep)
    if (!path) return
    if (ep.show.id === office) return Promise.all([load(path),load(patch)])
    return load(path)
  }

  window.drawDetail = (ctx, ep, w, h) => {
    const image = cache.get(prop(ep))?.image
    if (!image) return
    const show = ep.show.custom ? 'custom' : ep.plate || ep.show.id
    if (show === office) {
      const desk = cache.get(patch)?.image
      if (!desk) return
      ctx.drawImage(desk,w*723/1200,h*648/1320,w*134/1200,h*112/1320)
    }
    const placement = window.detailPlacement || {}
    const [cx,ground,maxW,maxH] = placement[ep.id] || placement[show] ||
      (show === office ? [.659,.573,.106,.125] : [.5,.65,.13,.14])
    const scale = Math.min(w*maxW/image.naturalWidth,
      w*maxH/image.naturalHeight)
    const width = image.naturalWidth*scale, height = image.naturalHeight*scale
    const x = w*cx, y = h*ground
    ctx.save()
    // Windless pool of contact shadow with a slight cast to the right.
    ctx.translate(x+width*.055,y-height*.024)
    ctx.scale(width*.58,height*.035+width*.049)
    const shade = ctx.createRadialGradient(0,0,0,0,0,1)
    shade.addColorStop(0,'#200d05bb')
    shade.addColorStop(.5,'#200d0570')
    shade.addColorStop(1,'#200d0500')
    ctx.fillStyle = shade
    ctx.fillRect(-1,-1,2,2)
    ctx.restore()
    ctx.drawImage(image,x-width*.5,y-height,width,height)
  }
})()
