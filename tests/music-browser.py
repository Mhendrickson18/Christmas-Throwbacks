"""Check recorded playback and actual fallback samples upstream of the device.
Run after node build.cjs. Pass chromium or webkit as the first argument.
Set CHROMIUM_PATH or WEBKIT_PATH to use a specific Playwright-compatible build.
"""
import os
from pathlib import Path
import sys
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
origin = "https://christmas.test/"
engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
assert engine in ("chromium", "webkit")

# Keep the app's original connections and observe the master signal in parallel.
monitor = """
window.meters=[];
window.collection = () => {
  const copy = JSON.parse(db.backup());
  delete copy.records['xmas-episodes-sound-v1'];
  return copy;
};
const connect = AudioNode.prototype.connect;
AudioNode.prototype.connect = function(dest, ...args) {
  if (dest === this.context.destination) {
    const meter = this.context.createAnalyser();
    meter.fftSize = 4096;
    connect.call(this, meter);
    meters.push(meter);
  }
  return connect.call(this, dest, ...args);
};
window.hasMusic = () => {
  const meter = meters.at(-1);
  if (!meter || meter.context.state !== 'running') return false;
  const data = new Float32Array(meter.fftSize);
  meter.getFloatTimeDomainData(data);
  return data.some(sample => Math.abs(sample) > .003);
};
"""


def serve(route):
    request_url = route.request.url
    if not request_url.startswith(origin):
        return route.fulfill(body="External handoff intercepted", content_type="text/html")
    path = (root / (urlsplit(request_url).path.lstrip("/") or "index.html")).resolve()
    if path == root / "assets/window-seat-december.mp3":
        data = path.read_bytes()
        region = route.request.headers.get("range")
        if region:
            first, last = region.removeprefix("bytes=").split("-")
            start, end = int(first), min(int(last or len(data)-1), len(data)-1)
            return route.fulfill(status=206, headers={
                "Accept-Ranges": "bytes",
                "Content-Range": f"bytes {start}-{end}/{len(data)}",
                "Content-Type": "audio/mpeg",
            }, body=data[start:end+1])
    if path.is_relative_to(root) and path.is_file():
        return route.fulfill(path=path)
    return route.fulfill(status=404, body="")


def excerpt_fallback(browser):
    context = browser.new_context(viewport={"width": 390, "height": 844},
                                  is_mobile=True, has_touch=True)
    context.route("**/*", serve)
    context.route("**/*.mp3*", lambda r: r.abort())
    context.add_init_script(monitor)
    errors = []
    page = context.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(6500)
    page.goto(origin)
    before = page.evaluate("collection()")
    assert page.evaluate("meters.length===0 && jazz.state==='muted' && !jazz.explicitMute")
    page.tap("#sound")
    page.wait_for_function("hasMusic() && jazz.playing")
    assert "Good King Wenceslas" in page.inner_text("#musicState")
    assert page.evaluate("jazz.excerpt") and "short clip" in page.inner_text("#musicState")
    assert page.evaluate("collection()") == before
    page.tap("#effects")
    page.tap("#musicPlay")
    page.wait_for_function("meters.length===2 && meters[0].context.state==='closed' && hasMusic()")
    assert page.evaluate("jazz.playing && !jazz.fx")
    print("PASS speaker starts music without a shake, restart replaces the audio graph")
    page.tap("#musicOn")
    page.wait_for_function("meters.at(-1).context.state==='suspended'")
    page.reload()
    # Each reload picks a fresh episode. Music must leave that pick alone.
    first = page.evaluate("db.pick.id")
    page.tap("#sound")
    assert page.evaluate("jazz.explicitMute && !jazz.enabled && meters.length===0")
    assert not page.locator("#effects").is_checked()
    page.tap("#musicOn")
    page.wait_for_function("jazz.playing && hasMusic()")
    page.locator("#volume").press("Home")
    page.wait_for_function("!jazz.level && !jazz.playing && !hasMusic()")
    page.tap("#musicPlay")
    page.wait_for_function("jazz.playing && hasMusic() && jazz.level>0")
    assert page.evaluate("db.pick.id") == first
    print("PASS saved mute, explicit unmute, zero volume and Play music")
    page.tap("button[data-do=close]")
    with page.expect_popup() as popup:
        page.tap("#stream")
    popup.value.close()
    page.bring_to_front()
    page.tap("#sound")
    page.wait_for_function("jazz.playing && hasMusic()")
    assert page.evaluate("db.pick.id") == first
    assert page.evaluate("!db.watched(db.pick.id)")
    page.reload()
    first = page.evaluate("db.pick.id")
    page.tap("#globe")
    page.wait_for_function("jazz.playing && hasMusic()")
    assert page.evaluate("db.pick.id") != first
    assert not errors, errors
    print("PASS reopen after provider handoff, first shake still starts music")
    context.close()


