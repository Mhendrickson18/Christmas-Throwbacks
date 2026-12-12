# Christmas Throwbacks · Season lights

Private integration review, December 12, 2026. Based on `7f5f9c62a9ac1dfffb0698948ebf6d7a70250a2c`. This build requires no new account, server, API key or production dependency.

## What to try

Open the card, follow the streaming link, or shake the globe. **Previous pick** revisits a choice even when it falls outside the filters. **Find**, **Browse shows**, the episode’s alternate links and the lights remain available for intentional selections. Opening a provider retains the return card. Mark a part after watching to light its bulb and advance. Undo removes that mark.

Use Space for another pick, Left for Previous, W for the watched button and M for music. Text entry and open dialogs keep their native keys. Space on a focused button activates it. Left, Right, Home and End move among lit bulbs when the string has focus. Hover or focus to read a label, then activate the bulb to open that installment. Tap the counter for the same actions in a larger list.

The header has one product heading. The card uses a separate episode heading, hook, runtime and tags. The globe sizes itself to the space left on phones. Enlarged text may still scroll. A short shake animation on the description leaves the link immediately usable and is skipped with reduced motion. See [music notes](../music.md) for the recording and 300 ms fades. A new browser starts silent and a saved opt-in still requires interaction. Hardware-only volume control requires an immediate native pause.

## Why the counters differ

The original 47 story IDs include two Office doubles, A Benihana Christmas and Classy Christmas. Each has two hooks, runtimes, sets of tags, link resolutions and watched lights. Each story remains one draw. A partially watched story leads to the missing part. The [installment notes](episodes.json) document the sources and any differences between cuts. Minutes are approximate. The 49 hooks are original editorial copy. Kid-Friendly is a conservative suggestion to watch together with a parent. It is not an age rating.

The pool counts eligible stories, including any eligible additions. Browse shows reports the rotation, including additions and excluding disabled shows. The light string always covers the original 49 installments, including those currently outside the rotation. It does not grow or reorder with edits to a family’s shelf.

## Pick filters

Tap the pool, select options and apply. Within My Streamers, any selected service qualifies. Quick watch requires a known runtime below 30 minutes for the current part. Kid-Friendly requires the explicit tag. These constraints combine. Entries without the relevant evidence remain available to browse and in the unconstrained rotation. Watched stories stay out until Include already watched is selected. At zero, reset the filters or opt into reruns after finishing the rotation. Reset filters keeps the underlying progress and family preferences.

Family settings orders preferred services. My Streamers limits new draws and their primary link to qualifying U.S. subscription destinations. With no streamer checked, the complete rotation is eligible. Service counts include already watched stories in the rotation and can overlap. Checked episode, season and series links qualify. Searches, storefronts, rentals, purchases and stale pages do not. The [service ledger](destinations.json) records link scope. Review the [refresh process](INTEGRATION.md) before the 90-day evidence window expires.

| U.S. option | Matching stories on the original shelf | Interpretation |
| --- | ---: | --- |
| Prime Video | 19 | Season links with episode listings |
| Peacock | 16 | Subscription routes |
| Netflix | 12 | Series links |
| Hulu | 8 | Subscription routes |
| Paramount+ | 8 | Subscription routes |
| Disney+ | 0 | A Hulu bundle does not establish standalone coverage |
| HBO Max | 0 | Regional response prevented confirmation |
| Apple TV+ | 0 | Apple TV store options are separate |

Zero means this release has no confirmed subscription match. The review covered public destinations, with no signed-in plan or playback checks. A season link may still require selecting an episode.

## Sync and storage contract

**Share / Sync lights** creates a one-time snapshot. Send a fresh link after additional viewing. A touch device can use the system share sheet. Other browsers copy the URL or present a selectable link. Anyone with the link can read the marks. The query may appear in browser history or host access logs. No household account, database, names, custom entries, filters or other original query parameters travel in that share.

