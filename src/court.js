// One household ruling per story. Keeping each key independent avoids losing
// other rulings when two tabs are open. This never modifies watched lights.
;(() => {
  'use strict'
  const rulings = new Map([
    ['yes', {label:'Absolutely', effect:base=>Math.max(4,base)}],
    ['allow', {label:'I’ll allow it', effect:()=>3}],
    ['no', {label:'Objection!', effect:base=>Math.min(2,base)}]
  ])
  const key = ep => 'xmas-episodes-court-v1:' + ep.id
  function read(ep) {
    try {
      const value = window.localStorage.getItem(key(ep))
      return rulings.has(value) ? value : null
    } catch { return undefined }
  }
  function level(ep) {
    return rulings.get(read(ep))?.effect(window.cheerData?.[ep.id]?.level ?? 3) ?? null
  }
  function verdict(ep) {
    return rulings.get(read(ep))?.label ?? null
  }

  function open(ep,onChange,settle) {
    if (!ep?.id || document.getElementById('christmasCourt')?.open) return
    const dialog = document.createElement('dialog')
    dialog.id = 'christmasCourt'
    dialog.setAttribute('aria-labelledby','courtTitle courtEpisode')
    dialog.setAttribute('aria-describedby','courtQuestion')
    dialog.innerHTML = `
      <header><span aria-hidden="true"><svg width="22" height="22" viewBox="-11 -11 22 22" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.3">
        <path d="M0 -10V10 M-3 -8L0 -6L3 -8 M-3 8L0 6L3 8"/>
        <path transform="rotate(60)" d="M0 -10V10 M-3 -8L0 -6L3 -8 M-3 8L0 6L3 8"/>
        <path transform="rotate(-60)" d="M0 -10V10 M-3 -8L0 -6L3 -8 M-3 8L0 6L3 8"/>
      </svg></span><h2 id="courtTitle">Christmas Court</h2></header>
      <p class="courtShow"></p>
      <h3 id="courtEpisode"></h3>
      <p id="courtQuestion">Does this count as Christmas?</p>
      <div class="courtChoices" role="group" aria-labelledby="courtQuestion">
        <button data-ruling="yes">Absolutely</button>
        <button data-ruling="allow">I’ll allow it</button>
        <button data-ruling="no">Objection! <span>December is not a plot.</span></button>
      </div>
      <p id="courtStatus" role="status"></p>
      <footer><button data-dispute hidden>Settle a dispute</button><button data-clear hidden>Clear verdict</button><button data-done>Done</button></footer>`
    const find = selector => dialog.querySelector(selector)
    find('.courtShow').textContent = ep.show.title
    find('#courtEpisode').textContent = ep.title
    const choices = [...dialog.querySelectorAll('[data-ruling]')]
    const clear = find('[data-clear]'), status = find('#courtStatus')
    function refresh(message) {
      const value = read(ep)
      for (const b of choices) b.setAttribute('aria-pressed',String(b.dataset.ruling === value))
      clear.hidden = !value
      status.textContent = message || (value === undefined
        ? 'Storage unavailable. Allow local storage to save a verdict.'
        : value ? 'Family ruling on this device · Christmas level ' + level(ep) + ' of 5'
        : 'Your verdict tunes the Cheer-O-Meter on this device.')
    }
    function save(value) {
      try {
        if (value) window.localStorage.setItem(key(ep),value)
        else window.localStorage.removeItem(key(ep))
        if (read(ep)!==value) throw Error('Write not confirmed')
      } catch {
        refresh('Couldn’t save your change. Check this browser’s storage and try again.')
        return
      }
      refresh(value ? null : 'Verdict cleared. Original Christmas level restored.')
      if (!value) choices[0].focus()
      onChange?.(ep)
    }
    choices.forEach(b=>b.onclick=()=>save(b.dataset.ruling))
    clear.onclick = ()=>save(null)
    if(settle){
      const dispute=find('[data-dispute]')
      dispute.hidden=false
      dispute.onclick=()=>{dialog.close();settle(ep)}
    }
    find('[data-done]').onclick = ()=>dialog.close()
    dialog.onkeydown = event => {
      // Native Escape, Enter, Space and Tab still work, but the globe’s
      // keyboard shortcuts should never fire in court.
      event.stopPropagation()
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return
      event.preventDefault()
      const buttons = [...dialog.querySelectorAll('button:not([hidden])')]
      const delta = ['ArrowLeft','ArrowUp'].includes(event.key) ? -1 : 1
      buttons[(buttons.indexOf(document.activeElement)+delta+buttons.length)%buttons.length].focus()
    }
    const sync = event => {
      if (event.key === key(ep) || event.key === null) {
        refresh()
        onChange?.(ep)
      }
    }
    dialog.onclose = () => {
      window.removeEventListener('storage',sync)
      dialog.remove()
    }
    document.body.append(dialog)
    refresh()
    dialog.showModal()
    window.addEventListener('storage',sync)
  }
  window.christmasCourt = Object.freeze({open,level,verdict})
})()
