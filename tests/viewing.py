"""Run after node build.cjs. Requires Python Playwright and Chromium.
Set CHROMIUM_PATH to use a local binary. No live provider requests.
"""
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def copyfile(self, source, output):
        try:
            super().copyfile(source, output)
        except (BrokenPipeError, ConnectionResetError):
            pass  # The page can close while loading an image.

    def log_message(self, *args):
        pass


def launch(page, anchor, keyboard=False):
    destination = anchor.get_attribute("href")
    assert destination.startswith("https://") and anchor.get_attribute("target") == "_blank"
    with page.expect_popup() as popup:
        if keyboard:
            anchor.press("Enter")
        else:
            anchor.tap()
    target = popup.value
    target.wait_for_load_state("domcontentloaded")
    assert target.url == destination and target.evaluate("opener === null")
    target.close()
    page.bring_to_front()
    assert not page.locator("#sheet").is_visible()
    return destination


def flows(context, url):
    page = context.new_page()
    page.goto(url)
    stream = page.locator("#stream")
    showing = lambda: stream.get_attribute("data-episode")
    progress = lambda: page.evaluate("db.all.filter(e=>db.watched(e.id)).map(e=>e.id)")
    page.evaluate("db.select('the-office-2-10')")
    first = showing()
    assert first == "the-office-2-10"
    launch(page, stream)
    assert progress() == [] and showing() == first
    other = context.new_page()
    other.goto(url)
    other.evaluate("db.select('monk-5-9')")
    page.wait_for_function("db.pick.id==='monk-5-9'")
    page.reload()
    assert showing() == first and progress() == []
    page.tap("#watch")
    assert progress() == [first] and showing() == "monk-5-9"
    assert page.evaluate("document.activeElement.id") == "stream"
    assert page.evaluate("""()=>{
        const r=shake.getBoundingClientRect()
        return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2).closest('button')===shake
    }""")
    page.tap("#shake", timeout=1500)
    assert showing() != "monk-5-9"
    page.reload()
    page.tap("#undo")
    assert progress() == []
    other.close()
    print("PASS intercepted home launch, cross-tab return, immediate shake and reload undo")

    page.evaluate("db.select('the-office-2-10')")
    page.tap("#more")
    apple = page.locator('article a[href^="https://tv.apple.com"]')
    assert "options" in apple.inner_text()
    href = launch(page, apple, keyboard=True)
    page.reload()
    assert stream.get_attribute("href") == href and showing() == first
    assert page.inner_text("#previous") == "Skip"
    page.tap("#previous")
    assert showing() != first and not progress()
    page.tap("#previous")
    assert showing() == first
    page.tap("#browse")
    page.tap("[data-do=find]")
    page.fill("#findTitle", "The Strike")
    launch(page, page.locator('.localEpisode[data-episode="seinfeld-9-10"]'), keyboard=True)
    page.reload()
    assert showing() == "seinfeld-9-10"
    page.tap("#previous")
    assert showing() == first and not progress()
    print("PASS keyboard Details and Find launches, exact alternate, Skip and Previous")

    for story in ["the-office-3-10", "the-office-7-11"]:
        page.tap("#showName")
        launch(page, page.locator('article a[data-episode="'+story+'"]'))
        assert showing() == story and stream.get_attribute("data-part") == "1"
        page.tap("#watch")
        assert not progress() and stream.get_attribute("data-part") == "2"
        page.tap("#undo")
        assert not progress() and stream.get_attribute("data-part") == "1"
        page.tap("#watch")
        page.reload()
        assert showing() == story and "Part 2" in page.inner_text("#meta")
        part2 = launch(page, stream)
        assert "part-2-episode" in part2 and not progress()
        page.tap("#watch")
        assert progress() == [story] and page.inner_text("#count").startswith("2 of ")
        assert showing() != story
        page.tap("#undo")
        assert not progress()
        assert page.inner_text('#count').startswith('1 of ') and page.evaluate('id=>db.partWatched(id,1)',story)
        page.evaluate('id=>db.mark(id,false,1)',story)
    print("PASS both multipart stories, part undo, reload, second link and two lights")

    page.tap("#browse")
    page.tap('[data-do="show:seinfeld"]')
    page.tap('[data-do="favorite:seinfeld"]')
    page.tap('[data-do="browse"]')
    assert page.inner_text(".favorites") and page.locator('.favorites [data-do="show:seinfeld"]').count() == 1
    page.tap('[data-do="settings"]')
    assert page.locator("#services input").count() == 8
    page.locator('[data-service="peacock"]').press("ArrowDown")
    assert page.evaluate("document.activeElement.dataset.service") == "hulu"
    for service in ["hulu", "netflix", "paramount"]:
        page.tap('[data-service="'+service+'"]')
    page.tap('[data-first="netflix"]')
    page.reload()
    assert page.evaluate("[db.services,db.favorites]") == [["netflix", "hulu", "paramount"], ["seinfeld"]]
    page.evaluate("db.select('seinfeld-9-10')")
    assert "Netflix series" in page.inner_text("#stream")
    page.tap("#showName")
    page.tap('[data-do="favorite:seinfeld"]')
    page.tap('[data-do="enable:seinfeld"]')
    launch(page, page.locator('article a[data-episode="seinfeld-9-10"]'))
    assert "Outside rotation" in page.inner_text("#meta")
    page.tap("#watch")
    assert page.evaluate("db.watched('seinfeld-9-10')&&db.shows.find(s=>s.id==='seinfeld').off")
    assert not page.evaluate("db.favorites") and not progress()
    page.tap("#undo")
    print("PASS ordered service preferences, favorite shortcut and disabled show")

    launch(page, stream)
    page.evaluate("""()=>{
        const key='xmas-episodes-viewing-v1'
        const v=JSON.parse(sessionStorage.getItem(key))
        v.pending.title='Removed title'
        sessionStorage.setItem(key,JSON.stringify(v))
    }""")
    page.reload()
    assert page.evaluate("!JSON.parse(sessionStorage.getItem('xmas-episodes-viewing-v1')).pending")
    assert not progress()
    print("PASS stale pending identity retired")