The public parameter is `?lights=` followed by ten canonical unpadded Base64URL characters. The seven bytes pack bits 0–48 from least to most significant within each byte. Keep the fixed order in `src/season.js` and [episodes.json](episodes.json) permanent. Reject duplicate parameters, malformed input, nonzero reserved bits and noncanonical padding. Use another version for any future expansion.

Before writing, the receiver chooses Merge, Replace or Cancel. Merge takes the union. Replace applies only the 49 supplied positions. Reset requires a second, explicit confirmation. Both reset and replacement leave custom progress and settings alone. A failed write keeps the import open. An intervening tab edit refreshes the prompt. Once handled, history replacement removes the parameter and retains the receiver’s other query parameters and fragment. Offline HTML shares use the public base address, which requires this update on the receiving site.

Completed stories keep their legacy watched IDs. A partially watched double uses the original ID plus `-part-1` or `-part-2`. Both marks collapse back to the original ID. The six-key backup remains in use. The prior build does not display partial marks. The new build also recognizes a confirmed part carried in the older tab session. Filters and mixer choices live in separate local keys. No automatic calendar reset occurs.

## Verification and integration

Follow [the test sequence](INTEGRATION.md). For a direct comparison with the public build at the start of this work, run both browser tests below from a checkout containing the pinned commit.

```sh
export BASELINE_PIN=7f5f9c62a9ac1dfffb0698948ebf6d7a70250a2c
python tests/upgrade.py
python tests/journeys.py
```

Keep the generated index in sync with the sources. Test two different browser profiles on the same host when checking real sharing. Recheck device audio, mobile share, app-switch returns and signed-in service access before claiming those outcomes. No publication is included.

## Review results

**Ready with documented limitations.** The review found no open critical or high-severity issues. All results are synthetic or automated. No family viewing data was collected.

- All 75 Node tests passed, plus 16 independent state checks. The release ledger retains all 153 previously verified ID, part and URL combinations. It now contains 171 such combinations including searches and alternate destinations. A record is not a playback claim.
- Chromium 141 and WebKit 26.5 passed the six season test groups, ten music checks and a standalone-file smoke test. At normal text size all 47 cards fit and passed primary control hit checks across 22 viewport sizes per engine, from 320 × 568 and landscape phones through 3840 × 2160.
- Chromium passed 11 viewing checks, the 21-row portable runner, and upgrade, rollback and re-upgrade on phone and desktop layouts against both the earlier catalog and the pinned public build. The continuity workload covered 239 distinct picks with an expanded custom catalog. Optics, share picture and sound simulations passed.
- A separate reviewer exercised the full 49-light season, all single-bit imports and jumps, five provider passes, navigation and cross-tab failures. The review surfaced stale import totals, incorrect Previous behavior for a manually chosen part, and lost complementary edits after retry. The corrected code passed the reproductions. A separate sizing correction kept the globe in frame on 4K screens.
- Public manifests, U.S. provider pages and episode references informed the data. The recommendation, audio and state changes were integrated locally. Three parallel researchers checked the episode list, one checked streamers, one implemented the sound changes and one independently tested the build.

### Matched browser measurements

Chromium 141 on localhost, one synthetic run per viewport and condition for each build, with five viewports per row. Usable means the primary anchor was onscreen, hit-testable and pointed to the chosen destination after two animation frames. The delayed case added 400 ms to the HTML response and failed image requests. Results below are medians in milliseconds. The sample is too small for a general performance claim.

| Condition | Prior usable | New usable | Prior shake handler | New shake handler |
| --- | ---: | ---: | ---: | ---: |
| Regular | 139.7 | 163.3 | 22.7 | 4.4 |
| Reduced motion | 170.4 | 142.6 | 49.0 | 3.6 |
| Delayed | 511.9 | 508.9 | 25.7 | 3.1 |

The slowest first usable card across all 15 new trials took 518.3 ms. Both builds took one action to open the first destination and two to shake and open. All 30 new-build navigation attempts reached the expected intercepted URL. External app launch, account access, physical speakers, system share sheets and streaming time were outside these measurements.
