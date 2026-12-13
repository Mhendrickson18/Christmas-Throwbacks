# Christmas Throwbacks · private finale preview

Preview based on 604f2fd, integrated on GitHub main 38769c608de31e080fdf7ba5b78af16647c184b6. No provider, episode, light index or domain changes. Build with Node using `node build.cjs`. Serve the repository root locally with `python -m http.server 8080 --bind 127.0.0.1` or open the generated Christmas-Throwbacks.html standalone in a browser. A file preview pane may suppress scripts. Separate origins have separate storage.

## Try it

1. Browse shows → Christmas Showdown, or Christmas Court → Settle a dispute. Two eligible picks are required. Change either nominee, then pass the phone between Holly and Ivy. Stop the snowball closest to the center. Reduced motion uses a timing challenge. A coin toss is available. The winner chooses either card. A choice leaves watched history unchanged.
2. Mark an episode watched. Open the lights counter → Family Christmas Time Capsule. Save the picture or keep a card in this browser. Resetting lights leaves saved cards intact. Changing or removing an existing saved card requires confirmation.
3. Occasional stars and a sleigh appear in the globe. Look for extra Christmas Eve snow, a Christmas morning tree before local noon and a celebration on completing all 92 lights. Motion and sound follow existing preferences. The video uses synthetic progress, simulated dates and the app soundtrack mixed over the recording.

## Privacy and limits

Each card summarizes current built-in lights including imports, disabled shows and separate parts. Custom additions have no built-in light. The snapshot year follows the local calendar through January 6 for the previous December. The app cannot reconstruct viewing dates, rewatches or actual time spent. The leading show is based on lit installments. The Court highlight favors the largest departure from the original rating. The personality line is playful editorial copy.

Only an explicit save writes the annual summary to xmas-episodes-postcard-v1:<year>. No new server, account, tracking, backup schema or migration. This archive is separate from share links and backups. Clearing browser data can erase the archive. Download a PNG for a durable copy. Sharing depends on browser capabilities. The postcard rendering can change with future artwork.

## Review and reproduce

Three implementation agents handled Showdown, postcard illustration and globe effects. The lead integrated the archive, audio, controls and build. Independent browser QA included small screens, keyboard, both game styles, cross-tab changes, resets and the final light. The empty-pool action and focus after saving were corrected. The viewing layout fixture now deliberately marks a single episode to expose Undo. Both multipart openers have separate coverage.

Run from the project root with Node and Python Playwright plus Chromium installed. Set CHROMIUM_PATH to the Chromium executable if necessary.

```sh
node build.cjs
node --test tests/*.test.cjs
node tests/review-regression.cjs
node tests/continuity.cjs
node tests/optics.cjs
node tests/music.cjs
node tests/picture.cjs
node tools/pages.cjs --check
export BASELINE_PIN=38769c6
for suite in finale viewing season season-layout music-browser cheer journeys upgrade
do
  python tests/$suite.py || exit 1
done
```

The 86-light preview passed 107 unit tests. Chromium checks include both entry points for Showdown, portable and hosted-build postcard export, 22 layouts × 84 cards, nine control hit-test layouts, upgrade/rollback, multipart and audio fallback flows. Provider launches use simulated destinations. Physical iPhone Safari, native sharing and external playback were not tested in this preview.

Release checks on the expanded catalog passed 109 unit tests, 22 layouts × 90 cards, upgrade and rollback, both finale formats and a synthetic 91-to-92 light completion with postcard export preview.

To inspect the original 86-light private bundle from an existing clone containing the base, run `git bundle verify /path/to/finale.bundle`, then `git fetch /path/to/finale.bundle refs/heads/work/finale:refs/heads/review-finale` and `git worktree add ../review-finale review-finale`. Check upstream changes, especially globe artwork and the generated index, before integration. Regenerate the index from merged sources and rerun checks. Publishing requires separate approval.
