# Christmas Throwbacks

Open tonight’s pick or shake the snow globe for another episode. Use the labeled link to visit a provider, viewing guide or search. Confirm after the credits to light the tree and get the next pick. A return alone does not mark anything watched. Tap the speaker to start the jazz without changing your pick. A new browser starts muted. Use Music to mute, restart or open the song in a new tab. If the phone controls volume, use its side buttons. Browse shows opens the collection, progress lights, bingo and backup controls. Episode details include alternate links, narration and a picture to save or share. Streaming availability and subscriptions vary.

[Season lights and filters](docs/playback/season.md) now cover 86 installments across 84 picks with the [Christmas Classics, Doctor Who and Glee expansion](docs/playback/classics.md). Tap the pool to limit shakes and the lights counter to review or share progress.

Find searches the collection locally by episode, show, part and number. For another show, search online by name or include the premiere year in parentheses. Review the holiday matches before adding episodes. You can enter missing episodes manually. Search results use filtered and reformatted data from [TVmaze](https://www.tvmaze.com/api) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

Progress is local to each browser and origin. Save a backup under Browse shows → Family settings before switching addresses. Restoring replaces the original six backup records. Service choices, filters, volume, favorites and offer history stay on the current browser. The watched record includes partially completed stories. Open viewing cards and the last Undo target stay in the tab. Choose services in order in Family settings. Use Favorite show on the show or episode details page.

## Development

Use Node 22 or later. Run `node build.cjs` after editing src or assets. Commit the rebuilt index.html with the source. The generated Christmas-Throwbacks.html is a standalone local copy. The hosted app uses index.html, assets, api/episodes.js and src/search.js. The API imports the same search logic used by the browser.

Vercel serves the checked-in site without a framework build. Test on a protected preview branch before any separately approved production release. A protected preview requires an authorized Vercel session. GitHub source visibility is independent of deployment protection.

## Music

The [Airmen of Note set](docs/music.md) opens with “Good King Wenceslas and His Merry Band” and continues into “O Christmas Tree” at 3:59. The existing MP3 permalink serves the new recording. Tap Music or shake with sound enabled to play it. Playback loops and pauses on a streaming handoff or when hidden. The recorded 27-second backup and the two short sound effects use Web Audio. The portable HTML embeds the full set too. The original on/off preference is preserved. M toggles music on the main screen.

No server-side rendering or third-party music connections are needed. Test with `python tests/music-browser.py chromium` and `python tests/music-browser.py webkit`. Physical audio routing and volume still require a device check.

## Checks

See [Playback integration](docs/playback/INTEGRATION.md) for the complete check sequence, service-page refresh, data boundaries and release checklist. Do a full checkout for comparison tests. For a quick local check use Node 22 or later.

    npm install --no-save --package-lock=false jsdom@26.1.0 @napi-rs/canvas@0.1.100
    mkdir -p proof
    node tools/pages.cjs --check
    node build.cjs
    node --test tests/*.test.cjs
    node tests/review-regression.cjs
    node tests/continuity.cjs

The older test.py targets the previous interface. Automated checks do not establish speaker quality, subscription access, real-device performance or TV remote behavior.
