"""Run the isolated, portable browser runner after tests/review-browser.cjs."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
import json

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(viewport=dict(width=1440, height=900))
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.route("https://**/*", lambda r: r.abort())
    page.goto((root / "proof/review-browser.html").as_uri() + "#run", wait_until="domcontentloaded")
    page.wait_for_selector("#results[open]", timeout=120000)
    report = [json.loads(row) for row in page.inner_text("#output").splitlines()]
    (root / "proof/portable.json").write_text(json.dumps(report, indent=2))
    failures = [r for r in report if r[0] in ("REVIEW","ERROR","FAIL")]
    geometry = [r[1]["issues"] for r in report if r[0] == "Geometry"]
    print(browser.version, report[-1], "Geometry", geometry)
    print("PASS rows", sum(row[0]=="PASS" for row in report))
    assert not errors and not failures and report[-1][0] == "Summary", (errors,failures)
    assert len(geometry)==7 and not any(geometry),geometry
    browser.close()