def duplicate_presses(context, url):
    page = context.new_page()
    page.goto(url)
    for touch in [False, True]:
        for ep in ["the-office-2-10", "the-office-3-10"]:
            page.evaluate("ep=>{db.reset();db.select(ep)}", ep)
            page.reload()
            if touch:
                rect = page.locator("#watch").bounding_box()
                for offset in [0, 9]:
                    page.touchscreen.tap(rect["x"] + rect["width"]/2 + offset, rect["y"] + rect["height"]/2)
            else:
                page.dblclick("#watch")
            marks = page.evaluate("db.all.filter(e=>db.watched(e.id)).map(e=>e.id)")
            if ep == "the-office-2-10":
                assert marks == [ep], (touch, marks)
                page.tap("#undo")
                page.tap("#previous")
                assert page.evaluate("db.pick.id") == ep and not page.evaluate("db.watched(db.pick.id)")
            else:
                assert not marks and page.locator("#stream").get_attribute("data-part") == "2"
    print("PASS fast mouse / touch double activation and Previous after undo")


def dismissals(context, url):
    page = context.new_page()
    page.goto(url)
    original = page.evaluate("db.pick.id")
    for title, target in [("The Strike", "#previous"), ("The Toaster", "#globe")]:
        page.tap("#browse")
        page.tap("[data-do=find]")
        page.fill("#findTitle", title)
        anchor = page.locator(".localEpisode").first
        episode = anchor.get_attribute("data-episode")
        launch(page, anchor)
        assert page.locator("#stream").get_attribute("data-episode") == episode
        page.tap(target)
        page.reload()
        assert page.evaluate("db.pick.id") == original
        assert page.evaluate("""id=>!db.watched(id)&&
          JSON.parse(localStorage.getItem('xmas-episodes-offers-v1')).ids.includes(id)""", episode)
    page.tap("#browse")
    page.tap("[data-do=find]")
    page.fill("#findTitle", "The Race")
    launch(page, page.locator(".localEpisode").first)
    other = context.new_page()
    other.goto(url)
    other.evaluate("db.enable('seinfeld',false)")
    page.wait_for_function("stream.dataset.episode===db.pick.id")
    other.evaluate("db.enable('seinfeld',true)")
    page.reload()
    assert page.locator("#stream").get_attribute("data-episode") == original
    other.close()
    print("PASS Skip and globe retire pending offers, cross-tab disable and re-enable clear them")


def recovery(context, url):
    page = context.new_page()
    page.add_init_script("""const original=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k.includes('watched')&&!window.canSave)throw Error('quota')
        return original.call(this,k,v)
      }""")
    page.goto(url)
    page.evaluate("db.select('the-office-2-10')")
    page.tap("#watch")
    assert page.locator(".mast #retry").is_visible()
    assert page.evaluate("notice.getBoundingClientRect().bottom<innerHeight")
    page.tap("#notice summary")
    assert page.locator("#notice details div").is_visible()
    page.tap("#browse")
    assert page.locator("#sheet #retry").is_visible()
    page.evaluate("window.canSave=true")
    page.tap("#retry")
    assert not page.locator("#notice").is_visible()
    page.reload()
    assert page.evaluate("db.watched('the-office-2-10')")
    print("PASS quota failure, warning details in header, retry in dialog and saved mark")


