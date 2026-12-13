"""Run after node build.cjs with Python Playwright. Synthetic, local-only sessions."""
from http.server import ThreadingHTTPServer
import os
from threading import Thread

from playwright.sync_api import sync_playwright
from viewing import Handler


def targets(page, selector):
    # Measure the entire clickable checkbox label, including its text.
    failures = page.locator(selector).evaluate("""root=>{
      const bad=[], bounds=root.getBoundingClientRect(), start=root.scrollTop
      if(root.scrollWidth>root.clientWidth+1 || bounds.left < -1 || bounds.right>innerWidth+1)
        bad.push(['horizontal overflow',root.scrollWidth,root.clientWidth])
      for(const el of root.querySelectorAll('button,a[href],input,select,textarea,summary,label[for]')){
        if(!el.getClientRects().length)continue
        const hit=el.matches('input[type=checkbox]')?el.closest('label')||el:el
        hit.scrollIntoView({block:'center',behavior:'instant'})
        const r=hit.getBoundingClientRect()
        if(!hit.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
          bad.push([el.id||el.name||el.textContent.slice(0,25),'covered'])
        if(r.width<44||r.height<44||r.left<bounds.left-1||r.right>bounds.right+1)
          bad.push([el.id||el.name||el.textContent.slice(0,25),r.x,r.width,r.height])
      }
      root.scrollTop=start
      return bad
    }""")
    assert not failures, (page.viewport_size,selector,failures)


def dismiss(page, opener):
    page.keyboard.press('Escape')
    page.wait_for_function("s=>document.activeElement===document.querySelector(s)",arg=opener)
    assert page.locator('dialog[open]').count()==0


def picker(page):
    return page.evaluate("[stream.dataset.episode,stream.dataset.part,db.previous?.id,[...db.lightBits()],jazz.enabled]")


def mobile(page, url):
    page.goto(url)
    total = page.evaluate("season.lights.length")
    page.evaluate("db.select('the-office-2-10')")
    page.tap('#watch')
    assert page.inner_text('#count') == f'1 / {total}'
    assert 'Undo' in page.inner_text('#watch')
    page.tap('#watch')
    assert page.inner_text('#emptyLights') == f'Season progress · 0 / {total}'
    page.reload()
    assert page.inner_text('#emptyLights') == f'Season progress · 0 / {total}'
    page.evaluate("db.select('the-office-2-10')")
    page.tap('#watch')
    assert page.inner_text('#count') == f'1 / {total}'
    page.reload()
    assert page.inner_text('#count') == f'1 / {total}'
    assert page.get_attribute('#lights','aria-label') == f'Season progress · 1 of {total} lights watched'
    other=page.context.new_page()
    other.goto(url)
    other.evaluate("db.mark('the-office-3-10',true,1)")
    page.wait_for_function("count.textContent.startsWith('2 / ')")
    other.evaluate("db.mark('the-office-3-10',false,1)")
    page.wait_for_function("count.textContent.startsWith('1 / ')")
    other.close()
    before=picker(page)
    for w,h in [(320,568),(375,812),(390,844),(430,932),(568,320),(844,390)]:
        page.set_viewport_size(dict(width=w,height=h))
        for name in ['browse','find','filters','lights']:
            opener='#browse' if name=='find' else '#'+name
            assert page.locator(opener).evaluate("""e=>{
              const r=e.getBoundingClientRect()
              return r.width>=44&&r.height>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
            }"""), (w,h,name)
            page.tap(opener)
            if name=='find':
                page.tap('[data-do=find]')
                page.fill('#findTitle','office')
                page.locator('.manualEntry').evaluate('d=>d.open=true')
                page.keyboard.press('Space')
            if name=='filters':
                page.focus('input[name=quick]')
                page.keyboard.press('Space')
                assert page.is_checked('input[name=quick]')
            if name=='browse':
                assert page.inner_text('[data-do=progress]')==f'Season progress · 1 / {total}'
                assert page.locator('#sheet').get_by_role('button',name=f'Season progress · 1 of {total} lights watched').count()==1
            if name=='lights':
                assert page.locator('.seasonRows button').count()==1
                page.tap('[data-do=unlit]')
                assert page.locator('.seasonRows button').count()==total-1
            targets(page,'#sheet')
            for key in ['m','w','ArrowLeft']:
                page.keyboard.press(key)
            assert picker(page)==before
            assert page.evaluate('sheet.contains(document.activeElement)')
            dismiss(page,opener)
        page.tap('#browse')
        page.tap('#collectionBulbs')
        assert page.get_attribute('#sheet','data-page')=='progress'
        dismiss(page,'#browse')
        page.tap('#bulbs')
        assert page.get_attribute('#sheet','data-page')=='progress'
        dismiss(page,'#lights')
        page.tap('#rule')
        assert page.locator('#rule').evaluate("e=>e.offsetWidth>=44 && e.offsetHeight>=44")
        targets(page,'#christmasCourt')
        dismiss(page,'#rule')
        print('PASS',w,h,'four overlays, touch targets, counts, keyboard isolation and Escape')

    page.tap('#browse')
    page.tap('.actions [data-do^="detail:" ]')
    court='[data-do^="court:"]'
    page.tap(court)
    targets(page,'#christmasCourt')
    for key in ['m','w','ArrowLeft']:
        page.keyboard.press(key)
    assert before==picker(page)
    page.keyboard.down('Escape')
    page.keyboard.down('Escape')
    page.keyboard.up('Escape')
    assert page.locator('dialog[open]').count()==1 and page.locator(court).evaluate('e=>e===document.activeElement')
    dismiss(page,'#browse')
    page.tap('#browse')
    page.tap('[data-do=showdown]')
    page.tap('#showdown [data-change="0"]')
    page.fill('#showdown input','mw ')
    page.keyboard.press('Escape')
    assert page.locator('[data-do=showdown]').evaluate('e=>e===document.activeElement')
    dismiss(page,'#browse')
    assert before==picker(page)
    print('PASS stacked Court, held Escape, Showdown search and opener focus')

    # Exercise every mobile row after filling the whole season, including both parts.
    page.set_viewport_size(dict(width=390,height=844))
    page.evaluate("db.applyLights(new Set(season.lights.map(r=>r.bit)),'merge',db.revision)")
    page.tap('#bulbs')
    assert page.locator('.seasonRows button').count()==total
    targets(page,'#sheet')
    page.locator('.seasonRows button').last.tap()
    assert page.evaluate("stream.dataset.episode===season.lights.at(-1).id")
    print('PASS full mobile season, scrolling and jump to the final light')


