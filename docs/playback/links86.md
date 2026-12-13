# US viewing links | 12 December 2026

Baseline 80c7b93. Opened the 86 default destinations and checked names, years or episode numbers, including both Office pairs. Reviewed 156 distinct non-search URLs with public web retrieval and signed-out browser follow-up. A page match confirms identity only. Region, subscription, device handoff, price and playback can change. Of 29 generic JustWatch searches attempted, 20 could not be verified. These remain last-resort searches. The Netflix West Wing page reported a regional restriction for the research client. Its US availability needs device confirmation.

## Results with no household settings

21 primary links changed. 13 Roku episode players for Coach, Monk, Psych and The Nanny opened the correct player in Chrome. Seven Raymond episode pages on Paramount+ replace Apple options, completing all eight. The Snowman now opens the Fandango at Home listing for the 1982 film, identified by its official indexed listing and the US guide. The app retains the title guide. Roku lists Fawesome for Oy to the World, but the Roku player selector skips it. We retained that title guide.

The revised defaults include 38 subscription pages, 14 ad-supported routes, 32 Apple options, one rental and one title guide. No autoplay was tested. We kept Apple for 13 Doctor Who specials because standalone AMC+ routes redirected home. The alternate AMC+ via Prime season links give provider-specific numbers. A channel subscription is separate. No verified episode IDs emerged for Netflix or Glee's US subscription services.

A signed-out check of all 19 existing Prime season listings found separate channels or purchase on eight Raymond and three Psych episode rows, despite broader US guide listings. The Prime-only filter excludes those. Among multiple selected services, the exact episode wins before provider order. An explicitly selected service still beats an unselected option. A direct Roku player wins among unselected providers. Review the evidence in destinations.json. Recheck actual episode rows, redirects, alternate numbering, ad markers and pricing before refreshing.

## Reproduce and integrate

Run node tools/pages.cjs, node tools/pages.cjs --check, node build.cjs and node --test tests/*.test.cjs. With Playwright and CHROMIUM_PATH, run tests/season.py, tests/season-layout.py, tests/viewing.py, tests/upgrade.py and tests/journeys.py using Python and BASELINE_PIN=80c7b93. The season test checks the actual card href for every bulb. Journeys intercepts outbound links. These tests cover site behavior only. Rebuild index.html after integrating any concurrent art changes.
