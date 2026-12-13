// Public lights. Bit positions are permanent, independent of shelf order,
// enabled shows, favorites and custom collections. See docs/playback/episodes.json.
(() => {
'use strict'
/** @type {[id: string, part: number, runtime: number, hook: string, vibes: VibeTag[]][]} */
const rows=[
  ["modern-family-1-10", 1, 21, "Phil finds a burn on the couch and calls off Christmas until one of the kids confesses.", ["Family Friction", "Cozy & Heartfelt"]],
  ["modern-family-3-10", 1, 21, "The family has one free night for Christmas dinner, and it starts in a few hours.", ["Family Friction", "Offbeat Comedy"]],
  ["modern-family-5-10", 1, 21, "Why buy a Christmas tree when Jay can drag Manny into the woods to wrestle one down?", ["Family Friction", "Cozy & Heartfelt"]],
  ["modern-family-7-9", 1, 21, "Gloria books a mountain cabin for a white Christmas and walks into a heat wave.", ["Family Friction", "Offbeat Comedy"]],
  ["modern-family-10-10", 1, 21, "Phil needs a tree to sell a house, and the family Christmas tree is right there.", ["Family Friction", "Offbeat Comedy"]],
  ["modern-family-11-9", 1, 20, "Cam wants everyone happy at Christmas dinner, which makes Mitchell very suspicious.", ["Family Friction", "Cozy & Heartfelt"]],
  ["raymond-1-12", 1, 23, "A question about Santa has Ray taking a hard look at Dad’s Mickey Mantle autograph.", ["Family Friction", "Cozy & Heartfelt", "90s/00s Nostalgia"]],
  ["raymond-2-12", 1, 21, "Ray and Debra want five minutes alone for Christmas, but Marie lives across the street.", ["Family Friction", "Offbeat Comedy"]],
  ["raymond-3-12", 1, 21, "If everyone loves Ray’s engraved Christmas toaster, why haven’t his parents called?", ["Family Friction", "Offbeat Comedy", "90s/00s Nostalgia"]],
  ["raymond-4-11", 1, 22, "Ray plans a Christmas portrait for Marie without agreeing on who counts as family.", ["Family Friction", "90s/00s Nostalgia", "Kid-Friendly"]],
  ["raymond-5-11", 1, 22, "Ray’s Christmas gift for Debra is awfully generous for a man who wants a golf trip.", ["Family Friction", "Offbeat Comedy"]],
  ["raymond-6-12", 1, 22, "Marie and Debra write a Christmas letter the Barones might like to see before it goes out.", ["Family Friction", "Offbeat Comedy"]],
  ["raymond-7-11", 1, 22, "Ray tells Debra he’s found the perfect Christmas gift before he’s even been shopping.", ["Family Friction", "Offbeat Comedy"]],
  ["raymond-8-10", 1, 22, "Ray replaces Dad’s ruined jazz records for Christmas, one ill-advised CD at a time.", ["Family Friction", "Cozy & Heartfelt", "90s/00s Nostalgia"]],
  ["the-nanny-1-8", 1, 21, "Fran spends her first Sheffield Christmas bonus before Maxwell hands it over.", ["Workplace Chaos", "Cozy & Heartfelt", "90s/00s Nostalgia"]],
  ["the-nanny-3-12", 1, 22, "Maxwell wants Maggie at a Swiss convent for winter break, but Fran has a kibbutz in mind.", ["Family Friction", "90s/00s Nostalgia"]],
  ["the-nanny-3-14", 1, 23, "Fran and Brighton head to the North Pole to save Christmas with a talking dog.", ["Animated", "Kid-Friendly", "Offbeat Comedy"]],
  ["coach-3-12", 1, 23, "Of all people, Hayden’s ex-wife has a gift idea to snap him out of his Christmas funk.", ["Family Friction", "Cozy & Heartfelt", "90s/00s Nostalgia"]],
  ["coach-5-12", 1, 22, "A mix-up under the Christmas tree leaves Judy wondering if Dauber just proposed.", ["Offbeat Comedy", "90s/00s Nostalgia"]],
  ["coach-6-12", 1, 23, "Luther traces his family tree and finds enough Van Dams to pack a Christmas party.", ["Cozy & Heartfelt", "90s/00s Nostalgia"]],
  ["coach-9-8", 1, 22, "A playoff run could keep Hayden on the sidelines for his little boy’s first Christmas.", ["Cozy & Heartfelt", "90s/00s Nostalgia", "Kid-Friendly"]],
  ["seinfeld-3-12", 1, 20, "George finds Elaine a cashmere Christmas bargain if she can overlook one little red dot.", ["Workplace Chaos", "Offbeat Comedy", "90s/00s Nostalgia"]],
  ["seinfeld-4-12", 1, 20, "Elaine spots a problem with her Christmas photo just after she mails the cards.", ["Offbeat Comedy", "90s/00s Nostalgia"]],
  ["seinfeld-6-10", 1, 20, "Jerry faces a high school rematch while Kramer talks politics as a store Santa.", ["Workplace Chaos", "Offbeat Comedy", "90s/00s Nostalgia"]],
  ["seinfeld-7-10", 1, 20, "Jerry’s holiday attempt to be polite gets him far more gum than he bargained for.", ["Offbeat Comedy", "90s/00s Nostalgia"]],
  ["seinfeld-8-10", 1, 20, "Can George outdo a shipwreck survivor in a holiday sob story contest for an apartment?", ["Offbeat Comedy", "90s/00s Nostalgia"]],
  ["seinfeld-9-10", 1, 21, "Frank puts up the Festivus pole and invites the family to air their grievances.", ["Family Friction", "Offbeat Comedy", "90s/00s Nostalgia"]],
  ["the-office-2-10", 1, 21, "Michael turns Secret Santa into a swap, putting Jim’s teapot for Pam up for grabs.", ["Workplace Chaos", "Offbeat Comedy", "Cozy & Heartfelt"]],
  ["the-office-3-10", 1, 21, "A Christmas card with one very bad photo edit sends Michael straight to Benihana.", ["Workplace Chaos", "Offbeat Comedy", "90s/00s Nostalgia"]],
  ["the-office-3-10", 2, 21, "Pam and Karen take on Angela’s office Christmas party with karaoke and margaritas.", ["Workplace Chaos", "Offbeat Comedy"]],
  ["the-office-5-11", 1, 21, "Phyllis has every detail of her Moroccan Christmas party covered except the fire risk.", ["Workplace Chaos", "Offbeat Comedy"]],
  ["the-office-6-13", 1, 22, "Phyllis gets the office Santa suit and Michael treats it like a hostile takeover.", ["Workplace Chaos", "Offbeat Comedy"]],
  ["the-office-7-11", 1, 22, "Michael moves Christmas for Holly while Jim picks a snowball fight with Dwight.", ["Workplace Chaos", "Cozy & Heartfelt"]],
  ["the-office-7-11", 2, 22, "An unexpected Christmas guest finds Holly while Dwight keeps Jim dodging snowballs.", ["Workplace Chaos", "Offbeat Comedy"]],
  ["the-office-8-10", 1, 22, "Andy grants Christmas wishes, but Erin has a few thoughts about his new girlfriend.", ["Workplace Chaos", "Offbeat Comedy"]],
  ["the-office-9-9", 1, 22, "Nobody planned the office Christmas party, so Dwight gets to decide who’s been impish.", ["Workplace Chaos", "Offbeat Comedy"]],
  ["the-west-wing-1-10", 1, 41, "At Christmas, a coat Toby gave away ties him to a homeless veteran he never met.", ["Drama", "Cozy & Heartfelt"]],
  ["the-west-wing-2-10", 1, 41, "At the White House, Christmas music takes Josh straight back to the day he was shot.", ["Drama", "90s/00s Nostalgia"]],
  ["the-west-wing-3-9", 1, 42, "A December hearing takes Leo back to the day he pitched a presidency on a napkin.", ["Drama", "90s/00s Nostalgia"]],
  ["the-west-wing-4-11", 1, 43, "As snow falls on the White House at Christmas, Toby’s estranged dad walks in.", ["Drama", "Family Friction"]],
  ["the-west-wing-5-9", 1, 41, "Bartlet’s daughters bring Christmas home to the White House, along with a bid for Congress.", ["Drama", "Family Friction"]],
  ["the-west-wing-6-9", 1, 40, "With Christmas near, Bartlet has a summit in China and Josh has an asteroid scare.", ["Drama", "90s/00s Nostalgia"]],
  ["psych-2-10", 1, 43, "Christmas dinner at the Gusters’ gets awkward when Dad tops the list of murder suspects.", ["Mystery", "Family Friction"]],
  ["psych-3-9", 1, 43, "A little girl hires Shawn and Gus to get a mall Santa out of jail for Christmas.", ["Mystery", "Offbeat Comedy", "90s/00s Nostalgia"]],
  ["psych-5-14", 1, 43, "Shawn’s Christmas dream drops him in a Santa Barbara where he never came home.", ["Mystery", "Cozy & Heartfelt"]],
  ["monk-4-9", 1, 40, "A bottle makes the rounds at the police Secret Santa and leaves Monk a poisoning to solve.", ["Mystery", "Workplace Chaos"]],
  ["monk-5-9", 1, 39, "After forty years apart, Monk and his dad have a truck cab to share for Christmas.", ["Mystery", "Family Friction", "Cozy & Heartfelt"]],
  ["monk-6-10", 1, 40, "A rooftop Santa ties up holiday traffic and leaves Monk with some explaining to do.", ["Mystery", "Offbeat Comedy"]],
  ["monk-7-9", 1, 40, "Monk takes a Christmas case while the captain puts his faith in a monastery fountain.", ["Mystery", "Cozy & Heartfelt"]]
]
// Append new installments here. Never reorder released entries.
// BEGIN CLASSICS
/** @type {SpecialEpisode[]} */
const additions=[
  {"id":"christmas-classics-charlie-brown","showId":"christmas-classics","part":1,"title":"A Charlie Brown Christmas","year":1965,"s":null,"e":null,"runtime":25,"hook":"Can Charlie Brown get his cast to stop dancing long enough to rehearse the Christmas play?","vibes":["Animated","Cozy & Heartfelt","Kid-Friendly"],"format":"Cartoon","tags":["Peanuts","Snoopy","Linus","animation","animated"],"plate":"christmas-classics-charlie-brown","prop":null},
  {"id":"christmas-classics-rudolph","showId":"christmas-classics","part":1,"title":"Rudolph the Red-Nosed Reindeer","year":1964,"s":null,"e":null,"runtime":53,"hook":"A reindeer with a glowing nose meets the one elf in Santa’s crew who’d rather fix teeth.","vibes":["Animated","Kid-Friendly"],"format":"Stop-motion","tags":["Rankin Bass","Hermey","Burl Ives","animation","animated"],"plate":"christmas-classics-rudolph","prop":null},
  {"id":"christmas-classics-grinch","showId":"christmas-classics","part":1,"title":"How the Grinch Stole Christmas!","year":1966,"s":null,"e":null,"runtime":25,"hook":"The Grinch has a Santa suit, a sleigh and a plan to rob Whoville blind by dawn.","vibes":["Animated","Offbeat Comedy","Kid-Friendly"],"format":"Cartoon","tags":["Dr Seuss","Boris Karloff","Whoville","animation","animated"],"plate":"christmas-classics-grinch","prop":null},
  {"id":"christmas-classics-frosty","showId":"christmas-classics","part":1,"title":"Frosty the Snowman","year":1969,"s":null,"e":null,"runtime":25,"hook":"A silk hat brings Frosty to life for Christmas, and the magician wants it back.","vibes":["Animated","Cozy & Heartfelt","Kid-Friendly"],"format":"Cartoon","tags":["Rankin Bass","snowman","animation","animated"],"plate":"christmas-classics-frosty","prop":null},
  {"id":"christmas-classics-santa-claus","showId":"christmas-classics","part":1,"title":"Santa Claus Is Comin' to Town","year":1970,"s":null,"e":null,"runtime":51,"hook":"Kris Kringle has a sack full of Christmas toys for a town where toys are illegal.","vibes":["Animated","Kid-Friendly"],"format":"Stop-motion","tags":["Rankin Bass","Kris Kringle","Santa Claus is coming to town","animation","animated"],"plate":"christmas-classics-santa-claus","prop":null},
  {"id":"christmas-classics-year-without-santa","showId":"christmas-classics","part":1,"title":"The Year Without a Santa Claus","year":1974,"s":null,"e":null,"runtime":50,"hook":"Santa calls in sick and leaves his wife to broker peace between Heat Miser and Snow Miser.","vibes":["Animated","Offbeat Comedy","Kid-Friendly"],"format":"Stop-motion","tags":["Rankin Bass","Heat Miser","Snow Miser","animation","animated"],"plate":"christmas-classics-year-without-santa","prop":null},
  {"id":"christmas-classics-claymation","showId":"christmas-classics","part":1,"title":"A Claymation Christmas Celebration","year":1987,"s":null,"e":null,"runtime":24,"hook":"Two dinosaurs host a Christmas concert where the camels sing and the penguins skate.","vibes":["Animated","Offbeat Comedy","Kid-Friendly"],"format":"Claymation","tags":["Will Vinton","California Raisins","stop motion","animation","animated"],"plate":"christmas-classics-claymation","prop":null},
  {"id":"christmas-classics-garfield","showId":"christmas-classics","part":1,"title":"A Garfield Christmas Special","year":1987,"s":null,"e":null,"runtime":23,"hook":"Garfield braces for Christmas on the farm without counting on Jon’s feisty grandma.","vibes":["Animated","Cozy & Heartfelt","Kid-Friendly"],"format":"Cartoon","tags":["Jim Davis","Odie","animation","animated"],"plate":"christmas-classics-garfield","prop":null},
  {"id":"christmas-classics-mickey","showId":"christmas-classics","part":1,"title":"Mickey's Christmas Carol","year":1983,"s":null,"e":null,"runtime":26,"hook":"Scrooge McDuck counts pennies on Christmas Eve as three ghosts prepare to call.","vibes":["Animated","Cozy & Heartfelt","Kid-Friendly"],"format":"Cartoon","tags":["Disney","Scrooge McDuck","Mickey Mouse","animation","animated"],"plate":"christmas-classics-mickey","prop":null},
  {"id":"christmas-classics-emmet-otter","showId":"christmas-classics","part":1,"title":"Emmet Otter's Jug-Band Christmas","year":1977,"s":null,"e":null,"runtime":49,"hook":"Emmet and Ma secretly enter the same talent show to buy each other Christmas gifts.","vibes":["Cozy & Heartfelt","Kid-Friendly"],"format":"Puppets","tags":["Jim Henson","Muppets"],"plate":"christmas-classics-emmet-otter","prop":null},
  {"id":"christmas-classics-snowman","showId":"christmas-classics","part":1,"title":"The Snowman","year":1982,"s":null,"e":null,"runtime":26,"hook":"At midnight on Christmas Eve, a boy discovers his snowman has plans for the night.","vibes":["Animated","Cozy & Heartfelt","Kid-Friendly"],"format":"Cartoon","tags":["Raymond Briggs","Walking in the Air","animation","animated"],"plate":"christmas-classics-snowman","prop":null},
  {"id":"christmas-classics-drummer-boy","showId":"christmas-classics","part":1,"title":"The Little Drummer Boy","year":1968,"s":null,"e":null,"runtime":25,"hook":"What can an orphan bring a newborn king in Bethlehem when all he has is a drum?","vibes":["Animated","Drama","Cozy & Heartfelt"],"format":"Stop-motion","tags":["Rankin Bass","Nativity","animation","animated"],"plate":"christmas-classics-drummer-boy","prop":null},
  {"id":"christmas-classics-twas-the-night","showId":"christmas-classics","part":1,"title":"'Twas the Night Before Christmas","year":1974,"s":null,"e":null,"runtime":24,"hook":"One rude letter from a mouse could cost the whole town a visit from Santa Claus.","vibes":["Animated","Kid-Friendly"],"format":"Cartoon","tags":["Rankin Bass","clock","animation","animated"],"plate":"christmas-classics-twas-the-night","prop":null},
  {"id":"christmas-classics-magoo","showId":"christmas-classics","part":1,"title":"Mr. Magoo’s Christmas Carol","year":1962,"s":null,"e":null,"runtime":52,"hook":"Magoo takes the stage as Scrooge with three ghosts eager to steal his Christmas show.","vibes":["Animated","Cozy & Heartfelt"],"format":"Cartoon","tags":["Scrooge","Dickens","animation","animated"],"plate":"christmas-classics-magoo","prop":null},
  {"id":"christmas-classics-charlie-brown-again","showId":"christmas-classics","part":1,"title":"It’s Christmastime Again, Charlie Brown","year":1992,"s":null,"e":null,"runtime":22,"hook":"Charlie Brown needs gift money while Sally frets over one word in the Christmas play.","vibes":["Animated","90s/00s Nostalgia","Kid-Friendly"],"format":"Cartoon","tags":["Peanuts","Snoopy","animation","animated"],"plate":"christmas-classics-charlie-brown-again","prop":null},
  {"id":"christmas-classics-muppets-letters","showId":"christmas-classics","part":1,"title":"A Muppets Christmas: Letters to Santa","year":2008,"s":null,"e":null,"runtime":45,"hook":"Gonzo has three letters for Santa, one night and a very long trip to the North Pole.","vibes":["Offbeat Comedy","Kid-Friendly"],"format":"Puppets","tags":["Jim Henson","Kermit","Gonzo"],"plate":"christmas-classics-muppets-letters","prop":null},
  {"id":"christmas-classics-prep-landing","showId":"christmas-classics","part":1,"title":"Prep & Landing","year":2009,"s":null,"e":null,"runtime":23,"hook":"After 227 years on Santa’s crew, Wayne gets a rookie partner instead of a promotion.","vibes":["Animated","Workplace Chaos","Kid-Friendly"],"format":"CG animation","tags":["Disney","cartoon","animation","animated"],"plate":"christmas-classics-prep-landing","prop":null},
  {"id":"christmas-classics-naughty-nice","showId":"christmas-classics","part":1,"title":"Prep & Landing: Naughty vs. Nice","year":2011,"s":null,"e":null,"runtime":23,"hook":"A kid hacks the North Pole’s tech and Wayne has to call in the Coal Bucket Brigade.","vibes":["Animated","Workplace Chaos","Kid-Friendly"],"format":"CG animation","tags":["Disney","cartoon","animation","animated"],"plate":"christmas-classics-naughty-nice","prop":null},
  {"id":"doctor-who-2005","showId":"doctor-who","part":1,"title":"The Christmas Invasion","year":2005,"s":null,"e":null,"runtime":58,"hook":"Rose comes home for Christmas just as the Sycorax put Earth on their wish list.","vibes":["Sci-Fi","Drama","90s/00s Nostalgia"],"format":"Christmas special","tags":["TARDIS","Dr Who","David Tennant"],"plate":"doctor-who-2005","prop":null},
  {"id":"doctor-who-2006","showId":"doctor-who","part":1,"title":"The Runaway Bride","year":2006,"s":null,"e":null,"runtime":59,"hook":"A bride lands in the TARDIS on Christmas Eve when she should be walking down the aisle.","vibes":["Sci-Fi","Offbeat Comedy","90s/00s Nostalgia"],"format":"Christmas special","tags":["TARDIS","Dr Who","David Tennant"],"plate":"doctor-who-2006","prop":null},
  {"id":"doctor-who-2007","showId":"doctor-who","part":1,"title":"Voyage of the Damned","year":2007,"s":null,"e":null,"runtime":70,"hook":"The Titanic hits the TARDIS on Christmas Eve, and the angels on board are armed.","vibes":["Sci-Fi","Drama"],"format":"Christmas special","tags":["TARDIS","Dr Who","David Tennant"],"plate":"doctor-who-2007","prop":null},
  {"id":"doctor-who-2008","showId":"doctor-who","part":1,"title":"The Next Doctor","year":2008,"s":null,"e":null,"runtime":60,"hook":"Cybermen stalk London on Christmas Eve as two men answer to the name of the Doctor.","vibes":["Sci-Fi","Mystery","90s/00s Nostalgia"],"format":"Christmas special","tags":["TARDIS","Dr Who","David Tennant"],"plate":"doctor-who-2008","prop":null},
  {"id":"doctor-who-2009","showId":"doctor-who","part":1,"title":"The End of Time, Part One","year":2009,"s":null,"e":null,"runtime":59,"hook":"The Master returns on Christmas Eve and the Doctor turns to Donna’s granddad for help.","vibes":["Sci-Fi","Drama"],"format":"Christmas special","tags":["TARDIS","Dr Who","David Tennant"],"plate":"doctor-who-2009","prop":null,"displayNote":"The story concludes in The End of Time, Part Two, the New Year’s special."},
  {"id":"doctor-who-2010","showId":"doctor-who","part":1,"title":"A Christmas Carol","year":2010,"s":null,"e":null,"runtime":60,"hook":"A falling spaceship gives the Doctor one Christmas Eve to change a miser’s heart.","vibes":["Sci-Fi","Cozy & Heartfelt"],"format":"Christmas special","tags":["TARDIS","Dr Who","Matt Smith"],"plate":"doctor-who-2010","prop":null},
  {"id":"doctor-who-2011","showId":"doctor-who","part":1,"title":"The Doctor, the Widow and the Wardrobe","year":2011,"s":null,"e":null,"runtime":58,"hook":"A wartime Christmas gift from the caretaker opens a door into a snowy forest.","vibes":["Sci-Fi","Cozy & Heartfelt"],"format":"Christmas special","tags":["TARDIS","Dr Who","Matt Smith"],"plate":"doctor-who-2011","prop":null},
  {"id":"doctor-who-2012","showId":"doctor-who","part":1,"title":"The Snowmen","year":2012,"s":null,"e":null,"runtime":60,"hook":"A Victorian governess calls on the Doctor when the Christmas snow starts biting.","vibes":["Sci-Fi","Mystery"],"format":"Christmas special","tags":["TARDIS","Dr Who","Matt Smith"],"plate":"doctor-who-2012","prop":null},
  {"id":"doctor-who-2013","showId":"doctor-who","part":1,"title":"The Time of the Doctor","year":2013,"s":null,"e":null,"runtime":60,"hook":"Clara needs a date for Christmas dinner, but the Doctor’s enemies have other plans.","vibes":["Sci-Fi","Drama"],"format":"Christmas special","tags":["TARDIS","Dr Who","Matt Smith"],"plate":"doctor-who-2013","prop":null},
  {"id":"doctor-who-2014","showId":"doctor-who","part":1,"title":"Last Christmas","year":2014,"s":null,"e":null,"runtime":60,"hook":"An Arctic base is under siege and the Doctor’s best hope is a man in a red suit.","vibes":["Sci-Fi","Mystery"],"format":"Christmas special","tags":["TARDIS","Dr Who","Peter Capaldi"],"plate":"doctor-who-2014","prop":null},
  {"id":"doctor-who-2015","showId":"doctor-who","part":1,"title":"The Husbands of River Song","year":2015,"s":null,"e":null,"runtime":56,"hook":"River Song needs a surgeon for Christmas and doesn’t recognize the Doctor she gets.","vibes":["Sci-Fi","Offbeat Comedy","Cozy & Heartfelt"],"format":"Christmas special","tags":["TARDIS","Dr Who","Peter Capaldi"],"plate":"doctor-who-2015","prop":null},
  {"id":"doctor-who-2016","showId":"doctor-who","part":1,"title":"The Return of Doctor Mysterio","year":2016,"s":null,"e":null,"runtime":59,"hook":"A masked hero joins the Doctor to fight brain-swapping aliens in New York at Christmas.","vibes":["Sci-Fi","Offbeat Comedy"],"format":"Christmas special","tags":["TARDIS","Dr Who","Peter Capaldi"],"plate":"doctor-who-2016","prop":null},
  {"id":"doctor-who-2017","showId":"doctor-who","part":1,"title":"Twice Upon a Time","year":2017,"s":null,"e":null,"runtime":59,"hook":"Two Doctors meet in the Christmas snow, each determined to stay exactly who he is.","vibes":["Sci-Fi","Drama","Cozy & Heartfelt"],"format":"Christmas special","tags":["TARDIS","Dr Who","Peter Capaldi"],"plate":"doctor-who-2017","prop":null},
  {"id":"doctor-who-2023","showId":"doctor-who","part":1,"title":"The Church on Ruby Road","year":2023,"s":null,"e":null,"runtime":56,"hook":"A baby vanishes at Christmas and Ruby sets off with the Doctor in pursuit of goblins.","vibes":["Sci-Fi","Mystery"],"format":"Christmas special","tags":["TARDIS","Dr Who","Ncuti Gatwa"],"plate":"doctor-who-2023","prop":null},
  {"id":"doctor-who-2024","showId":"doctor-who","part":1,"title":"Joy to the World","year":2024,"s":null,"e":null,"runtime":56,"hook":"Joy opens a door on Christmas Day and finds a hotel with a dinosaur problem.","vibes":["Sci-Fi","Cozy & Heartfelt"],"format":"Christmas special","tags":["TARDIS","Dr Who","Ncuti Gatwa"],"plate":"doctor-who-2024","prop":null},
  {"id":"glee-2-10","showId":"glee","part":1,"title":"A Very Glee Christmas","year":2010,"s":2,"e":10,"runtime":40,"hook":"Sue rigs Secret Santa while Artie discovers Brittany still believes in the real one.","vibes":["Workplace Chaos","Offbeat Comedy","Cozy & Heartfelt"],"format":"Musical","tags":["New Directions","McKinley"],"plate":"glee-2-10","prop":null},
  {"id":"glee-3-9","showId":"glee","part":1,"title":"Extraordinary Merry Christmas","year":2011,"s":3,"e":9,"runtime":41,"hook":"Can the glee club film a TV Christmas special and still sing at the local shelter?","vibes":["Drama","Cozy & Heartfelt"],"format":"Musical","tags":["New Directions","McKinley"],"plate":"glee-3-9","prop":null},
  {"id":"glee-4-10","showId":"glee","part":1,"title":"Glee, Actually","year":2012,"s":4,"e":10,"runtime":41,"hook":"In a Christmas dream, Artie can walk the halls of a McKinley he barely recognizes.","vibes":["Cozy & Heartfelt","Drama"],"format":"Musical","tags":["New Directions","McKinley"],"plate":"glee-4-10","prop":null},
  {"id":"glee-5-8","showId":"glee","part":1,"title":"Previously Unaired Christmas","year":2013,"s":5,"e":8,"runtime":40,"hook":"McKinley casts a living Nativity as Rachel, Kurt and Santana take jobs as mall elves.","vibes":["Workplace Chaos","Offbeat Comedy"],"format":"Musical","tags":["New Directions","McKinley"],"plate":"glee-5-8","prop":null},
  {"id":"christmas-classics-snowdog","showId":"christmas-classics","part":1,"title":"The Snowman and the Snowdog","year":2012,"s":null,"e":null,"runtime":24,"hook":"Billy has just enough Christmas snow left to make a puppy with two socks for ears.","vibes":["Animated","Cozy & Heartfelt","Kid-Friendly"],"format":"Cartoon","tags":["Raymond Briggs","snow dog","Billy","animation","animated","snow day"],"plate":"christmas-classics-snowdog","prop":null},
  {"id":"bobs-burgers-4-8","showId":"bobs-burgers","part":1,"title":"Christmas in the Car","year":2013,"s":4,"e":8,"runtime":20,"hook":"The Belchers go hunting for a Christmas tree and a giant candy cane starts hunting them.","vibes":["Animated","Family Friction","Offbeat Comedy"],"format":"Cartoon","tags":["Belchers","candy cane truck","family road trip","animation","animated"],"plate":"bobs-burgers-4-8","prop":null},
  {"id":"bobs-burgers-9-10","showId":"bobs-burgers","part":1,"title":"Better Off Sled","year":2018,"s":9,"e":10,"runtime":20,"hook":"The kids defend their sledding hill while Bob races to knit three scarves by Christmas.","vibes":["Animated","Cozy & Heartfelt"],"format":"Cartoon","tags":["Belchers","snowballs","sledding","snow day","Louise","animation","animated"],"plate":"bobs-burgers-9-10","prop":null},
  {"id":"christmas-classics-pluto-tree","showId":"christmas-classics","part":1,"title":"Pluto’s Christmas Tree","year":1952,"s":null,"e":null,"runtime":7,"hook":"Mickey brings home a Christmas tree with two stowaways only Pluto seems to notice.","vibes":["Animated","Offbeat Comedy","Kid-Friendly"],"format":"Cartoon","tags":["Christmas short","Chip and Dale","Chip n Dale","Mickey Mouse","Disney","animation","animated"],"plate":"christmas-classics-pluto-tree","prop":null},
  {"id":"christmas-classics-shaun-flight","showId":"christmas-classics","part":1,"title":"Shaun the Sheep: The Flight Before Christmas","year":2021,"s":null,"e":null,"runtime":30,"hook":"Shaun goes hunting for a bigger Christmas stocking and comes back one lamb short.","vibes":["Animated","Offbeat Comedy","Kid-Friendly"],"format":"Stop-motion","tags":["Aardman","Timmy","Mossy Bottom Farm","claymation","animation","animated"],"plate":"christmas-classics-shaun-flight","prop":null},
  {"id":"christmas-classics-guardians-holiday","showId":"christmas-classics","part":1,"title":"The Guardians of the Galaxy Holiday Special","year":2022,"s":null,"e":null,"runtime":44,"hook":"Drax and Mantis want to give Quill a Christmas surprise that might alarm Kevin Bacon.","vibes":["Sci-Fi","Offbeat Comedy","Cozy & Heartfelt"],"format":"Special","tags":["Marvel","MCU","GOTG","Knowhere","Drax","Mantis","Kevin Bacon","Peter Quill","space"],"plate":"christmas-classics-guardians-holiday","prop":null}
]
// END CLASSICS
/** @type {Map<string, Light[]>} */
const parts=new Map()
/** @type {Episode[]} */
const originals=rows.map(([id,part,runtime,hook,vibes])=>({id,part,runtime,hook,vibes}))
const lights=Object.freeze([...originals,...additions].map((row,bit)=>{
  const {id}=row
  const entry=Object.freeze({...row,vibes:Object.freeze(row.vibes),tags:Object.freeze(row.tags||[]),bit})
  const group=parts.get(id) || []
  group.push(entry)
  parts.set(id,group)
  return entry
}))
// Offer only the controlled tags in use, including those on second installments.
const vibeTags=Object.freeze([...new Set(lights.flatMap(row=>row.vibes))].sort())

/** @param {ShelfRecord} ep */
function decorate(ep){
  const entries=parts.get(ep.id)
  if(!entries||ep.show.custom)return ep
  const {runtime,hook,vibes,tags}=entries[0]
  const installments=ep.parts.map((p,i)=>{
    const {runtime,hook,vibes}=entries[i]
    return Object.freeze({...p,runtime,hook,vibes})
  })
  return Object.freeze({...ep,runtime,hook,vibes,tags,parts:Object.freeze(installments)})
}
// v1 covers the original 49 lights. v2 carries the number of positions
// represented, so an older snapshot cannot clear later additions.
/** @param {Set<number>} bits */
function encode(bits,count=lights.length){
  if(!Number.isInteger(count)||count<originals.length||count>lights.length)throw Error('Invalid light count')
  const bytes=new Uint8Array(Math.ceil(count/8))
  for(let bit=0;bit<count;bit++)if(bits.has(bit))bytes[bit>>3]|=1<<(bit%8)
  const token=btoa(String.fromCharCode(...bytes)).replace(/=+$/,'').replaceAll('+','-').replaceAll('/','_')
  return count===originals.length?token:'v2.'+count+'.'+token
}
/** @param {unknown} token */
function unpack(token){
  if(typeof token!=='string')return null
  const match=token.match(/^v2\.([1-9]\d*)\.([\w-]+)$/)
  const count=match?Number(match[1]):originals.length
  const body=match?match[2]:token
  if(count<originals.length||count>lights.length||!/^[-\w]+$/.test(body)||
     body.length!==Math.ceil(Math.ceil(count/8)*4/3))return null
  const bytes=atob(body.replaceAll('-','+').replaceAll('_','/'))
  /** @type {Set<number>} */
  const bits=new Set()
  for(let bit=0;bit<count;bit++)if(bytes.charCodeAt(bit>>3)&(1<<(bit%8)))bits.add(bit)
  // Reject nonzero reserved bits and noncanonical trailing padding bits.
  return encode(bits,count)===token?{bits,count}:null
}
/** @param {unknown} token */
function decode(token){return unpack(token)?.bits??null}
window.season=Object.freeze({lights,vibeTags,additions:Object.freeze(lights.slice(originals.length)),decorate,encode,decode,unpack})
})()
