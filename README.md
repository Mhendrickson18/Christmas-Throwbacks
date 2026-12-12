# The Christmas episodes

[Open the globe](https://the-christmas-episodes.vercel.app/)

Tap the globe to pick an episode. Sound controls both the original piano music and the bells. Choose a service on the card or use Where to watch to search JustWatch in the US. Sign in and play in the service. A link does not establish access or ownership. Apple TV show links open the series when a specific episode link is missing.

Search by show name, check the results and add the ones you want. For a remake, include the premiere year in parentheses. The search checks titles and summaries for holiday clues. It can miss episodes or return false matches. Manual entry stays available. Episode data for searches comes from [TVmaze](https://www.tvmaze.com/api) under [CC BY-SA](https://creativecommons.org/licenses/by-sa/4.0/). Search results are filtered and reformatted.

Each browser saves its own lights, pick, show list, sound setting and bingo card. The original Claude page and this site have separate storage.

## Publishing

Vercel serves index.html and api/episodes.js without a framework, build step, account key or paid model. Push to main to publish. Keep the preview artwork, favicon and page together. If you make a separate copy, update the absolute preview addresses in index.html.

## Checks

Use Python 3.10 or later and Node 22 or later. From an environment with Playwright installed, run:

    python3 -m playwright install chromium
    python3 test.py https://the-christmas-episodes.vercel.app

The suite uses a real browser download and a real TVmaze lookup. It simulates the speech and phone share interfaces. Screenshots stay in shots/. Test on an actual phone to check the speaker, share sheet and which streaming apps open.
