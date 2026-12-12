# Christmas Throwbacks

Open tonight’s pick or shake the snow globe for another episode. Use the labeled link to visit a provider, viewing guide or search. Confirm after the credits to light the tree and get the next pick. A return alone does not mark anything watched. With sound enabled, tap the speaker to start the jazz without changing your pick, or shake the globe. Use Music to mute, restart or open the song in a new tab. If the phone controls volume, use its side buttons. Browse shows opens the collection, progress lights, bingo and backup controls. Episode details include alternate links, narration and a picture to save or share. Streaming availability and subscriptions vary.

Find searches the collection locally by episode, show, part and number. For another show, search online by name or include the premiere year in parentheses. Review the holiday matches before adding episodes. You can enter missing episodes manually. Search results use filtered and reformatted data from [TVmaze](https://www.tvmaze.com/api) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

Progress is local to each browser and origin. Save a backup under Browse shows → Family settings before switching addresses. Restoring replaces the original six backup records. New service choices, favorites and offer history are browser-local. Partial stories and open viewing cards are tab-local. Choose services in order in Family settings. Use Favorite show on the show or episode details page.

## Development

Use Node 22 or later. Run `node build.cjs` after editing src or assets. Commit the rebuilt index.html with the source. The generated Christmas-Throwbacks.html is a standalone local copy. The hosted app uses index.html, assets, api/episodes.js and src/search.js. The API imports the same search logic used by the browser.

Vercel serves the checked-in site without a framework build. Test on a protected preview branch before any separately approved production release. A protected preview requires an authorized Vercel session. GitHub source visibility is independent of deployment protection.

## Music

The hosted page requests assets/window-seat-december.mp3 only after a sound gesture with sound enabled. This is a 9-minute, 36-second recording of all three variations in src/sound.js. The player loops, pauses on a streaming handoff or when hidden, and can play without Web Audio. Web Audio provides the chimes and plays the score if the recording fails or stalls. The portable HTML embeds the same recording. The on/off preference still uses the original storage key.

The checked-in MP3 requires no server-side rendering. Only when changing the score, run `python tools/render-score.py` with Playwright Chromium and FFmpeg including libmp3lame, review the result and rebuild. The renderer intercepts its virtual origin locally. Test with `python tests/music-browser.py chromium` and `python tests/music-browser.py webkit`. Physical audio routing and volume still require a device check.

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
