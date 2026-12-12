import json, sys, subprocess, time, re, datetime, os
from playwright.sync_api import sync_playwright

from pathlib import Path
import hashlib, struct
BASE = sys.argv[1].rstrip("/") + "/"
if not BASE.startswith(("https://","http://")): raise SystemExit("Supply the site address.")
Path("shots").mkdir(exist_ok=True)
SPEECH = """
window.__spoken=[];
Object.defineProperty(window,'speechSynthesis',{value:{cancel(){},speak(u){window.__spoken.push(u.text)}}});
"""
def picture(p):
    with p.expect_download() as dl:
        p.click("#share")
    f=dl.value
    data=f.path().read_bytes()
    return f.suggested_filename.endswith(".png") and data[:8]==bytes.fromhex("89504e470d0a1a0a") and struct.unpack(">II",data[16:24])==(1080,1350)

SPY = """
window.__beh=[];
(function(){var a=window.scrollTo;window.scrollTo=function(o){window.__beh.push(o&&o.behavior||'none');return a.apply(this,arguments)};
var b=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(o){window.__beh.push(o&&o.behavior||'none');return b.apply(this,arguments)};
var c=Element.prototype.scrollBy;Element.prototype.scrollBy=function(o){window.__beh.push(o&&o.behavior||'none');return c.apply(this,arguments)};})();
"""
results = []
def check(name, ok, info=""):
    results.append((name, bool(ok), info))
    print(("PASS " if ok else "FAIL ") + name + (("  | " + str(info)) if info else ""), flush=True)

def ctx(browser, w, h, reduced=True, speech=False, spy=False, storage=None, fixed=None, scheme="dark", touch=False):
    c = browser.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce" if reduced else "no-preference", color_scheme=scheme, has_touch=touch, device_scale_factor=1)
    if os.getenv("PREVIEW_LINK"):
        c.request.get(os.environ["PREVIEW_LINK"])
    if speech: c.add_init_script(SPEECH)
    if spy: c.add_init_script(SPY)
    if storage:
        c.add_init_script("(function(){var s=%s;for(var k in s)localStorage.setItem(k,s[k])})();" % json.dumps(storage))
    if fixed:
        c.add_init_script("(function(){var R=Date,t=%d;function D(a,b,c,d,e,f,g){if(!(this instanceof D))return new R(t).toString();var n=arguments.length;return n===0?new R(t):n===1?new R(a):new R(a,b,c||1,d||0,e||0,f||0,g||0)}D.prototype=R.prototype;D.now=function(){return t};D.parse=R.parse;D.UTC=R.UTC;window.Date=D})();" % fixed)
    p = c.new_page()
    errs = []
    p.on("pageerror", lambda e: errs.append(str(e)))
    p.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and "favicon" not in m.text else None)
    return c, p, errs

def go(p, hash=""):
    p.goto(BASE + hash)
    p.wait_for_function("document.fonts.status==='loaded'")
    p.wait_for_timeout(250)

def shake(p, reduced=True):
    p.click("#globe")
    p.wait_for_timeout(250 if reduced else 2300)

def ids(p):
    return p.evaluate("Array.from(new Set(Array.from(document.querySelectorAll('.card.ep')).map(c=>c.dataset.focus)))")