def recording(browser, *, device=False):
    context = browser.new_context(viewport={"width": 390, "height": 844},
                                  is_mobile=True, has_touch=True)
    context.route("**/*", serve)
    context.add_init_script(monitor + """
        window.tracks = [];
        window.levels = [];
        window.Audio = new Proxy(Audio, {construct(Target, args) {
          const track = new Target(...args);
          track.addEventListener('volumechange', () => levels.push(track.volume));
          tracks.push(track);
          return track;
        }});
        window.isPlaying = () => jazz.playing && tracks.length===1 &&
          !tracks[0].paused && !tracks[0].muted && tracks[0].currentTime>.20 &&
          tracks[0].played.length>0 && !tracks[0].error;
    """)
    if device:
        # Simulate a device with no Web Audio and hardware-only media volume.
        context.add_init_script("""
          window.AudioContext=window.webkitAudioContext=undefined;
          Object.defineProperty(HTMLMediaElement.prototype, 'volume',
            {get(){return 1}, set(){}});
        """)
    errors, downloads = [], []
    page = context.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda r: downloads.append(r.url) if urlsplit(r.url).path.endswith(".mp3") else None)
    page.set_default_timeout(12000)
    page.goto(origin)
    before = page.evaluate("collection()")
    assert not downloads and page.evaluate("!tracks[0].src && jazz.state==='muted'")
    assert page.get_attribute("#sound", "data-muted") == "true"
    page.tap("#sound")
    page.wait_for_function("isPlaying()")
    assert downloads and page.evaluate("tracks[0].loop && Math.abs(tracks[0].duration-583.5)<.2")
    assert page.evaluate("collection()") == before
    assert page.get_attribute("#sound", "data-muted") == "false"
    assert page.locator("#musicFile").get_attribute("href") == "assets/window-seat-december.mp3?v=watch-party"
    assert page.locator("#deviceLevel").is_visible() == device
    assert page.locator("#volume").is_visible() != device
    assert page.evaluate("meters.length===0")
    assert "Good King Wenceslas" in page.inner_text("#musicState")
    assert "Airmen of Note" in page.inner_text("#inside")
    if not device:
        page.wait_for_function("Math.abs(tracks[0].volume-jazz.level)<.001")
        assert page.evaluate("levels.some(level=>level>0 && level<jazz.level)")
        page.evaluate("levels.length=0")
        page.tap("#musicOn")
        page.wait_for_function("tracks[0].paused && jazz.state==='muted'")
        assert page.evaluate("levels.some(level=>level>0 && level<jazz.level)")
        assert page.get_attribute("#sound", "data-muted") == "true"
        page.tap("#musicOn")
        page.wait_for_function("isPlaying()")
        print("PASS native volume rises and falls through intermediate levels")
        # Verify the public label at the real transition, then return to the opener.
        page.evaluate("tracks[0].currentTime=238.5")
        page.wait_for_function("tracks[0].currentTime>239 && musicState.innerText.includes('O Christmas Tree')")
        assert page.evaluate("isPlaying() && !jazz.excerpt")
        page.evaluate("tracks[0].currentTime=583")
        page.wait_for_function("tracks[0].currentTime<2 && isPlaying() && musicState.innerText.includes('Good King')")
        print("PASS full-set transition and loop with correct performer and song labels")
    if not device:
        page.locator("#volume").press("Home")
        page.wait_for_function("tracks[0].muted && !jazz.playing")
        page.tap("#musicPlay")
        page.wait_for_function("isPlaying()")
        page.locator("#volume").press("ArrowLeft")
        page.wait_for_function("Math.abs(jazz.level-.61)<.001")
    page.wait_for_function("tracks[0].currentTime > 1")
    page.tap("#musicPlay")
    page.wait_for_function("isPlaying() && tracks[0].currentTime < 1")
    page.tap("#musicOn")
    page.wait_for_function("tracks[0].paused && !jazz.enabled")
    page.reload()
    # Each reload picks a fresh episode. Music must leave that pick alone.
    first = page.evaluate("db.pick.id")
    page.tap("#sound")
    assert page.evaluate("!tracks[0].src && !jazz.enabled && jazz.explicitMute")
    if not device:
        assert page.evaluate("Math.abs(jazz.level-.61)<.001")
    page.tap("#musicOn")
    page.wait_for_function("isPlaying()")
    assert page.evaluate("db.pick.id") == first
    page.tap("button[data-do=close]")
    with page.expect_popup() as popup:
        page.tap("#stream")
    page.wait_for_function("tracks[0].paused")
    popup.value.close()
    page.bring_to_front()
    page.tap("#sound")
    page.wait_for_function("isPlaying()")
    assert page.evaluate("db.pick.id") == first
    assert page.evaluate("!db.watched(db.pick.id)")
    page.reload()
    first = page.evaluate("db.pick.id")
    assert page.evaluate("jazz.state==='paused' && !tracks[0].src")
    page.tap("#globe")
    page.wait_for_function("isPlaying()")
    if not device:
        page.wait_for_function("meters.length===1 && meters[0].context.state==='running'")
    assert page.evaluate("db.pick.id") != first
    assert not errors, errors
    print("PASS native playback, restart, mute, provider handoff, shake",
          "(no Web Audio, hardware volume)" if device else "(standard)")
    context.close()


