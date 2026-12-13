# Christmas Classics, Doctor Who and Glee

Browse shows opens with three new shelves. Find accepts titles, years and terms such as “claymation”, “cartoons”, “Heat Miser” and “Dr Who”. The shelves participate in ordinary shakes, preferences and progress. Each light from 50 through 86 uses its own 1200 × 1320 WebP at `assets/<id>.webp`. A `plate` equal to the episode ID and a null `prop` mean the scene already includes its story detail.

The 18 classics are editorial choices for a holiday collection. These include broadcast specials, puppetry, stop motion and animated shorts including the theatrical Mickey’s Christmas Carol. This is not a sales or ratings ranking. Doctor Who includes 15 Christmas Day specials from 2005–2017 and 2023–2024. The End of Time notes its New Year continuation. Glee includes four Christmas episodes from seasons 2–5.

## Data and maintenance

The catalog generator resolves a null prop to `assets/props/null.webp` during its file check. Keep that one-pixel WebP transparent. The renderer skips the prop request and its contact shadow for these complete scenes.

Use [episodes.json](episodes.json) for identities, runtime, hooks, tags and provenance, and [destinations.json](destinations.json) for route evidence. Check the edition and year, especially the 1966 Grinch. Recheck US access before changing labels. Apple TV options may require payment. A Claymation Christmas Celebration has a rental link. The Snowman uses a title-specific availability guide. Page matching does not establish actual playback, ongoing availability or subscription eligibility.

Run `node tools/pages.cjs` and `node build.cjs` after editing records. Keep the new shelves separate from the original show ID validation for custom backups. Standalone entries need no invented season or episode. Preserve existing IDs and append new lights in order. The original 47 picks have 49 lights because two picks have two installments. Legacy links affect only those positions. Versioned links include their covered length. Custom records remain local.

## Verification

Run `node --test tests/*.test.cjs`, `node tools/pages.cjs --check`, `node tests/review-browser.cjs` then `python tests/portable.py`. Run season.py, season-layout.py, upgrade.py, journeys.py and viewing.py from tests with Playwright and CHROMIUM_PATH set. Use BASELINE_PIN=96a9176 for the 49-light comparison.

The previous build can reject backups containing an unfamiliar same-day pick. Retain the earlier backup when testing rollback. The expanded build accepts prior backups. No server migration is required.
