# Selection to playback · integration notes

Reviewed base `d9d6bfd85649219c401a0b1c88d8a0a8b5806c8a` · 12 December 2026 · US destinations. No new production dependency, account, service key or schema migration.

See the [season update](season.md) for the changes based on `7f5f9c6`, the per-part storage and sharing contract, and the new test matrix.

## How to try it

Build with Node 22+ and open Christmas-Throwbacks.html directly, or serve the checked-in index and assets at a test origin with `python -m http.server 8090 --bind 127.0.0.1`. The static server does not run the hosted search function. Test online discovery separately on the authorized host. Local Find, handoffs, globe and marks can be exercised without a service account. Use a test profile. Different protocols, hosts and ports have their own storage. File URL persistence depends on the browser.

1. Open the suggested episode without shaking. Return to the tab. Progress should be unchanged until confirmed.
2. Shake and immediately follow the new link. Return, mark watched and inspect the next pick and Undo. Use Previous and reload.
3. Open Browse shows → The Office → Classy Christmas → Details. Follow the Apple TV link for part 1, confirm part 1, reload and check part 2. Undo part 1 and check both the provider and part. Each confirmed part earns its own light.
4. Choose services in Browse shows → Family settings. The order is meaningful. Open a show, favorite it, return to Browse and use the shortcut. Check a collection or series label against the alternative in Details.
5. Use a copy of an existing v1 backup under a test origin. Compare shows, enabled states, lights, saved pick, sound and bingo. Check saving and restoring after a failed write and Retry.

## Shared contracts

- Merge source, then generate the outputs. The build loads identity, destinations, selection and season before data. Keep the native anchors and `data-episode` and `data-part` values on home, Find, rows and Details. Resolve the current part before drawing the link. Do not move navigation behind animation, analytics or a fetch. Preserve the settings, status, undo and focus targets in src/home.html and the compact-height rules of src/home.css and src/panels.css.
- Keep the stable shelf key and original season/episode fields in src/data.js. src/identity.js attaches alternate labels and the reviewed source/run/part bindings. One story can map to several installments. Never construct a watched ID from a provider number. Keep the unnumbered special and movie review records separate from the numbered v1 importer. Require source/run identity and a reviewed mapping before promotion. Keep separate remakes distinct.
- Resolve `db.links(episode, part)` synchronously for eligible picks and intentional selections. Preserve `db.baseLinks` for original associations. The preferred URL can be a broader page than an available alternate. The label must name the actual scope. Never infer plan coverage or playback from a page.
- Keep browser-only collection matching separate from the shared TVmaze filter in src/search.js, also loaded by api/episodes.js. Keep explicit review before adding shows. The old limits of 12 shows, 16 episodes each and a 1 MiB v1 backup remain. Preserve attribution for any additional transformed TVmaze material.
- The v1 backup still has six keys. Never add new fields to a v1 file. New local keys with prefix `xmas-episodes-` are `services-v1`, `favorites-v1`, `offers-v1`, `filters-v1` and `mix-v1`. A restore starts a new pass and retires mismatched custom favorites. The separate session key `xmas-episodes-viewing-v1` holds the open card, multipart visits and recent undo. Partial watched marks now live in the original watched record. A closed tab or denied storage can lose temporary context. Check progress on return. Do not credit viewing on blur, focus, launch or elapsed time.
- If future work needs transferable new preferences or true per-year viewing, add an explicitly versioned format with round-trip fixtures first. Existing marks have no trustworthy year. Keep old marks and avoid a seasonal reset.

## Reviewing destinations

The source ledger is [destinations.json](destinations.json). `node tools/pages.cjs` regenerates the table in src/destinations.js. Keep the resolver outside the generated markers. Review before each season, after a broken-link report or service change, and at least every 90 days while active. The first refresh falls due by 12 March 2027. Treat that as a maintenance date, not an availability promise.

Open each intended US page in a signed-out browser. Cross-check series run, title, episode, date, plot and installment. Record the final URL, source, checkedAt, territory, observed scope, access type, numbering exceptions and status on the individual record. Keep unconfirmed, blocked, unavailable and mismatched evidence outside the shipped table. Retire failed rows explicitly. Never bulk-bump the date. A signed-in smoke test, if authorized, is a separate claim. Test subscription and storefront accounts separately. Verify the fallback and alternate after removal. Rebuild and rerun tests. Stale pages lose preference priority and show “Check”. Search remains available. No live link monitor is installed.

## Reproduction

Use a full Git history containing 0afe7f91 and the baseline. The regression script also accepts REVIEW_BASELINE pointing at the earlier index. Comparison and continuity accept BASELINE_DATA pointing at the pinned src/data.js. Use BASELINE_ROOT for an extracted matching tree in the browser comparison and same-origin upgrade checks. Run from the repository root with Node, Python and Playwright installed. Dependencies below are for testing only.

```sh
npm install --no-save --package-lock=false jsdom@26.1.0 @napi-rs/canvas@0.1.100
python -m venv .venv
. .venv/bin/activate
python -m pip install playwright
python -m playwright install chromium webkit
mkdir -p proof
node tools/pages.cjs --check
node build.cjs
git diff --exit-code -- index.html
node --test tests/*.test.cjs
node tests/review-regression.cjs
node tests/continuity.cjs
node tests/compare.cjs
node tests/optics.cjs
node tests/music.cjs
python tests/music-browser.py chromium
python tests/music-browser.py webkit
node tests/picture.cjs
node tests/review-browser.cjs
python tests/portable.py
python tests/viewing.py
python tests/season.py chromium
python tests/season.py webkit
python tests/season-layout.py chromium
python tests/season-layout.py webkit
python tests/upgrade.py
python tests/journeys.py
```

Alternatively export CHROMIUM_PATH to a compatible local binary. The recorded runs used Linux Chromium 141.0.7390.0 and Node 24.24.0. On macOS with Command Line Tools additionally run `node tests/review-native.cjs` and `node tests/accept.cjs`. Run the real iPhone/Safari return and audio checks, Android app-link return, keyboard and TV remote checks, VoiceOver/TalkBack and signed-in US plan checks before making device or playback claims.

## Integration order

Use a fresh isolated integration branch and compare its base to the pinned SHA. Resolve catalog keys and aliases first, then the ledger, resolver and rotation, then shared Find, then the visual shell and controller. Preserve the redesign’s artwork, globe, sound, motion and progress controls. Resolve changes to build.cjs, regenerate destinations and index.html from reconciled source, then run all checks above. Never hand-merge the generated index. Keep private checking separate from approval for merging or deployment. Rollback can use the prior application with v1 backup compatibility. Leave browser data in place.
