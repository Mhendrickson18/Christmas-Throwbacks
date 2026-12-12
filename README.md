# Christmas Throwbacks

Shake the snow globe for a Christmas episode, choose a streaming service, and mark it watched after the credits. The first shake starts the original jazz score when sound is enabled. Browse shows opens the collection, progress lights, bingo and backup controls. Episode details include alternate links, narration and a picture to save or share. Streaming availability and subscriptions vary.

Search by show name or include the premiere year in parentheses. Review the holiday matches before adding episodes. You can enter missing episodes manually. Search results use filtered and reformatted data from [TVmaze](https://www.tvmaze.com/api) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

Progress is local to each browser and origin. Save a backup under Browse shows → Family settings before switching addresses. Restoring replaces local progress and preferences.

## Development

Use Node 22 or later. Run `node build.cjs` after editing src or assets. Commit the rebuilt index.html with the source. The generated Christmas-Throwbacks.html is a standalone local copy. The hosted app uses index.html, assets, api/episodes.js and src/search.js. The API imports the same search logic used by the browser.

Vercel serves the checked-in site without a framework build. Test on a protected preview branch before any separately approved production release. A protected preview requires an authorized Vercel session. GitHub source visibility is independent of deployment protection.

## Checks

Install jsdom locally for search tests. Run these commands from the repository root.

    npm install --no-save --package-lock=false jsdom
    node build.cjs
    node --test tests/data.test.cjs tests/search.test.cjs
    node tests/review-regression.cjs
    node tests/optics.cjs
    node tests/music.cjs

The regression suite reads the original catalog from commit 0afe7f91. With a shallow checkout, set REVIEW_BASELINE to the original index.html path. On macOS with Command Line Tools, run the offscreen WebKit checks.

    mkdir -p proof
    node tests/review-native.cjs
    node tests/accept.cjs

The older test.py targets the previous interface. Automated checks do not establish speaker quality, subscription access, real-device performance or TV remote behavior.