def keyboard(page,url):
    page.goto(url)
    page.keyboard.press('Space')
    before=picker(page)
    for markup in ['<input>','<input type=checkbox>','<input type=range>','<textarea></textarea>',
                   '<select><option>Movie</option></select>','<div contenteditable=true></div>']:
        page.evaluate("""html=>{
          document.body.insertAdjacentHTML('beforeend',html)
          document.body.lastElementChild.focus()
        }""",markup)
        for key in ['m','w','ArrowLeft','ArrowDown','Space','Escape']:
            page.keyboard.press(key)
        assert before==picker(page),markup
        page.evaluate("document.body.lastElementChild.remove()")
    for key in ['Shift+w','Shift+m','Alt+w','Control+m']:
        page.keyboard.press(key)
    assert before==picker(page)
    page.keyboard.press('m')
    page.wait_for_function("jazz.playing && sound.getAttribute('aria-pressed')==='true'")
    assert 'Music playing' in page.get_attribute('#sound','aria-label')
    assert page.is_visible('#sound .waves') and not page.is_visible('#sound .quiet')
    requests=[]
    page.on('request',lambda r:requests.append(r.url) if '.mp3' in r.url else None)
    page.reload()
    assert not requests and page.evaluate("jazz.enabled && jazz.state==='paused'")
    assert 'Music paused' in page.get_attribute('#sound','aria-label')
    assert page.get_attribute('#sound','aria-pressed')=='false'
    assert page.is_visible('#sound .paused') and not page.is_visible('#sound .waves')
    page.click('#sound')
    page.wait_for_function("jazz.playing")
    targets(page,'#sheet')
    page.focus('#volume')
    page.keyboard.press('m')
    assert page.evaluate("jazz.playing")
    page.click('#musicOn')
    assert page.get_attribute('#sound','aria-pressed')=='false'
    assert 'Music muted' in page.get_attribute('#sound','aria-label')
    assert page.is_visible('#sound .quiet') and not page.is_visible('#sound .waves')
    dismiss(page,'#sound')
    print('PASS form controls, modifier keys, playback indicator, silent reload and mute')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        url=f'http://127.0.0.1:{server.server_port}/'
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        errors=[]
        for test in [mobile,keyboard]:
            context=browser.new_context(has_touch=True,is_mobile=True,viewport=dict(width=375,height=812),reduced_motion='reduce')
            page=context.new_page()
            page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(url) else route.abort())
            page.on('pageerror',lambda err:errors.append(str(err)))
            page.set_default_timeout(6000)
            test(page,url)
            context.close()
        browser.close()
        assert not errors,errors
