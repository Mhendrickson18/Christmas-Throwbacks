# Christmas intensity and mood

These are editorial starting points. They describe how the holiday shapes the story and what a viewer might enjoy. They do not measure quality, streaming availability, ratings or audience consensus.

The [92 light records](playback/episodes.json) supply the premise, sources, year and existing family tags. [cheer-data.js](../src/cheer-data.js) assigns a level and one or more moods to each stable card ID. The two halves of each Office double share a profile, so 90 cards cover all 92 lights. Keep provider-specific renumbering and custom episodes out of this table.

| Level | Test | Anchor | Cards | Lights |
|---|---|---|---:|---:|
| 1 · Die Hard | Moving the story out of December would change little. | Bartlet for America | 6 | 6 |
| 2 · Festivus | A seasonal subplot or subversion makes the holiday visible. | The Strike | 14 | 14 |
| 3 · Office Christmas Party | A recognizable ritual sets the plot in motion. | Christmas Party | 29 | 31 |
| 4 · It's a Wonderful Life | A distinctly Christmas tradition or act of generosity shapes the payoff. | In Excelsis Deo | 14 | 14 |
| 5 · Miracle on 34th Street | The whole story belongs to Christmas lore, belief, celebration or music. | Rudolph the Red-Nosed Reindeer | 27 | 27 |

The anchor at level 1 is an invitation to debate. The West Wing retains its legacy ID the-west-wing-3-9 for Bartlet for America. A Christmas Day broadcast alone does not earn level 5. For example, The End of Time, Part One turns on the Master's return, while A Christmas Carol takes its structure from Dickens.

## Six overlapping moods

| Key | Editorial rule | Cards |
|---|---|---:|
| laugh | A comic set piece, farce or running joke is a main attraction. | 55 |
| feels | Reconciliation, loss, generosity or a family bond carries emotional weight. | 38 |
| nostalgia | Older television traditions, remembered favorites and explicit trips into a character's past. | 45 |
| music | Featured vocals, Christmas standards or a musical performance integral to the story. | 20 |
| kids | Exact membership of the existing Kid-Friendly tag. Use parental judgment. | 22 |
| adults | Grown-up relationship humor, difficult themes, political drama or darker comedy. | 33 |

The last two are independent choices. An untagged episode is neither automatically adult nor approved for children. Music can include a featured song in a story. A score alone, office karaoke in one half of a double, or a shelf of jazz records does not qualify.

## Music references

- [Peanuts holiday specials](https://www.peanuts.com/classic-holiday-specials), [the 1966 Grinch soundtrack](https://music.apple.com/us/album/dr-seuss-how-the-grinch-stole-christmas-original-tv/1455694199) and [Universal's Rankin/Bass collection](https://www.universalpicturesathome.com/movies/the-complete-rankinbass-christmas-collection) identify the original editions. The Rankin/Bass song adaptations and the Miser brothers' numbers are part of the appeal.
- [Jim Henson](https://www.henson.com/emmet-otter/), [Jule Styne](https://www.julestyne.com/Television/Mr._Magoo%27s_Christmas_Carol.php), [the 1974 Rankin/Bass recording](https://cartoonresearch.com/index.php/rankin-bass-twas-the-night-before-christmas-on-records/), [Howard Blake](https://music.apple.com/us/song/1652085391) and [Disney's Muppets listing](https://www.disneyplus.com/browse/entity-1b89aa5d-d2ab-4396-adcd-ba8c3e3776fd) provide additional musical context. The Claymation special is itself a Christmas concert.
- Doctor Who includes [Abigail's voice in A Christmas Carol](https://www.doctorwho.tv/news-and-features/51-surprising-uses-for-a-sonic-screwdriver) and [the Goblin Song in The Church on Ruby Road](https://www.doctorwho.tv/news-and-features/doctor-who-releases-christmas-single-the-goblin-song).
- The Guardians holiday special includes [Here It Is Christmastime](https://music.apple.com/us/song/1655062543) by Kevin Bacon and Old 97’s.
- The four Glee episodes feature holiday performances. See the [cast's Christmas recordings](https://music.apple.com/us/album/glee-christmas-songs/1653445782) alongside the individual episode records.

When adding a new card, check the level against the nearest two anchors, pick at least one mood and mirror the family tag exactly. Recheck counts and both halves of any multipart story. Some combinations are deliberately sparse. In this edition music occurs only at levels 4 and 5, while kids occurs at levels 3 and 5.

## Private preview and integration

Lights 87–92 extend the 604f2fd catalog. The first 86 lights retain their destinations, IDs, artwork and ratings. Run node tools/pages.cjs --check then node build.cjs. The hosted index uses the assets directory, while Christmas-Throwbacks.html embeds the scenes and music.

Opening an empty profile draws a weighted card, then stores the daily selection. Shakes finish unoffered cards before recycling, with unwatched stories ahead of reruns. Within those choices the globe switches shows whenever another is available. It aims for two intervening shows and allows shorter gaps when the remaining mix is too narrow. A single remaining series can still advance. Previous and deliberate visits can revisit cards.

The picker counts the remaining cards for each show. It reserves enough turns for the largest shows so they do not pile up at the end. The opening draw still uses square-root weights to balance series sizes. Later draws also give more weight to shows running low on possible starting positions. Favorite shows, preferred services, stronger links and closer cheer levels still influence the draw. A saved provider filter remains a hard constraint. Mood-specific refills leave unrelated offer history intact.

The dial and mood are optional, tab-local session settings. Pick a number and press Shake or choose a mood for an immediate draw. A level includes its two neighbors where they exist. The current mood is required. Surprise me clears the tuning and keeps saved filters. Unrated custom additions participate in the open shuffle. Explicit browsing still works outside the current mood. Christmas Court is optional after watching or in a built-in episode’s details. Its localStorage keys start with xmas-episodes-court-v1: and record one changeable ruling per story on the current browser. Absolutely raises its level to at least 4, I’ll allow it sets 3, and Objection caps it at 2. Clearing the ruling restores the original level. Rulings are independent of watched lights and are excluded from legacy backups and progress URLs.

Tests require Node, jsdom, Python Playwright and Chromium. Run node --test tests/*.test.cjs, node tests/review-regression.cjs, python tests/cheer.py and python tests/season-layout.py. Set CHROMIUM_PATH to the browser binary. The broader regression checks are tests/season.py, tests/viewing.py, tests/upgrade.py and tests/journeys.py with BASELINE_PIN=dcf96da. External playback and physical phone controls were not tested.

The tiebreaker is a proposal only. No new accounts, analytics or remote storage were added.