def main(which):
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        probe=b.new_context()
        if os.getenv("PREVIEW_LINK"): probe.request.get(os.environ["PREVIEW_LINK"])
        page=probe.request.get(BASE)
        html=page.text()
        if not page.ok or 'var SHOWS=' not in html: raise RuntimeError("Site did not return the app")
        if "static" in which:
            script=html.split("<script>")[1].split("</script>")[0]
            check("inline script parses",subprocess.run(["node","--check"],input=script,text=True).returncode==0)
            check("original shows, notes, six picks, tropes and keys",hashlib.sha256(html[html.index("var SHOWS="):html.index("var MAXSHOWS")].encode()).hexdigest()=="dc2982e49047bcb248b879b928647f35efc1ac91ccebe624042d9c5fc8c1e7a6")
            check("no host dependencies", "window.claude" not in html and "claude:search" not in html)
            for asset in ["globe.jpg","favicon.png"]:
                a=probe.request.get(BASE+asset)
                check(asset,a.ok and a.headers["content-type"].startswith("image/") and asset in html)
            check("zero U+2014", "—" not in html)
            emoji = re.findall(r"[\U0001F000-\U0001FAFF☀-➿️]", html)
            check("zero emoji", not emoji, emoji[:5])
            fams = set(re.findall(r"family=([A-Za-z+]+)", html))
            check("three font families", len(fams) == 3, sorted(fams))
            check("no prefers-color-scheme rule", "prefers-color-scheme" not in html)
            for k in ["xmas-episodes-watched-v1", "xmas-episodes-bingo-v1", "xmas-episodes-custom-v1", "xmas-episodes-sound-v1","xmas-episodes-off-v1","xmas-episodes-tonight-v1"]:
                check("key kept " + k, k in html)
            tro = json.loads(re.search(r"var TROPES=(\[.*?\]);", html).group(1))
            check("28 tropes, each 22 characters or fewer", len(tro) == 28 and max(map(len, tro)) <= 22, max(map(len, tro)))

        if "links" in which:
            c,p,errs=ctx(b,618,672)
            go(p,"#modern-family")
            check("Modern Family episode links",p.locator("#detail .watch a").count()==12)
            check("Apple TV and Peacock",p.locator("#detail .watch a").nth(1).get_attribute("href").startswith("https://tv.apple.com/us/episode/undeck-the-halls/") and "/undeck-the-halls-" in p.locator("#detail .watch a").first.get_attribute("href"))
            for width in (320,390,618,1440):
                p.set_viewport_size({"width":width,"height":844})
                p.wait_for_timeout(100)
                check("even lights %d"%width,p.evaluate("""()=>{
                  let rows={},widths=new Set();
                  document.querySelectorAll('#lights .bulb').forEach(b=>{let r=b.getBoundingClientRect();rows[r.y]=(rows[r.y]||0)+1;widths.add(Math.round(r.width))});
                  let n=Object.values(rows);return widths.size===1&&Math.max(...n)-Math.min(...n)<=1
                }"""))
            p.click("#snd");p.click("#snd")
            check("sound setting survives music toggle",p.evaluate("localStorage.getItem('xmas-episodes-sound-v1')==='true'") and not errs,errs)
            c.close()

        if "flows" in which:
            c,p,errs=ctx(b,390,844,touch=True)
            c.add_init_script("""Object.defineProperty(window,'speechSynthesis',{value:null});
            navigator.canShare=o=>o.files.length===1;
            navigator.share=async o=>{let f=o.files[0],b=await createImageBitmap(f);window.shared=[f.type,b.width,b.height]}""")
            go(p);shake(p)
            check("speech hidden when unsupported",not p.is_visible("#say"))
            p.tap("#share"); p.wait_for_function("window.shared")
            check("phone file share",p.evaluate("shared")==["image/png",1080,1350])
            p.fill("#addName","Frasier (1993)");p.click("#addBtn")
            p.wait_for_function("!document.querySelector('#addBtn').disabled")
            check("TVmaze lookup", "Miracle on Third or Fourth Street" in p.inner_text("#matches"))
            if p.is_visible("#matches button"):
                p.click("#matches button")
                saved=p.evaluate("JSON.parse(localStorage.getItem('xmas-episodes-custom-v1'))")
                check("save TVmaze results",saved[0]["title"]=="Frasier" and saved[0]["eps"][0]["s"]==1 and saved[0]["eps"][0]["e"]==12)
            p.route("**/api/episodes?*",lambda r:r.fulfill(json={"title":"Test","episodes":[{"s":0,"e":1,"title":"bad"},{"s":1,"e":2,"title":"<img src=x onerror=window.bad=1>"},{"s":1,"e":2,"title":"dup"}]}))
            p.fill("#addName","Test");p.click("#addBtn");p.wait_for_selector("#matches input")
            check("filter unsafe and duplicate results",p.locator("#matches input").count()==1 and not p.locator("#matches img").count() and not errs,errs)
            c.close()

            for (w, h) in [(1440, 900), (390, 844)]:
                c, p, errs = ctx(b, w, h, reduced=False, speech=True)
                go(p)
                n = p.evaluate("({cards:document.querySelectorAll('.card').length,bulbs:document.querySelectorAll('#lights .bulb:not(.gap)').length,sub:document.querySelector('#sub').textContent,cap:document.querySelector('#lightsCap').textContent,small:document.querySelector('#gText small').textContent})")
                check("load %dx%d: 49 bulbs, cards, first-visit subtitle" % (w, h), n["bulbs"] == 49 and n["cards"] >= 15 and n["sub"] == "49 episodes. Nine shows. One couch." and n["small"] == "Tap the glass", n)
                shake(p, False)
                st = p.evaluate("""({live:document.querySelector('#live').textContent,h2:document.querySelector('#tonight h2').textContent,first:document.querySelector('#tonight').firstElementChild.tagName,
                  small:document.querySelector('#gText small').textContent,strong:document.querySelector('#gText strong').textContent,
                  watch:document.querySelector('#tonight a.btn').href,wtxt:document.querySelector('#tonight a.btn').textContent,
                  cardTop:document.querySelector('#tonight').getBoundingClientRect().top,bottom:document.querySelector('#tonight').getBoundingClientRect().bottom,top:document.querySelector('#stage').getBoundingClientRect().top,
                  cardLeft:document.querySelector('#tonight').getBoundingClientRect().left,globeRight:document.querySelector('#globe').getBoundingClientRect().right,
                  tele:document.querySelector('.tele').getBoundingClientRect().top,say:!document.querySelector('#say').hidden,share:!document.querySelector('#share').hidden})""")
                check("H-11 live region and first card line carry the title %d" % w, st["h2"] and st["h2"] in st["live"] and st["first"] == "H2", st["live"])
                check("H-14 globe names the show %d" % w, st["small"].startswith("Tonight, ") and st["strong"] == st["h2"], st["small"])
                check("H-15 where to watch link %d" % w, "justwatch.com" in st["watch"] and st["wtxt"] == "Where to watch", st["watch"])
                check("H-13 pick on one screen %d" % w, st["bottom"] <= h + 0.5 and st["top"] >= -0.5, (st["top"], st["bottom"]))
                if w >= 1100:
                    check("H-16 card beside the globe at 1440", st["cardLeft"] >= st["globeRight"], (st["globeRight"], st["cardLeft"], "tele top", st["tele"]))
                check("tts and share controls appear with the capability %d" % w, st["say"] and st["share"])
                p.evaluate("window.picks=0;new MutationObserver(()=>window.picks++).observe(document.querySelector('#live'),{childList:true})")
                # one pick for repeated Enter
                p.focus("#globe")
                for _ in range(4): p.keyboard.press("Enter")
                p.wait_for_timeout(2300)
                check("one pick on repeated Enter",p.evaluate("window.picks")==1)
                check("H-59 back link after second pick %d" % w, p.evaluate("!document.querySelector('#prevPick').hidden"))
                first = st["h2"]; second = p.evaluate("document.querySelector('#tonight h2').textContent")
                p.click("#prevPick"); p.wait_for_timeout(300)
                check("H-59 back to the last one restores it %d" % w, p.evaluate("document.querySelector('#tonight h2').textContent") == first and second != first, (first, second))
                # share picture
                check("H-41 downloaded 1080 by 1350 PNG %d" % w,picture(p))
                p.click("#say"); check("read it to me %d" % w,p.evaluate("window.__spoken.length===1 && __spoken[0].includes(document.querySelector('#tonight h2').textContent)"))
                # watched toggle from the pick card keeps row scroll (H-10)
                p.evaluate("document.querySelector('[data-row=r-all] .scroller').scrollLeft=320"); p.wait_for_timeout(200)
                before = p.evaluate("document.querySelector('[data-row=r-all] .scroller').scrollLeft")
                p.click("#tonight .tog"); p.wait_for_timeout(200)
                after = p.evaluate("document.querySelector('[data-row=r-all] .scroller').scrollLeft")
                check("H-10 row scroll kept after toggle %d" % w, before > 0 and abs(after - before) < 2, (before, after))
                t = p.evaluate("({p:document.querySelector('#tonight .tog').getAttribute('aria-pressed'),name:document.querySelector('#tonight .tog').textContent,lit:document.querySelector('#tLit').textContent,sub:document.querySelector('#sub').textContent})")
                check("H-50 fixed toggle name, H-23 return subtitle %d" % w, t["p"] == "true" and t["name"] == "We watched it" and t["lit"].startswith(("1 of", "2 of")) and "to go. Same couch." in t["sub"], t)
                # reset syncs the pick toggle (H-8)
                p.click("#reset"); p.click("#reset"); p.wait_for_timeout(150)
                t = p.evaluate("({p:document.querySelector('#tonight .tog').getAttribute('aria-pressed'),lit:document.querySelector('#tLit').textContent})")
                check("H-8 reset syncs the pick toggle %d" % w, t["p"] == "false" and t["lit"] == "0 of 49", t)
                # see the show keeps the episode (H-19)
                pick = p.evaluate("document.querySelector('#tonight .tog').dataset.ep")
                p.click("#tonight [data-show]"); p.wait_for_timeout(900)
                m = p.evaluate("(id)=>{var li=document.querySelector('#detail li.mark');if(!li)return null;var r=li.getBoundingClientRect();return {id:li.dataset.row,top:r.top,bottom:r.bottom,ow:getComputedStyle(li).outlineWidth,oc:getComputedStyle(li).outlineColor,main:!!document.querySelector('main #detail.show')&&!!document.querySelector('main .hero')&&!!document.querySelector('main #bingo')}}", pick)
                check("H-19 see the show marks the episode %d" % w, m and m["id"] == pick and m["ow"] == "2px" and m["top"] >= 0 and m["bottom"] <= h, m)
                check("H-44 one main holds hero, show page, bingo %d" % w, m and m["main"] and p.evaluate("document.querySelectorAll('main').length") == 1)
                # show complete celebration path does not throw (H-20), switch (H-40)
                for tg in p.query_selector_all("#detail .tog"): tg.click()
                p.wait_for_timeout(300)
                side = p.evaluate("document.querySelector('#sideN').textContent")
                check("H-20 marking a whole show works %d" % w, side.split(" ")[0] == side.split(" ")[2], side)
                p.click("#onlist"); p.wait_for_timeout(150)
                o = p.evaluate("({sw:document.querySelector('#onlist').getAttribute('aria-checked'),bulbs:document.querySelectorAll('#lights .bulb:not(.gap)').length,focus:document.activeElement.id,stored:localStorage.getItem('xmas-episodes-off-v1')})")
                check("H-40 show switched off leaves the lights %d" % w, o["sw"] == "false" and o["bulbs"] < 49 and o["focus"] == "onlist", o)
                p.click("#onlist"); p.wait_for_timeout(150)
                check("H-40 show switched back on %d" % w, p.evaluate("document.querySelectorAll('#lights .bulb:not(.gap)').length") == 49)
                # All shows goes back (H-43)
                p.click("#back"); p.wait_for_timeout(800)
                hs = p.evaluate("({hash:location.hash,home:!document.querySelector('#home').hidden,detail:document.querySelector('#detail').classList.contains('show')})")
                check("H-43 all shows returns home %d" % w, hs["hash"] in ("", "#") and hs["home"] and not hs["detail"], hs)
                p.go_forward(); p.wait_for_timeout(400)
                check("H-43 the show entry is ahead, not behind %d" % w, p.evaluate("document.querySelector('#detail').classList.contains('show')"))
                p.go_back(); p.wait_for_timeout(400)
                # bingo focus (H-5)
                p.click("#bingo .cell >> nth=5"); p.wait_for_timeout(100)
                bf = p.evaluate("({cell:document.activeElement.getAttribute('data-cell'),pressed:document.activeElement.getAttribute('aria-pressed')})")
                check("H-5 bingo tap keeps focus %d" % w, bf["cell"] == "5" and bf["pressed"] == "true", bf)
                clip = p.evaluate("Array.from(document.querySelectorAll('#bingo .cell')).filter(c=>c.scrollWidth>c.clientWidth+1||c.scrollHeight>c.clientHeight+1).map(c=>c.textContent)")
                fs = p.evaluate("getComputedStyle(document.querySelector('#bingo .cell')).fontSize")
                check("H-35 bingo text 13px or more and not clipped %d" % w, not clip and float(fs[:-2]) >= 13, (fs, clip))
                # jump links (H-21)
                p.click("[data-jump=bingoSec]"); p.wait_for_timeout(900)
                check("H-21 bingo link scrolls to bingo %d" % w, abs(p.evaluate("document.querySelector('#bingoSec').getBoundingClientRect().top")) < 60)
                # manual add (H-40), limits (H-6)
                p.click("#manual summary")
                p.fill("#manForm [name=show]", "Frasier"); p.fill("#manForm [name=season]", "0"); p.fill("#manForm [name=episode]", "9"); p.fill("#manForm [name=eptitle]", "Miracle on Third or Fourth Street")
                p.click("#manForm button"); p.wait_for_timeout(100)
                check("H-6 season 0 refused %d" % w, "season from 1 to 40" in p.evaluate("document.querySelector('#addMsg').textContent"))
                p.fill("#manForm [name=season]", "1"); p.fill("#manForm [name=episode]", "12"); p.click("#manForm button"); p.wait_for_timeout(150)
                a = p.evaluate("({msg:document.querySelector('#addMsg').textContent,bulbs:document.querySelectorAll('#lights .bulb:not(.gap)').length,cards:document.querySelectorAll('[data-row=r-all] .card').length})")
                check("H-40 manual entry adds a show %d" % w, a["bulbs"] == 50 and a["cards"] == 10 and a["msg"].startswith("Added Frasier"), a)
                p.fill("#manForm [name=season]", "1"); p.fill("#manForm [name=episode]", "12"); p.fill("#manForm [name=eptitle]", "Again"); p.click("#manForm button"); p.wait_for_timeout(100)
                check("H-6 repeated episode refused %d" % w, "already on the list" in p.evaluate("document.querySelector('#addMsg').textContent"))
                p.click("[data-row=r-all] .card >> nth=9"); p.wait_for_timeout(700)
                yr = p.evaluate("document.querySelector('#detail .se').textContent")
                check("H-6 a year of 0 is hidden %d" % w, yr == "Season 1, episode 12", yr)
                p.click("#drop"); p.click("#drop"); p.wait_for_timeout(900)
                check("custom show removed %d" % w, p.evaluate("document.querySelectorAll('#lights .bulb:not(.gap)').length") == 49 and p.evaluate("!document.querySelector('#home').hidden"))
                ov = p.evaluate("document.documentElement.scrollWidth-window.innerWidth")
                check("no horizontal overflow %d" % w, ov <= 0, ov)
                check("gate2 zero page errors %dx%d" % (w, h), not errs, errs[:4])
                c.close()

            # reload keeps the pick (H-18), deep link (H-9), two-part wording (H-12)
            c, p, errs = ctx(b, 390, 844)
            go(p); shake(p)
            t1 = p.evaluate("document.querySelector('#tonight h2').textContent")
            p.reload(); p.wait_for_timeout(400)
            t2 = p.evaluate("document.querySelector('#tonight').hidden?null:document.querySelector('#tonight h2').textContent")
            check("H-18 a reload keeps tonight's pick", t1 and t1 == t2, (t1, t2))
            go(p, "#the-office"); p.wait_for_timeout(300)
            d = p.evaluate("({top:document.querySelector('#detail').getBoundingClientRect().top,se:Array.from(document.querySelectorAll('#detail .se')).map(e=>e.textContent)})")
            check("H-9 a show link opens on the show page", abs(d["top"]) < 4, d["top"])
            check("H-12 two-part episodes read 'episodes 10 and 11'", any("episodes 10 and 11" in s for s in d["se"]) and not any("episode 10 and 11" in s for s in d["se"]), d["se"][1])
            check("H-61 show lights label", p.evaluate("document.querySelector('.d-main .cap').textContent") == "Lights for this show.")
            check("zero errors in reload and deep link", not errs, errs[:3]); c.close()

            # shake rules without reduced motion: one shake per tap, none on vertical swipe, feedback on a short drag (H-17)
            c, p, errs = ctx(b, 390, 844, reduced=False)
            go(p)
            box = p.evaluate("(()=>{var r=document.querySelector('#globe').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()")
            p.mouse.move(box["x"], box["y"]); p.mouse.down(); p.mouse.move(box["x"], box["y"] + 40, steps=4); p.mouse.move(box["x"] + 2, box["y"] + 90, steps=4); p.mouse.up(); p.wait_for_timeout(300)
            check("no shake on a vertical swipe", p.evaluate("document.querySelector('#hint').textContent") == "Tap the globe, or drag it side to side.")
            p.mouse.move(box["x"], box["y"]); p.mouse.down(); p.mouse.move(box["x"] + 40, box["y"], steps=5); p.mouse.up(); p.wait_for_timeout(150)
            check("H-17 a 40 pixel drag starts a shake", p.evaluate("document.querySelector('#hint').textContent") == "Shaking…")
            p.mouse.click(box["x"], box["y"]); p.mouse.click(box["x"], box["y"]); p.wait_for_timeout(2400)
            n1 = p.evaluate("document.querySelector('#tonight h2').textContent")
            p.wait_for_timeout(1200)
            check("one shake for each tap", n1 == p.evaluate("document.querySelector('#tonight h2').textContent") and p.evaluate("document.querySelector('#hint').textContent") == "Shake again for another.")
            p.mouse.click(box["x"], box["y"], button="right"); p.wait_for_timeout(200)
            check("H-52 a right button press gives no shake", p.evaluate("document.querySelector('#hint').textContent") == "Shake again for another.")
            p.evaluate("document.querySelector('#bingo').scrollIntoView()")
            p.wait_for_timeout(300)
            snap=p.evaluate("document.querySelector('#globeCv').toDataURL()")
            p.wait_for_timeout(250)
            check("offscreen snow stops",snap==p.evaluate("document.querySelector('#globeCv').toDataURL()"))
            check("zero errors in shake rules", not errs, errs[:3]); c.close()

        if "data" in which:
            evil = "<img src=x onerror=window.__pwned=1>"
            bad = [{"id": "c-evil1", "title": "Evil one", "hue": "red;\"><script>window.__pwned=1</script>", "motif": "star\"><img src=x onerror=window.__pwned=1>", "eps": [{"s": evil, "e": 2, "title": "A", "year": evil}]},
                   {"id": "c-evil2", "title": "Evil two", "hue": "#123456", "motif": "\"onload=\"window.__pwned=1", "eps": [{"s": 1, "e": 2, "title": "T" + evil, "year": evil, "line": evil, "pair": evil}]},
                   {"id": "c-evil3", "title": evil, "hue": "#12345\"onmouseover=\"window.__pwned=1", "motif": "bell", "eps": [{"s": 2, "e": 3, "title": "B", "year": "<script>window.__pwned=1</script>"}, {"s": 2, "e": 3, "title": "again", "year": 0}, {"s": 1.5, "e": 1, "title": "frac"}, {"s": 2, "e": 4, "title": 7}]},
                   {"id": "c-evil4\"><script>window.__pwned=1</script>", "title": "Evil four", "hue": "#fff", "motif": "x", "eps": [{"s": 1, "e": 1, "title": "C", "year": 1999}]}]
            cases = {"scripts in year, s, motif, hue": {"xmas-episodes-custom-v1": json.dumps(bad)},
                     "object in place of a list": {"xmas-episodes-custom-v1": '{"a":1}', "xmas-episodes-watched-v1": '{"x":true}', "xmas-episodes-off-v1": '"nope"'},
                     "bingo record with no m": {"xmas-episodes-bingo-v1": json.dumps({"c": list(range(16))})},
                     "bingo and tonight garbage": {"xmas-episodes-bingo-v1": '{"c":"x","m":5}', "xmas-episodes-tonight-v1": '{"id":["a"],"date":3}', "xmas-episodes-sound-v1": '"loud"'}}
            for name, st in cases.items():
                c, p, errs = ctx(b, 1440, 900, storage=st)
                go(p)
                for sel in ["[data-row=r-all] .card >> nth=9", "[data-row=r-all] .card >> nth=10"]:
                    if p.query_selector(sel):
                        p.click(sel); p.wait_for_timeout(200); p.click("#back"); p.wait_for_timeout(700)
                shake(p)
                r = p.evaluate("({pw:window.__pwned||0,cards:document.querySelectorAll('[data-row=r-all] .card').length,bulbs:document.querySelectorAll('#lights .bulb:not(.gap)').length,cells:document.querySelectorAll('#bingo .cell').length,globe:document.querySelector('#globeCv').width,pick:!document.querySelector('#tonight').hidden,imgs:document.querySelectorAll('img,script:not(:last-of-type)').length})")
                ok = r["pw"] == 0 and r["cards"] >= 9 and r["bulbs"] >= 49 and r["cells"] == 16 and r["globe"] > 0 and r["pick"] and not errs
                check("gate3 saved data: " + name, ok, (r, errs[:2]))
                c.close()

        if "clock" in which:
            exp = {(2026, 12, 25): True, (2026, 12, 28): False, (2027, 1, 1): False, (2026, 12, 24): False, (2026, 12, 26): False, (2026, 12, 31): False}
            for (y, m, d), want in exp.items():
                ms = int(datetime.datetime(y, m, d, 9, 30).timestamp() * 1000)
                c, p, errs = ctx(b, 1440, 900, fixed=ms)
                go(p)
                r = p.evaluate("({s:document.querySelector('#tStatus').textContent,c:document.querySelector('#tCount').textContent})")
                has = r["s"].startswith("It is Christmas")
                extra = True
                if (m, d) == (12, 28): extra = r["c"].startswith("361d")
                if (m, d) == (12, 24): extra = r["c"].startswith("0d 14h")
                check("gate4 clock %d-%02d-%02d" % (y, m, d), has == want and extra and not errs, r)
                c.close()

        if "fit" in which:
            for (w, h) in [(390, 844), (320, 568)]:
                c, p, errs = ctx(b, w, h, speech=True, touch=True)
                go(p)
                all_ids = p.evaluate("(()=>{var out=[];document.querySelectorAll('[data-row=r-all] .card').forEach(c=>out.push(c.dataset.show));return out})()")
                eps = []
                for sid in all_ids:
                    go(p, "#" + sid)
                    eps += p.evaluate("Array.from(document.querySelectorAll('#detail .tog')).map(t=>t.dataset.ep)")
                check("47 data rows, nine shows", len(eps) == 47 and len(all_ids) == 9, len(eps))
                worst = (0, "", 0)
                bad = []
                for e in eps:
                    others = [x for x in eps if x != e]
                    p.evaluate("(o)=>{localStorage.setItem('xmas-episodes-watched-v1',JSON.stringify(o));localStorage.removeItem('xmas-episodes-tonight-v1')}", others)
                    go(p)
                    p.tap("#globe"); p.wait_for_timeout(260)
                    r = p.evaluate("({id:document.querySelector('#tonight .tog').dataset.ep,cardTop:document.querySelector('#tonight').getBoundingClientRect().top,bottom:document.querySelector('#tonight').getBoundingClientRect().bottom,top:document.querySelector('#stage').getBoundingClientRect().top,sw:document.documentElement.scrollWidth})")
                    assert r["id"] == e, (r, e)
                    if r["bottom"] > worst[0]: worst = (r["bottom"], e, r["top"])
                    if r["bottom"] > h + 0.5 or r["cardTop"] < -0.5 or r["sw"] > w: bad.append((e, r))
                check("gate5 pick card bottom above %d for all 47 picks at %dx%d" % (h, w, h), not bad and not errs, ("worst", worst, bad[:3], errs[:2]))
                if w == 390:
                    p.evaluate("localStorage.setItem('xmas-episodes-watched-v1','[]')"); go(p); p.tap("#globe"); p.wait_for_timeout(300)
                    r = p.evaluate("({top:document.querySelector('#stage').getBoundingClientRect().top,gw:document.querySelector('#globe').getBoundingClientRect().width})")
                    check("H-13 globe top 8 pixels below the screen top, width capped at 40svh", abs(r["top"] - 8) < 1.5 and abs(r["gw"] - 0.4 * 844) < 1.5, r)
                c.close()

        if "size" in which:
            JS = """()=>{var out=[];document.querySelectorAll('button,a[href],input,summary,[role=button],[role=switch]').forEach(function(el){var r=el.getBoundingClientRect();if(!r.width||!r.height||getComputedStyle(el).visibility==='hidden')return;if(r.height<43.5||r.width<43.5)out.push((el.id||el.className||el.tagName)+' '+Math.round(r.width)+'x'+Math.round(r.height)+' '+el.textContent.trim().slice(0,24))});return out}"""
            for w, h in [(390, 844), (320, 568)]:
                c, p, errs = ctx(b, w, h, speech=True, touch=True)
                go(p); p.tap("#globe"); p.wait_for_timeout(300); p.tap("#globe"); p.wait_for_timeout(300)
                small = p.evaluate(JS)
                go(p, "#seinfeld"); small += p.evaluate(JS)
                ov = p.evaluate("document.documentElement.scrollWidth-window.innerWidth")
                check("gate6 each visible control is 44 pixels or more at %d" % w, not small, small[:8])
                check("no horizontal overflow on the show page at %d" % w, ov <= 0, ov)
                c.close()
            for w in [320, 390, 600, 760, 900, 1024, 1100, 1440, 1920, 2560]:
                c, p, errs = ctx(b, w, 900, speech=True)
                go(p); shake(p)
                ov = p.evaluate("document.documentElement.scrollWidth-window.innerWidth")
                tele = p.evaluate("Array.from(document.querySelectorAll('.tele dd')).filter(d=>d.scrollWidth>d.clientWidth+1).map(d=>d.id)")
                go(p, "#raymond"); ov2 = p.evaluate("document.documentElement.scrollWidth-window.innerWidth")
                check("no horizontal overflow at %d wide" % w, ov <= 0 and ov2 <= 0 and not tele and not errs, (ov, ov2, tele, errs[:2]))
                c.close()

        if "motion" in which:
            c, p, errs = ctx(b, 1440, 900, reduced=True, spy=True, speech=True)
            go(p); shake(p); p.click("#tonight [data-show]"); p.wait_for_timeout(200); p.click("#back"); p.wait_for_timeout(700)
            p.click("[data-row=r-all] .card >> nth=2"); p.wait_for_timeout(200); p.click("#back"); p.wait_for_timeout(700)
            p.click("[data-jump=bingoSec]"); p.click("[data-jump=home]"); p.click("[data-row=r-start] [data-dir='1']")
            p.focus("[data-row=r-all] .card >> nth=0"); p.keyboard.press("ArrowRight"); p.keyboard.press("ArrowDown")
            check("remote moves across and down",p.evaluate("document.activeElement===document.querySelectorAll('[data-row=r-start] .card')[1]"))
            c2 = p.context; p.set_viewport_size({"width": 390, "height": 844}); p.wait_for_timeout(300); p.click("#globe"); p.wait_for_timeout(300)
            beh = p.evaluate("window.__beh")
            check("gate7 reduced motion: no call uses smooth scroll", len(beh) >= 6 and "smooth" not in beh and not errs, (beh, errs[:2]))
            p.emulate_media(reduced_motion="no-preference"); p.wait_for_timeout(100)
            p.evaluate("window.__beh=[]"); p.click("[data-jump=bingoSec]"); p.wait_for_timeout(100)
            check("H-55 the page follows a change of the reduced motion setting", p.evaluate("window.__beh") == ["smooth"], p.evaluate("window.__beh"))
            c.close()

        if "shots" in which:
            ms = int(datetime.datetime(2026, 12, 11, 20, 0).timestamp() * 1000)
            c, p, errs = ctx(b, 1440, 900, fixed=ms, speech=True)
            go(p)
            a = p.screenshot(); p.emulate_media(color_scheme="light", reduced_motion="reduce"); p.wait_for_timeout(200); l = p.screenshot()
            check("gate8 one dark theme: light setting shows the same pixels", a == l, (len(a), len(l)))
            bg = p.evaluate("getComputedStyle(document.body).backgroundColor")
            check("gate8 dark background", bg == "rgb(10, 21, 18)", bg)
            open("shots/s-desk-home.png", "wb").write(a)
            p.evaluate("localStorage.setItem('xmas-episodes-watched-v1',JSON.stringify(['seinfeld-9-10','the-office-2-10','raymond-3-12','monk-4-9','monk-5-9','monk-6-10']))"); go(p)
            shake(p); p.screenshot(path="shots/s-desk-pick.png")
            p.screenshot(path="shots/s-desk-full.png", full_page=True)
            go(p, "#the-west-wing"); p.screenshot(path="shots/s-desk-show.png")
            p.evaluate("document.querySelector('#bingoSec').scrollIntoView()"); p.click("#bingo .cell >> nth=1"); p.click("#bingo .cell >> nth=6"); p.wait_for_timeout(100); p.screenshot(path="shots/s-desk-bingo.png")
            c.close()
            c, p, errs = ctx(b, 390, 844, fixed=ms, speech=True, touch=True)
            c.grant_permissions([])
            go(p); p.screenshot(path="shots/s-phone-home.png")
            p.tap("#globe"); p.wait_for_timeout(400); p.screenshot(path="shots/s-phone-pick.png")
            p.screenshot(path="shots/s-phone-full.png", full_page=True)
            c.close()
            c, p, errs = ctx(b, 700, 820, reduced=False, speech=True)
            go(p); p.click("#globe"); p.wait_for_timeout(9000)
            p.locator("#globe").screenshot(path="shots/s-globe.png")
            check("tablet download",picture(p))
            c.close()

        b.close()
    bad = [r for r in results if not r[1]]
    print("\n%d checks, %d failed" % (len(results), len(bad)))
    return 1 if bad else 0

if __name__ == "__main__":
    which = sys.argv[2:] or ["links","static", "flows", "data", "clock", "fit", "size", "motion", "shots"]
    sys.exit(main(which))
