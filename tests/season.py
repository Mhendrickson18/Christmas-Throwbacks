"""Browser checks for the season build. Run from repo root after node build.cjs.
The two browser contexts below are separate, synthetic households.
"""
import os
import sys
from datetime import datetime, timezone
from http.server import ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import sync_playwright
from viewing import Handler


def run(browser, root):
    errors = []

    def home(touch=False, reduced=True):
        c = browser.new_context(viewport=dict(width=390 if touch else 1366,
                                              height=844 if touch else 768),
                                reduced_motion="reduce" if reduced else "no-preference",
                                has_touch=touch)
        c.clock.set_fixed_time(datetime(2026,12,13,tzinfo=timezone.utc))
        c.set_default_timeout(6000)
        c.on("page",lambda p:p.on("pageerror",lambda e:errors.append(str(e))))
        c.route("**/*", lambda r:r.continue_() if r.request.url.startswith(root) else r.abort())
        p=c.new_page()
        p.goto(root)
        return p

    page=home()
    assert page.locator("h1").count()==1 and page.inner_text("h1")=="Christmas Throwbacks"
    assert page.inner_text("h2#episode")=="Christmas Party"
    assert page.inner_text("#meta")=="Season 2 · Episode 10 · 2005 · 21m"
    assert page.locator("#bulbs > *").count()==49
    initial=page.get_attribute("#stream","href")
    page.keyboard.press("Space")
    assert page.get_attribute("#stream","href")!=initial
    assert page.evaluate("decision.getAnimations().length===0")
    page.keyboard.press("ArrowLeft")
    assert page.get_attribute("#stream","href")==initial
    page.click("#find")
    page.fill("#findTitle","M")
    for key in ["w","Space","m","ArrowLeft"]:page.keyboard.press(key)
    assert page.input_value("#findTitle").lower()=="mw m"
    assert page.get_attribute("#stream","href")==initial and page.evaluate("!jazz.enabled")
    page.click('[data-do="close"]')
    page.wait_for_function("document.activeElement===stream")
    page.keyboard.press("w")
    assert page.inner_text("#count")=="1 of 49 lights"
    page.click("#undo")
    assert page.inner_text("#count")=="0 of 49 lights"
    print('PASS hierarchy, direct link, shortcuts, Find, reduced motion and Undo')

    page.click("#filters")
    page.check('input[value=netflix]')
    page.check("input[name=quick]")
    assert "6 unwatched" in page.inner_text("#applyFilters")
    page.click("#applyFilters")
    page.reload()
    assert page.evaluate("db.filters.quick && db.filters.services[0]==='netflix'")
    for i in range(6):
        assert page.evaluate("db.pick.show.id==='seinfeld' && !db.watched(db.pick.id)")
        assert "netflix.com" in page.get_attribute("#stream","href")
        page.keyboard.press("w")
    assert "0 unwatched" in page.inner_text("#pool") and page.is_visible("#resetFilters")
    page.click("#resetFilters")
    assert page.inner_text("#pool")=="Pool: 41 unwatched" and "Netflix" not in page.inner_text("#stream")
    page.click("#filters")
    page.check("input[name=kids]")
    page.check("input[value=netflix]")
    assert page.is_disabled("#applyFilters") and "0 unwatched" in page.inner_text("#applyFilters")
    page.uncheck("input[value=netflix]")
    page.click("#applyFilters")
    assert "Kid-Friendly" in page.inner_text("#vibes")
    page.click("#filters");page.click("#clearFilters")
    print('PASS persisted provider constraints, quick, kids, exhaustion and one-click reset')

    bulb=page.locator("#bulbs .lit").first
    bulb.hover()
    assert "The Red Dot" in page.inner_text("#bulbName")
    bulb.click()
    assert page.inner_text("#episode")=="The Red Dot"
    assert page.locator("#bulbs button[tabindex='0']").count()==1
    page.click("#lights")
    assert page.locator(".seasonRows button").count()==6
    page.click('[data-do=unlit]')
    assert page.locator(".seasonRows button").count()==43
    page.click('[data-do="light:29"]')
    assert page.get_attribute("#stream","data-part")=="2"
    page.click("#shake");page.reload();page.click("#previous")
    assert page.get_attribute("#stream","data-part")=="2"
    page.keyboard.press("w")
    assert page.inner_text("#undo")=="Undo part 2"
    page.click("#undo")
    assert page.inner_text("#count")=="6 of 49 lights"
    page.keyboard.press("w")
    assert page.inner_text("#count")=="7 of 49 lights"
    print('PASS bulb hover, direct jump, Lit/Unlit, out-of-order multipart, Previous and Undo')

    page.evaluate("""()=>{Object.defineProperty(navigator,'clipboard',
      {value:{writeText:async value=>{window.copied=value}}})}""")
    page.click("#lights");page.click('[data-do=sync]')
    link=page.evaluate("copied")
    query=parse_qs(urlsplit(link).query)
    assert list(query)==["lights"] and len(query["lights"][0])==10
    assert not urlsplit(link).fragment
    bits=page.evaluate("[...db.lightBits()]")
    other=home(touch=True)
    other.evaluate("""()=>{
      db.add({title:'Our local show', eps:[{s:1,e:1,title:'Birthday',year:2001}]})
      db.mark(db.shows.at(-1).list[0].id,true)
      db.mark('monk-7-9',true)
      db.mark('the-office-3-10',true,1)
      db.enable('coach',false)
      db.favorite('psych',true)
      db.setServices(['peacock'])
    }""")
    other.goto(link+'&via=sms#the-office')
    assert other.inner_text('#sheetTitle')=='Shared season lights'
    assert other.evaluate('db.lightBits().size')==2
    other.tap("#mergeLights")
    other.wait_for_url(root+'?via=sms#the-office')
    other.wait_for_function("sheetTitle.textContent==='The Office'")
    assert other.evaluate("[...db.lightBits()]")==sorted(bits+[28,48])
    assert other.evaluate("db.watched('the-office-3-10')")
    other.goto(link);other.tap("#replaceLights")
    other.wait_for_url(root)
    assert other.evaluate("[...db.lightBits()]")==bits
    other.reload()
    assert other.evaluate("db.partWatched('the-office-3-10',2)&&!db.partWatched('the-office-3-10',1)")
    for suffix in ['?lights=bad', '?lights=AAAAAAAAAg','?lights=AAAAAAAAAA&lights=AAAAAAAAAA']:
        other.goto(root+suffix)
        other.wait_for_url(root)
        assert other.evaluate("[...db.lightBits()]")==bits and not other.is_visible("#sheet")
    other.goto(root+'?lights=AAAAAAAAAA')
    other.tap('[data-do="close"]')
    other.wait_for_url(root)
    assert other.evaluate("[...db.lightBits()]")==bits
    other.tap("#lights");other.tap('[data-do=seasonReset]')
    other.tap('[data-do=progress]')
    assert other.evaluate("[...db.lightBits()]")==bits
    other.tap('[data-do=seasonReset]');other.tap('#confirmReset')
    assert other.evaluate("db.lightBits().size===0 && db.watched(db.shows.at(-1).list[0].id)")
    assert other.evaluate("db.shows.find(s=>s.id==='coach').off&&db.favorites[0]==='psych'&&db.services[0]==='peacock'")
    print('PASS two profiles, share payload, confirmation, merge, replace, cancel, cleanup, hash routes, malformed links and reset isolation')

    other.goto(link)
    tab=other.context.new_page();tab.goto(root)
    tab.evaluate("db.mark('modern-family-1-10',true)")
    other.wait_for_function("db.lightBits().size===1")
    other.tap('#mergeLights');other.wait_for_url(root)
    assert other.evaluate("[...db.lightBits()]")==[0]+bits
    other.goto(link)
    other.evaluate("""()=>{const set=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,v){if(k.includes('watched'))throw Error('quota');return set.call(this,k,v)}}""")
    other.tap("#replaceLights")
    assert "Unable to save" in other.inner_text("#message") and other.is_visible("dialog")
    assert other.evaluate("[...db.lightBits()]")==[0]+bits
    print('PASS cross-tab change during import and failed-write rollback')
    page.context.close();other.context.close()

    motion=home(reduced=False)
    assert motion.evaluate("""()=>{
      const prior=stream.href
      shake.click()
      return stream.href!==prior && decision.getAnimations().length===1
        && document.elementFromPoint(...['x','y'].map(k=>{const r=stream.getBoundingClientRect()
        return k==='x'?r.x+r.width/2:r.y+r.height/2}))===stream
    }""")
    motion.context.close()
    print('PASS animated shake immediately changes the actionable link')
    assert not errors,errors


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server,sync_playwright() as driver:
        Thread(target=server.serve_forever,daemon=True).start()
        name=sys.argv[1] if len(sys.argv)>1 else 'chromium'
        browser=getattr(driver,name).launch(executable_path=os.getenv(name.upper()+'_PATH'))
        try:
            print(name,browser.version)
            run(browser,f'http://127.0.0.1:{server.server_port}/')
        finally:
            browser.close()
            server.shutdown()
