"""Run after npm run build with Playwright Chromium installed."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright


def header(page):
    buttons = page.locator(".mast nav button")
    assert [button.get_attribute("id") for button in buttons.all()] == ["browse", "sound"]
    assert buttons.first.inner_text().strip() == "Find & Browse"
    assert page.locator("#find").count() == 0


def first_paint(browser):
    page = browser.new_page(java_script_enabled=False)
    page.goto(Path("index.html").resolve().as_uri())
    header(page)
    assert page.get_attribute("#stage", "aria-busy") == "true"
    for width, height in [(320,568), (375,812), (390,844), (568,320), (844,390), (1440,900)]:
        page.set_viewport_size({"width":width, "height":height})
        assert page.locator("#stage :is(button, a):visible").count() == 0, (width,height)
    assert not page.text_content("#watch") and not page.text_content("#previous")
    assert page.is_disabled("#previous")
    assert page.text_content("#lights").strip() == "Season progress"
    page.close()
    print("PASS static navigation, loading card and count-free progress label")


def verify(page):
    page.goto(Path("index.html").resolve().as_uri())
    page.set_default_timeout(6000)
    for width, height in [(390,844), (375,812)]:
        page.set_viewport_size({"width":width, "height":height})
        header(page)
        assert page.get_attribute("#stage", "aria-busy") is None
        assert page.inner_text("#emptyLights") == "Season progress · 0 / 92"
        assert page.is_disabled("#previous")
        assert page.is_visible("#watch") and page.get_attribute("#stream", "href")
        for field in ["#showLabel", "#episode", "#meta", "#hook", "#vibes", "#stream"]:
            assert page.is_visible(field) and page.inner_text(field).strip(), field
        bounds = page.evaluate("""() => {
            const visible = [...document.querySelectorAll('button, a[href], input, summary, select, [role="button"]')]
                .filter(el => el.getClientRects().length && getComputedStyle(el).visibility === 'visible')
            const actions = ['stream','watch'].map(id => document.getElementById(id).getBoundingClientRect())
            return {controls:visible.length, above:actions.every(r => r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight)}
        }""")
        assert bounds['controls'] <= 9 and bounds['above'], bounds
        assert page.is_hidden('#previous') and page.is_hidden('#filterCount') and page.is_hidden('#resetFilters')
    initial = page.get_attribute("#stream", "data-episode")
    page.click("#shake")
    assert page.get_attribute("#stream", "data-episode") != initial
    assert page.is_enabled("#previous") and page.inner_text("#previous") == "Previous pick"
    page.click("#previous")
    assert page.is_hidden("#previous") and page.get_attribute("#stream", "data-episode") == initial
    print("PASS fresh mobile control count, watch actions above the fold and Previous trail")
    report = page.evaluate("""() => {
        const errors = []
        const check = (container, row, surface) => {
            const hook = container?.querySelector('.episodeHook')
            const tags = container?.querySelector('.episodeVibes')
            const copy = surface === 'card' ? hook?.title : hook?.textContent
            if (!hook?.textContent || !tags || copy !== row.hook ||
                JSON.stringify([...tags.children].map(e => e.textContent)) !== JSON.stringify(row.vibes)) {
                errors.push([surface, row.id, row.part, 'missing or stale copy'])
                return
            }
            const style = getComputedStyle(hook)
            const lines = Math.round(hook.offsetHeight / parseFloat(style.lineHeight))
            if (!lines || lines > (surface === 'card' ? 1 : 2) || hook.scrollHeight > hook.clientHeight + 1 ||
                hook.scrollWidth > hook.clientWidth + 1 || !tags.offsetHeight ||
                tags.scrollWidth > tags.clientWidth + 1) errors.push([surface,row.id,row.part,lines])
        }
        for (const row of season.lights) {
            if (row.part === 2) db.mark(row.id, true, 1)
            db.select(row.id)
            check(document.querySelector('#decision'), row, 'card')
            if (!showLabel.textContent || !episode.textContent || !meta.textContent ||
                !stream.textContent || !stream.getAttribute('href') || !watch.offsetHeight ||
                meta.getBoundingClientRect().bottom > hook.getBoundingClientRect().top ||
                vibes.getBoundingClientRect().bottom > stream.getBoundingClientRect().top ||
                stream.nextElementSibling !== watch ||
                stream.getBoundingClientRect().bottom > watch.getBoundingClientRect().top + 1)
                errors.push(['order', row.id, row.part])
            if (row.part === 2) db.mark(row.id, false, 1)
        }
        // Check the shelf and local Find with both first and second parts active.
        for (const part of [1,2]) {
            if (part === 2) for (const row of season.lights)
                if (row.part === 2) db.mark(row.id, true, 1)
            for (const show of db.shows) {
                if (part === 2 && !show.list.some(ep => ep.n === 2)) continue
                db.select(show.list[0].id)
                document.querySelector('#showName').click()
                const cards = document.querySelectorAll('#sheet .episodePreview')
                show.list.forEach((ep,i) => check(cards[i], ep.parts[part-1] || ep, 'browse'))
                document.querySelector('#sheet').close()
            }
            document.querySelector('#browse').click()
            document.querySelector('#sheet [data-do=find]').click()
            const field = document.querySelector('#findTitle')
            for (const ep of db.all) {
                if (part === 2 && ep.n !== 2) continue
                field.value = ep.title
                field.dispatchEvent(new Event('input', {bubbles:true}))
                const result = document.querySelector('.localEpisode[data-episode="'+ep.id+'"]')
                check(result, ep.parts[part-1] || ep, 'find')
            }
            document.querySelector('#sheet').close()
        }
        return {count:season.lights.length,errors}
    }""")
    assert report == {"count": 92, "errors": []}, report
    print("PASS 92 installments at 375px, one-line picker hooks, full hooks in Browse and Find, and complete pills")

    page.wait_for_function("!location.hash && !document.querySelector('#sheet').open")
    page.click("#filters")
    assert page.locator(".vibeChoices input").count() == 10
    for value in ["Mystery", "Workplace Chaos", "peacock"]:
        page.check(f'input[value="{value}"]')
    page.click("#applyFilters")
    page.reload()
    assert page.evaluate("db.filters.vibes.length === 2 && db.filters.services[0] === 'peacock'")
    page.click("#watch")
    assert page.is_visible("#vibes")
    for _ in range(25):
        page.click("#shake")
        assert page.evaluate("""() => {
            const ep = db.pick, item = ep.parts[db.nextPart(ep)-1] || ep
            return !db.watched(ep.id) && db.links(ep, db.nextPart(ep))[0].preferred &&
                item.vibes.some(t => ['Mystery','Workplace Chaos'].includes(t)) &&
                hook.title === item.hook && stream.dataset.episode === ep.id
        }""")
    print("PASS 25 shakes with two vibes, Peacock, watched exclusion and persisted settings")

    page.click("#filters")
    page.click("#clearFilters")
    page.click("#filters")
    page.check('input[value="Sci-Fi"]')
    page.check('input[value="netflix"]')
    assert page.is_disabled("#applyFilters") and page.is_visible("#emptyFilters")
    assert page.locator('input[value="netflix"] + small').inner_text() == "0"
    page.click("#clearFilters")
    assert page.evaluate("!db.filters.vibes.length && !db.filters.services.length && db.pool().includes(db.pick)")
    assert page.is_enabled("#shake") and page.is_visible("#shake")
    page.click("#filters")
    page.check('input[value="Animated"]')
    page.check('input[value="netflix"]')
    page.click("#applyFilters")
    assert page.evaluate("db.pool().length === 1")
    last = page.get_attribute("#stream", "data-episode")
    assert page.is_visible("#shake") and page.is_hidden("#resetFilters")
    page.click("#watch")
    assert page.inner_text("#filterCount") == "2" and page.is_hidden("#shake")
    assert page.is_visible("#resetFilters") and page.inner_text("#resetFilters") == "Reset filters"
    assert not page.is_visible("#sheet")
    page.tap("#resetFilters")
    assert page.is_hidden("#resetFilters") and page.is_visible("#shake") and page.is_enabled("#shake")
    assert page.is_hidden("#filterCount") and page.is_hidden("#sheet")
    assert page.evaluate("""id => db.watched(id) && db.pool().includes(db.pick) &&
        !db.filters.vibes.length && !db.filters.services.length && !cheer.active() &&
        stream.dataset.episode === db.pick.id && document.activeElement === stream""", last)
    # Reload with a saved filter that now has zero eligible picks.
    page.evaluate("db.setFilters({...db.filters,vibes:['Animated'],services:['netflix']})")
    page.reload()
    assert page.is_visible("#resetFilters") and page.is_hidden("#shake")
    page.click("#filters")
    assert page.is_visible("#clearFilters") and page.inner_text("#clearFilters") == "Reset filters"
    page.keyboard.press("Escape")
    page.tap("#resetFilters")
    assert page.evaluate("!db.filters.vibes.length && db.pool().includes(db.pick) && !sheet.open")
    print("PASS incompatible choices in Filters and one-tap picker reset after exhaustion and reload")


if __name__ == "__main__":
    with sync_playwright() as driver:
        browser = driver.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        first_paint(browser)
        page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce", has_touch=True)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        verify(page)
        assert not errors, errors
        browser.close()
