"""Check every built-in card at normal text size using local assets."""
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

SIZES = [
    (320, 568), (375, 630), (375, 667), (390, 700), (390, 844), (430, 932),
    (540, 720), (768, 1024), (820, 1180), (568, 320), (667, 375), (740, 360),
    (844, 390), (896, 414), (932, 430), (810, 620), (1024, 600), (1024, 768),
    (1366, 768), (1440, 900), (1920, 1080), (3840, 2160)
]


def sweep(browser):
    errors = []
    page = browser.new_page(reduced_motion="reduce", has_touch=True)
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(Path("index.html").resolve().as_uri())
    page.evaluate("""()=>{
        db.mark("the-office-2-10",true)
        db.mark("the-office-7-11",true,1)
    }""")
    cards = page.evaluate("db.all.length")
    assert cards > 47 and page.locator("#bulbs > *").count() == cards + 2
    for w, h in SIZES:
        page.set_viewport_size(dict(width=w,height=h))
        issues = page.evaluate("""()=>{
            const failures=[]
            const strip=document.getElementById('bulbs')
            const rows=new Set([...strip.children].map(el=>el.offsetTop))
            const columns=Number(getComputedStyle(strip).getPropertyValue('--columns'))
            if(!columns||rows.size!==Math.ceil(strip.children.length/columns))
                failures.push(['unexpected light wrapping',rows.size,columns])
            for(const ep of db.all){
                db.select(ep.id)
                const root=document.documentElement
                if(root.scrollHeight>innerHeight+1 || root.scrollWidth>innerWidth+1)
                    failures.push([ep.id,'overflow',root.scrollHeight,root.scrollWidth])
                if(world.offsetHeight<140)failures.push([ep.id,'globe',world.offsetHeight])
                const show = document.querySelector('#showName').offsetWidth?'showName':'showLabel'
                if(stream.getBoundingClientRect().bottom > watch.getBoundingClientRect().top + 1)
                    failures.push([ep.id,'watch above stream'])
                for(const id of [show,'lights','filters','globe','shake','stream',
                                 'watch','previous','sound','browse']){
                    const el=document.getElementById(id), r=el.getBoundingClientRect()
                    if(id==='previous'&&!db.previous&&el.hidden&&el.disabled)continue
                    const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
                    if(!el.contains(hit))failures.push([ep.id,id,hit?.id])
                }
            }
            return failures
        }""")
        assert not issues, (w, h, issues[:5])
    assert not errors, errors
    print('PASS', len(SIZES), 'viewports ×', cards, 'cards, page fit, lights, globe size and control hit tests')


if __name__ == '__main__':
    with sync_playwright() as driver:
        engine = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
        browser = getattr(driver,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'))
        try:
            print(engine, browser.version)
            sweep(browser)
        finally:
            browser.close()
