"""Exercise a same-origin upgrade and rollback using synthetic family data.

Only the content served at a simulated HTTPS origin changes. The browser
profile stays open. All network requests are intercepted in this test.
"""
import io
import os
from pathlib import Path
import subprocess
import tarfile
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
PIN = os.getenv("BASELINE_PIN", "d9d6bfd85649219c401a0b1c88d8a0a8b5806c8a")
HOST = "https://local-integration.test/"


def walkthrough(browser, base, size):
    mobile = size[0] < 500
    context = browser.new_context(
        viewport=dict(width=size[0], height=size[1]), has_touch=mobile, is_mobile=mobile
    )
    root = base
    api, external, missing, errors = [], [], [], []

    def handle(route):
        url = route.request.url
        if not url.startswith(HOST):
            external.append(url)
            return route.fulfill(body="Destination intercepted", content_type="text/html")
        path = urlsplit(url).path
        if path == "/api/episodes":
            api.append(url)
            return route.fulfill(status=502, json={"error": "Upstream unavailable"})
        target = (root / (path.lstrip("/") or "index.html")).resolve()
        if target.is_relative_to(root) and target.is_file():
            return route.fulfill(path=target)
        missing.append(path)
        return route.fulfill(status=404, body="")

    context.route("**/*", handle)
    page = context.new_page()
    page.set_default_timeout(6000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(HOST)
    page.evaluate("""() => {
        localStorage.setItem('xmas-episodes-sound-v1', 'false')
        localStorage.setItem('xmas-episodes-bingo-v1', JSON.stringify({
          c: Array.from({length:16}, (_,i) => i), m:[1,8], won:false
        }))
        db.refresh()
        const error = db.add({title:'North Pole Test', eps:[
          {title:'Test Story',s:1,e:1,year:1999}
        ]})
        if (error) throw Error(error)
        db.enable('coach',false)
        db.mark('monk-5-9',true)
        db.select('the-office-7-11')
    }""")
    before = page.evaluate("db.backup()")

    root = ROOT
    page.reload()
    assert page.evaluate("db.backup()") == before
    assert page.evaluate("db.pick.id==='the-office-7-11' && db.watched('monk-5-9')")
    page.evaluate("() => {db.setServices(['peacock','paramount']); db.favorite('monk',true)}")
    assert not api and not external
    assert page.evaluate("db.backup()") == before

    # Online discovery fails. The saved shelf and its native links still work.
    page.click("#find")
    page.fill("#findTitle", "North Pole Test")
    custom = page.locator("a.localEpisode").first.get_attribute("href")
    assert custom.startswith("https://www.justwatch.com/us/search?")
    assert not api
    page.fill("#findTitle", "Other Network Show")
    page.click(".external button")
    page.wait_for_function("document.querySelector('.feedback').textContent.includes('unavailable')")
    assert len(api) == 1 and not external

    page.fill("#findTitle", "Christmas Party")
    link = page.locator('a.localEpisode[data-episode="the-office-2-10"]')
    href = link.get_attribute("href")
    with page.expect_popup() as popup:
        link.click()
    popup.value.close()
    page.bring_to_front()
    page.reload()
    assert external == [href] and len(api) == 1
    assert page.locator("#stream").get_attribute("data-episode") == "the-office-2-10"
    assert page.evaluate("db.backup()") == before
    page.click("#watch")
    assert page.evaluate("db.watched('the-office-2-10') && db.watched('monk-5-9')")
    after = page.evaluate("db.backup()")

    # The older app must consume that new mark and may add its own.
    root = base
    page.reload()
    assert page.evaluate("db.backup()") == after
    assert page.evaluate("db.mark('seinfeld-9-10',true)")
    rolled = page.evaluate("db.backup()")

    root = ROOT
    page.reload()
    assert page.evaluate("db.backup()") == rolled
    assert page.evaluate("[db.services, db.favorites]") == [["peacock","paramount"],["monk"]]
    assert not missing and not errors, (missing, errors)
    print("PASS", size, "same-origin upgrade, outage, local launch, watch, rollback and re-upgrade")
    context.close()


if __name__ == "__main__":
    with TemporaryDirectory() as tmp, sync_playwright() as driver:
        if not os.getenv("BASELINE_ROOT"):
            archive = subprocess.check_output(
                ["git", "archive", PIN, "index.html", "assets"], cwd=ROOT
            )
            with tarfile.open(fileobj=io.BytesIO(archive)) as src:
                src.extractall(tmp, filter="data")
        baseline = Path(os.getenv("BASELINE_ROOT", tmp)).resolve()
        browser = driver.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        try:
            for viewport in [(390, 844), (1366, 768)]:
                walkthrough(browser, baseline, viewport)
        finally:
            browser.close()