def music_shortcut(browser):
    context = browser.new_context()
    context.route("**/*", serve)
    page = context.new_page()
    downloads = []
    page.on("request", lambda r: downloads.append(r.url) if urlsplit(r.url).path.endswith(".mp3") else None)
    page.goto(origin)
    page.set_default_timeout(8000)
    page.click("#shake")
    assert not downloads and page.evaluate("jazz.state==='muted' && !jazz.enabled")
    page.keyboard.press("m")
    page.wait_for_function("jazz.state==='playing'")
    assert downloads
    page.keyboard.press("m")
    assert page.evaluate("jazz.state==='muted' && jazz.explicitMute")
    page.keyboard.press("m")
    page.wait_for_function("jazz.state==='playing'")
    page.click("#browse")
    page.click("[data-do=find]")
    page.locator("#sheet input").first.press("m")
    assert page.evaluate("jazz.state==='playing'")
    print("PASS silent first shake, rapid M toggles and no shortcut while typing in Find")
    context.close()


def blocked_media(browser):
    context = browser.new_context()
    context.route("**/*", serve)
    context.add_init_script(monitor + """
        HTMLMediaElement.prototype.play = function () { return new Promise(()=>{}); };
    """)
    page = context.new_page()
    page.set_default_timeout(10000)
    page.goto(origin)
    page.click("#sound")
    page.wait_for_function("jazz.starting")
    page.wait_for_function("jazz.playing && hasMusic()")
    assert page.evaluate("!jazz.warning && !jazz.starting")
    print("PASS stalled recording falls back to a recorded excerpt")
    context.close()

    context = browser.new_context()
    context.route("**/*", serve)
    context.add_init_script("""
        window.AudioContext=window.webkitAudioContext=undefined;
        const play = HTMLMediaElement.prototype.play;
        let fail = true;
        HTMLMediaElement.prototype.play = function () {
          if (!fail) return play.call(this);
          fail = false;
          return Promise.reject(new Error('Simulated blocked media'));
        };
    """)
    page = context.new_page()
    page.set_default_timeout(10000)
    page.goto(origin)
    page.click("#sound")
    page.wait_for_function("jazz.warning && !jazz.playing && !jazz.starting")
    assert "paused" in page.inner_text("#musicState")
    page.click("#musicPlay")
    page.wait_for_function("jazz.playing && !jazz.warning")
    print("PASS blocked media with no Web Audio shows paused and supports retry")
    context.close()


with sync_playwright() as driver:
    browser = getattr(driver, engine).launch(executable_path=os.getenv(engine.upper() + "_PATH"))
    print(engine, browser.version)
    try:
        music_shortcut(browser)
        recording(browser)
        recording(browser, device=True)
        excerpt_fallback(browser)
        blocked_media(browser)
    finally:
        browser.close()