def continuations(context, url):
    page = context.new_page()
    page.goto(url)
    page.evaluate("db.select('the-office-3-10')")
    page.tap("#watch")
    page.tap("#showName")
    page.tap('[data-do="choose:the-office-7-11"]')
    page.tap("#watch")
    page.reload()
    assert page.locator("#stream").get_attribute("data-part") == "2"
    page.tap("#previous")
    assert page.evaluate("stream.dataset.episode==='the-office-3-10'&&stream.dataset.part==='2'")
    page.tap("#browse")
    page.tap("[data-do=find]")
    page.fill("#findTitle", "Classy Christmas")
    assert page.locator(".localEpisode").first.get_attribute("data-part") == "2"
    assert not page.evaluate("db.all.some(e=>db.watched(e.id))")
    print("PASS independent multipart continuation after reload, Previous and Find")


def geometry(context, url):
    page = context.new_page()
    page.goto(url)
    # A complete single creates the global Undo control. Multipart progress is tested separately.
    page.evaluate("db.select('the-office-2-10')")
    page.tap("#watch")
    assert not page.evaluate("""()=>db.add({title:'W'.repeat(80),
        eps:[{s:40,e:60,title:'W'.repeat(90),year:2025}]})""")
    for width, height in [(320, 568), (375, 630), (390, 700), (390, 844),
                          (540, 720), (844, 390), (768, 1024), (1366, 768), (1920, 1080)]:
        page.set_viewport_size({"width": width, "height": height})
        failures = page.evaluate("""()=>{
          const failures=[]
          for(const e of db.all){
            db.select(e.id)
            if(stream.getAttribute('href')!==db.links(e)[0].url)failures.push(e.id+' href')
            for(const id of ['stream','watch','shake','previous','undo','more']){
              const el=document.getElementById(id),r=el.getBoundingClientRect()
              if(id==='undo'&&el.hidden&&watch.textContent.includes('Undo'))continue
              if(r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1||
                !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
                failures.push(e.id+' '+id)
            }
          }
          return failures
        }""")
        assert not failures, (width, height, failures)
    print("PASS all built-in and maximum-length custom handoffs and control hit tests at nine viewport sizes")


def navigation(context, url):
    page=context.new_page()
    page.goto(url)
    page.keyboard.press('ArrowDown')
    assert page.evaluate('document.activeElement.id') == 'stream'
    page.tap('#browse')
    page.tap('[data-do="show:the-office"]')
    row=page.locator('[data-do="detail:the-office-9-9"]')
    row.scroll_into_view_if_needed()
    top=page.locator('#sheet').evaluate('(el)=>el.scrollTop')
    assert top>0
    row.tap()
    page.wait_for_url('**/#details')
    page.go_back()
    page.wait_for_selector('[data-do="detail:the-office-9-9"]')
    assert page.evaluate('document.activeElement.dataset.do')=='detail:the-office-9-9'
    assert abs(page.locator('#sheet').evaluate('(el)=>el.scrollTop')-top)<=1
    page.go_forward()
    page.wait_for_selector('[data-do="read:the-office-9-9"]')
    page.tap('[data-do="settings"]')
    page.focus('input[data-service="hulu"]')
    page.keyboard.press('Enter')
    assert page.evaluate('db.services')==['hulu']
    page.tap('[data-do="close"]')
    page.evaluate("db.select('the-office-3-10')")
    page.tap('#more')
    first=page.locator('article a[href^="https://tv.apple.com"][data-part="1"]')
    original=launch(page,first)
    page.tap("#watch")
    assert 'tv.apple.com' in page.get_attribute('#stream','href')
    page.tap('#undo')
    assert page.get_attribute('#stream','href')==original
    page.close()
    print('PASS first directional focus, Back/Forward, service Enter and multipart provider undo')


def run(browser, url, check):
    context = browser.new_context(viewport={"width": 375, "height": 630},
                                  reduced_motion="reduce", has_touch=True)
    context.set_default_timeout(5000)
    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(url)
                  else route.fulfill(body="Mock provider page", content_type="text/html"))
    errors = []
    context.on("page", lambda p: p.on("pageerror", lambda error: errors.append(str(error))))
    context.clock.set_fixed_time(datetime(2026, 12, 13, tzinfo=timezone.utc))
    check(context, url)
    assert not errors, errors
    context.close()


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        for check in [flows, duplicate_presses, dismissals, recovery, continuations, navigation, geometry]:
            run(browser, f"http://127.0.0.1:{server.server_port}/", check)
        browser.close()
        server.shutdown()
