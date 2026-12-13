// Public lights. Bit positions are permanent, independent of shelf order,
// enabled shows, favorites and custom collections. See docs/playback/episodes.json.
(() => {
'use strict'
const rows=[
  ["modern-family-1-10", 1, 21, "One scorch mark on the couch puts the entire Dunphy Christmas on trial.", "Classic", "Chaotic"],
  ["modern-family-3-10", 1, 21, "The whole family has until dinner to pull off Christmas, starting poolside.", "Chaotic", "Warm"],
  ["modern-family-5-10", 1, 21, "Jay takes Manny into the woods to cut a tree the hard way.", "Nostalgic", "Warm"],
  ["modern-family-7-9", 1, 21, "Gloria rents a mountain cabin for a white Christmas and gets a heat wave.", "Chaotic", "Absurd"],
  ["modern-family-10-10", 1, 21, "Phil borrows the family Christmas tree for a house showing one time too many.", "Absurd"],
  ["modern-family-11-9", 1, 20, "Cam wants everyone happy at Christmas dinner, and Mitchell wants to know why.", "Warm", "Nostalgic"],
  ["raymond-1-12", 1, 23, "A suspicious Mickey Mantle autograph makes Ray question what dads tell their kids.", "Warm", "Nostalgic"],
  ["raymond-2-12", 1, 21, "Ray and Debra want a little Christmas privacy in a family without boundaries.", "Chaotic"],
  ["raymond-3-12", 1, 21, "Everybody loves Ray’s engraved toaster, but his parents have gone suspiciously quiet.", "Classic", "Absurd"],
  ["raymond-4-11", 1, 22, "Ray plans a family portrait and discovers nobody agrees on who belongs in it.", "Chaotic", "Kid-Friendly"],
  ["raymond-5-11", 1, 22, "Ray’s big gift for Debra has a little golf trip tucked inside.", "Absurd"],
  ["raymond-6-12", 1, 22, "Debra and Marie write a Christmas newsletter the rest of the family might veto.", "Chaotic", "Classic"],
  ["raymond-7-11", 1, 22, "Ray promises Debra a thoughtful Christmas gift before he’s had a single thought.", "Absurd"],
  ["raymond-8-10", 1, 22, "Ray tries to make up for Dad’s ruined vinyl with a bag of CDs.", "Nostalgic", "Warm"],
  ["the-nanny-1-8", 1, 21, "Fran spends her first Sheffield Christmas bonus before she gets it.", "Warm", "Nostalgic"],
  ["the-nanny-3-12", 1, 22, "Maxwell pictures Maggie at a Swiss convent, but Fran votes for a kibbutz.", "Nostalgic"],
  ["the-nanny-3-14", 1, 23, "Cartoon Fran, Brighton and a talking dog race to save Christmas at the North Pole.", "Kid-Friendly", "Absurd"],
  ["coach-3-12", 1, 23, "Hayden’s ex-wife has a gift idea that might cure his Christmas grumpiness.", "Warm"],
  ["coach-5-12", 1, 22, "A Christmas gift mix-up makes Dauber look like he’s popping the question.", "Chaotic", "Absurd"],
  ["coach-6-12", 1, 23, "Luther’s family tree turns up enough Van Dams to fill a Christmas party.", "Chaotic", "Nostalgic"],
  ["coach-9-8", 1, 22, "A playoff berth could keep Hayden away for his son’s first Christmas.", "Warm", "Kid-Friendly"],
  ["seinfeld-3-12", 1, 20, "George finds Elaine a bargain cashmere sweater with one tiny catch.", "Classic", "Absurd"],
  ["seinfeld-4-12", 1, 20, "Elaine takes a closer look at her Christmas photo after mailing all the cards.", "Chaotic", "Nostalgic"],
  ["seinfeld-6-10", 1, 20, "Jerry faces a high school rematch while Kramer takes a stand as Santa.", "Classic", "Chaotic"],
  ["seinfeld-7-10", 1, 20, "Jerry discovers the high cost of politely accepting a stick of gum.", "Absurd"],
  ["seinfeld-8-10", 1, 20, "Can George outdo a shipwreck survivor in a sob story contest for an apartment?", "Absurd"],
  ["seinfeld-9-10", 1, 21, "Frank dusts off the Festivus pole and invites everyone to air their grievances.", "Classic", "Absurd"],
  ["the-office-2-10", 1, 21, "Michael declares a Yankee Swap, and suddenly Jim’s teapot for Pam is up for grabs.", "Classic", "Chaotic"],
  ["the-office-3-10", 1, 21, "A disastrous Christmas card sends Michael and the guys looking for holiday cheer at Benihana.", "Chaotic"],
  ["the-office-3-10", 2, 21, "Pam and Karen challenge Angela’s Christmas party with karaoke and margaritas.", "Chaotic", "Classic"],
  ["the-office-5-11", 1, 21, "Phyllis throws a Moroccan Christmas party with more fire than she bargained for.", "Chaotic"],
  ["the-office-6-13", 1, 22, "Phyllis gets the Santa suit and Michael treats it like a hostile takeover.", "Chaotic", "Absurd"],
  ["the-office-7-11", 1, 22, "Michael reschedules Christmas for Holly while Jim picks a snowball fight with Dwight.", "Warm", "Chaotic"],
  ["the-office-7-11", 2, 22, "Dwight turns the parking lot into a snowball battlefield while Michael waits for a Christmas miracle.", "Chaotic", "Absurd"],
  ["the-office-8-10", 1, 22, "Andy grants Christmas wishes while Erin tries to stomach his new romance.", "Chaotic"],
  ["the-office-9-9", 1, 22, "Nobody planned the party, so Dwight gives Scranton a Pennsylvania Dutch Christmas.", "Absurd", "Warm"],
  ["the-west-wing-1-10", 1, 41, "A donated coat ties Toby to a veteran he never met.", "Classic", "Warm"],
  ["the-west-wing-2-10", 1, 41, "White House Christmas music stirs memories Josh would rather leave buried.", "Classic"],
  ["the-west-wing-3-9", 1, 42, "A congressional hearing sends Leo back to the campaign that started on a napkin.", "Nostalgic", "Classic"],
  ["the-west-wing-4-11", 1, 43, "As snow blankets Washington, Toby’s estranged father turns up at his office.", "Nostalgic"],
  ["the-west-wing-5-9", 1, 41, "Bartlet’s three daughters come home for Christmas, and politics follows them through the door.", "Chaotic"],
  ["the-west-wing-6-9", 1, 40, "Bartlet tackles a summit in China while Josh and Leo contend with an asteroid scare.", "Chaotic"],
  ["psych-2-10", 1, 43, "Christmas dinner at the Gusters’ gets awkward when Dad becomes the prime suspect.", "Chaotic"],
  ["psych-3-9", 1, 43, "A little girl asks Shawn and Gus to spring a mall Santa from jail.", "Absurd", "Chaotic"],
  ["psych-5-14", 1, 43, "Shawn dreams of life in Santa Barbara if he’d never come back.", "Absurd", "Nostalgic"],
  ["monk-4-9", 1, 40, "One regifted bottle turns the police Christmas party into Monk’s next case.", "Classic"],
  ["monk-5-9", 1, 39, "After forty years apart, Monk rides shotgun in his dad’s truck for Christmas.", "Warm", "Nostalgic"],
  ["monk-6-10", 1, 40, "A rooftop Santa causes a traffic jam, and Monk takes it personally.", "Absurd", "Chaotic"],
  ["monk-7-9", 1, 40, "Monk takes a Christmas case while Stottlemeyer puts his faith in a monastery fountain.", "Warm"]
]
// Append new installments here. Never reorder released entries.
// BEGIN CLASSICS
const additions=[
  {"id":"christmas-classics-charlie-brown","showId":"christmas-classics","part":1,"title":"A Charlie Brown Christmas","year":1965,"s":null,"e":null,"runtime":25,"hook":"Charlie Brown needs a Christmas tree and a cast that can stop dancing long enough to rehearse.","vibes":["Classic","Kid-Friendly"],"format":"Cartoon","tags":["Peanuts","Snoopy","Linus","animation","animated"],"plate":"christmas-classics-charlie-brown","prop":null},
  {"id":"christmas-classics-rudolph","showId":"christmas-classics","part":1,"title":"Rudolph the Red-Nosed Reindeer","year":1964,"s":null,"e":null,"runtime":53,"hook":"A reindeer with a glowing nose and an elf who wants to fix teeth find kindred spirits.","vibes":["Classic","Kid-Friendly"],"format":"Stop-motion","tags":["Rankin Bass","Hermey","Burl Ives","animation","animated"],"plate":"christmas-classics-rudolph","prop":null},
  {"id":"christmas-classics-grinch","showId":"christmas-classics","part":1,"title":"How the Grinch Stole Christmas!","year":1966,"s":null,"e":null,"runtime":25,"hook":"A grouch in a Santa suit sets out to steal Christmas, right down to Whoville’s last decoration.","vibes":["Classic","Kid-Friendly"],"format":"Cartoon","tags":["Dr Seuss","Boris Karloff","Whoville","animation","animated"],"plate":"christmas-classics-grinch","prop":null},
  {"id":"christmas-classics-frosty","showId":"christmas-classics","part":1,"title":"Frosty the Snowman","year":1969,"s":null,"e":null,"runtime":25,"hook":"An old silk hat brings Frosty to life, and a furious magician wants it back.","vibes":["Classic","Kid-Friendly"],"format":"Cartoon","tags":["Rankin Bass","snowman","animation","animated"],"plate":"christmas-classics-frosty","prop":null},
  {"id":"christmas-classics-santa-claus","showId":"christmas-classics","part":1,"title":"Santa Claus Is Comin' to Town","year":1970,"s":null,"e":null,"runtime":51,"hook":"Young Kris Kringle has toys to deliver and a mayor determined to stop him.","vibes":["Classic","Kid-Friendly"],"format":"Stop-motion","tags":["Rankin Bass","Kris Kringle","Santa Claus is coming to town","animation","animated"],"plate":"christmas-classics-santa-claus","prop":null},
  {"id":"christmas-classics-year-without-santa","showId":"christmas-classics","part":1,"title":"The Year Without a Santa Claus","year":1974,"s":null,"e":null,"runtime":50,"hook":"Santa calls in sick, leaving his wife to referee Heat Miser and Snow Miser.","vibes":["Nostalgic","Kid-Friendly"],"format":"Stop-motion","tags":["Rankin Bass","Heat Miser","Snow Miser","animation","animated"],"plate":"christmas-classics-year-without-santa","prop":null},
  {"id":"christmas-classics-claymation","showId":"christmas-classics","part":1,"title":"A Claymation Christmas Celebration","year":1987,"s":null,"e":null,"runtime":24,"hook":"Two dinosaurs host a Christmas concert with singing camels, skating penguins and the California Raisins.","vibes":["Nostalgic","Kid-Friendly"],"format":"Claymation","tags":["Will Vinton","California Raisins","stop motion","animation","animated"],"plate":"christmas-classics-claymation","prop":null},
  {"id":"christmas-classics-garfield","showId":"christmas-classics","part":1,"title":"A Garfield Christmas Special","year":1987,"s":null,"e":null,"runtime":23,"hook":"Garfield heads to the Arbuckle farm and finds a kindred spirit in Jon’s grandma.","vibes":["Warm","Kid-Friendly"],"format":"Cartoon","tags":["Jim Davis","Odie","animation","animated"],"plate":"christmas-classics-garfield","prop":null},
  {"id":"christmas-classics-mickey","showId":"christmas-classics","part":1,"title":"Mickey's Christmas Carol","year":1983,"s":null,"e":null,"runtime":26,"hook":"Scrooge McDuck steps into Dickens’s countinghouse, with Mickey Mouse working for pennies as Bob Cratchit.","vibes":["Classic","Kid-Friendly"],"format":"Cartoon","tags":["Disney","Scrooge McDuck","Mickey Mouse","animation","animated"],"plate":"christmas-classics-mickey","prop":null},
  {"id":"christmas-classics-emmet-otter","showId":"christmas-classics","part":1,"title":"Emmet Otter's Jug-Band Christmas","year":1977,"s":null,"e":null,"runtime":49,"hook":"Emmet and Ma secretly enter the same talent contest to buy each other Christmas presents.","vibes":["Warm","Kid-Friendly"],"format":"Puppets","tags":["Jim Henson","Muppets"],"plate":"christmas-classics-emmet-otter","prop":null},
  {"id":"christmas-classics-snowman","showId":"christmas-classics","part":1,"title":"The Snowman","year":1982,"s":null,"e":null,"runtime":26,"hook":"At midnight on Christmas Eve, a boy discovers his snowman has plans for the evening.","vibes":["Nostalgic","Kid-Friendly"],"format":"Cartoon","tags":["Raymond Briggs","Walking in the Air","animation","animated"],"plate":"christmas-classics-snowman","prop":null},
  {"id":"christmas-classics-drummer-boy","showId":"christmas-classics","part":1,"title":"The Little Drummer Boy","year":1968,"s":null,"e":null,"runtime":25,"hook":"An orphan with a drum crosses the desert toward a stable in Bethlehem.","vibes":["Classic","Warm"],"format":"Stop-motion","tags":["Rankin Bass","Nativity","animation","animated"],"plate":"christmas-classics-drummer-boy","prop":null},
  {"id":"christmas-classics-twas-the-night","showId":"christmas-classics","part":1,"title":"'Twas the Night Before Christmas","year":1974,"s":null,"e":null,"runtime":24,"hook":"A mouse writes one rude letter, and suddenly Santa skips an entire town.","vibes":["Nostalgic","Kid-Friendly"],"format":"Cartoon","tags":["Rankin Bass","clock","animation","animated"],"plate":"christmas-classics-twas-the-night","prop":null},
  {"id":"christmas-classics-magoo","showId":"christmas-classics","part":1,"title":"Mr. Magoo’s Christmas Carol","year":1962,"s":null,"e":null,"runtime":52,"hook":"Magoo takes the stage as Scrooge in a musical with three very unexpected visitors.","vibes":["Classic","Nostalgic"],"format":"Cartoon","tags":["Scrooge","Dickens","animation","animated"],"plate":"christmas-classics-magoo","prop":null},
  {"id":"christmas-classics-charlie-brown-again","showId":"christmas-classics","part":1,"title":"It’s Christmastime Again, Charlie Brown","year":1992,"s":null,"e":null,"runtime":22,"hook":"Charlie Brown scrambles for gift money while Sally worries about her big moment in the Christmas play.","vibes":["Nostalgic","Kid-Friendly"],"format":"Cartoon","tags":["Peanuts","Snoopy","animation","animated"],"plate":"christmas-classics-charlie-brown-again","prop":null},
  {"id":"christmas-classics-muppets-letters","showId":"christmas-classics","part":1,"title":"A Muppets Christmas: Letters to Santa","year":2008,"s":null,"e":null,"runtime":45,"hook":"Gonzo forgets to mail three letters, so the Muppets set off to make the delivery themselves.","vibes":["Chaotic","Kid-Friendly"],"format":"Puppets","tags":["Jim Henson","Kermit","Gonzo"],"plate":"christmas-classics-muppets-letters","prop":null},
  {"id":"christmas-classics-prep-landing","showId":"christmas-classics","part":1,"title":"Prep & Landing","year":2009,"s":null,"e":null,"runtime":23,"hook":"After 227 years on the job, Wayne gets a rookie partner instead of a promotion.","vibes":["Chaotic","Kid-Friendly"],"format":"CG animation","tags":["Disney","cartoon","animation","animated"],"plate":"christmas-classics-prep-landing","prop":null},
  {"id":"christmas-classics-naughty-nice","showId":"christmas-classics","part":1,"title":"Prep & Landing: Naughty vs. Nice","year":2011,"s":null,"e":null,"runtime":23,"hook":"A kid hacks North Pole technology, forcing Wayne to call in his brother from the Coal Bucket Brigade.","vibes":["Chaotic","Kid-Friendly"],"format":"CG animation","tags":["Disney","cartoon","animation","animated"],"plate":"christmas-classics-naughty-nice","prop":null},
  {"id":"doctor-who-2005","showId":"doctor-who","part":1,"title":"The Christmas Invasion","year":2005,"s":null,"e":null,"runtime":58,"hook":"Rose comes home for Christmas just as the Sycorax put Earth on their wish list.","vibes":["Classic","Chaotic"],"format":"Christmas special","tags":["TARDIS","Dr Who","David Tennant"],"plate":"doctor-who-2005","prop":null},
  {"id":"doctor-who-2006","showId":"doctor-who","part":1,"title":"The Runaway Bride","year":2006,"s":null,"e":null,"runtime":59,"hook":"A furious bride materializes in the TARDIS, and she’s already late for her own wedding.","vibes":["Chaotic","Absurd"],"format":"Christmas special","tags":["TARDIS","Dr Who","David Tennant"],"plate":"doctor-who-2006","prop":null},
  {"id":"doctor-who-2007","showId":"doctor-who","part":1,"title":"Voyage of the Damned","year":2007,"s":null,"e":null,"runtime":70,"hook":"The Titanic crashes into the TARDIS on Christmas Eve, and the angels aboard are armed.","vibes":["Chaotic","Nostalgic"],"format":"Christmas special","tags":["TARDIS","Dr Who","David Tennant"],"plate":"doctor-who-2007","prop":null},
  {"id":"doctor-who-2008","showId":"doctor-who","part":1,"title":"The Next Doctor","year":2008,"s":null,"e":null,"runtime":60,"hook":"Cybermen prowl Victorian London on Christmas Eve, and a stranger claims to be the Doctor.","vibes":["Classic","Chaotic"],"format":"Christmas special","tags":["TARDIS","Dr Who","David Tennant"],"plate":"doctor-who-2008","prop":null},
  {"id":"doctor-who-2009","showId":"doctor-who","part":1,"title":"The End of Time, Part One","year":2009,"s":null,"e":null,"runtime":59,"hook":"The Master returns on Christmas Eve, and the Doctor finds an unlikely ally in Wilf.","vibes":["Chaotic","Nostalgic"],"format":"Christmas special","tags":["TARDIS","Dr Who","David Tennant"],"plate":"doctor-who-2009","prop":null,"displayNote":"The story concludes in The End of Time, Part Two, the New Year’s special."},
  {"id":"doctor-who-2010","showId":"doctor-who","part":1,"title":"A Christmas Carol","year":2010,"s":null,"e":null,"runtime":60,"hook":"A crashing spaceship gives the Doctor one Christmas Eve to change a miser’s heart.","vibes":["Classic","Warm"],"format":"Christmas special","tags":["TARDIS","Dr Who","Matt Smith"],"plate":"doctor-who-2010","prop":null},
  {"id":"doctor-who-2011","showId":"doctor-who","part":1,"title":"The Doctor, the Widow and the Wardrobe","year":2011,"s":null,"e":null,"runtime":58,"hook":"A wartime Christmas in Dorset takes a fantastical turn when the caretaker brings a mysterious present.","vibes":["Warm","Nostalgic"],"format":"Christmas special","tags":["TARDIS","Dr Who","Matt Smith"],"plate":"doctor-who-2011","prop":null},
  {"id":"doctor-who-2012","showId":"doctor-who","part":1,"title":"The Snowmen","year":2012,"s":null,"e":null,"runtime":60,"hook":"A Victorian governess needs the Doctor’s help when the Christmas Eve snow starts fighting back.","vibes":["Classic","Chaotic"],"format":"Christmas special","tags":["TARDIS","Dr Who","Matt Smith"],"plate":"doctor-who-2012","prop":null},
  {"id":"doctor-who-2013","showId":"doctor-who","part":1,"title":"The Time of the Doctor","year":2013,"s":null,"e":null,"runtime":60,"hook":"Clara’s family Christmas dinner gets interrupted by a signal drawing the Doctor’s enemies to one planet.","vibes":["Nostalgic","Chaotic"],"format":"Christmas special","tags":["TARDIS","Dr Who","Matt Smith"],"plate":"doctor-who-2013","prop":null},
  {"id":"doctor-who-2014","showId":"doctor-who","part":1,"title":"Last Christmas","year":2014,"s":null,"e":null,"runtime":60,"hook":"The Doctor and Clara need backup at an Arctic base, and Santa Claus answers the call.","vibes":["Absurd","Nostalgic"],"format":"Christmas special","tags":["TARDIS","Dr Who","Peter Capaldi"],"plate":"doctor-who-2014","prop":null},
  {"id":"doctor-who-2015","showId":"doctor-who","part":1,"title":"The Husbands of River Song","year":2015,"s":null,"e":null,"runtime":56,"hook":"The Doctor dodges Christmas carols only to get swept into River Song’s latest intergalactic caper.","vibes":["Warm","Chaotic"],"format":"Christmas special","tags":["TARDIS","Dr Who","Peter Capaldi"],"plate":"doctor-who-2015","prop":null},
  {"id":"doctor-who-2016","showId":"doctor-who","part":1,"title":"The Return of Doctor Mysterio","year":2016,"s":null,"e":null,"runtime":59,"hook":"A masked superhero joins the Doctor to keep brain-swapping aliens out of New York this Christmas.","vibes":["Absurd","Chaotic"],"format":"Christmas special","tags":["TARDIS","Dr Who","Peter Capaldi"],"plate":"doctor-who-2016","prop":null},
  {"id":"doctor-who-2017","showId":"doctor-who","part":1,"title":"Twice Upon a Time","year":2017,"s":null,"e":null,"runtime":59,"hook":"Two Doctors meet in the snow, each determined to stay exactly who he is.","vibes":["Warm","Nostalgic"],"format":"Christmas special","tags":["TARDIS","Dr Who","Peter Capaldi"],"plate":"doctor-who-2017","prop":null},
  {"id":"doctor-who-2023","showId":"doctor-who","part":1,"title":"The Church on Ruby Road","year":2023,"s":null,"e":null,"runtime":56,"hook":"Ruby Sunday’s mysterious Christmas Eve beginnings lead her to the Doctor and a crew of baby-stealing goblins.","vibes":["Chaotic","Absurd"],"format":"Christmas special","tags":["TARDIS","Dr Who","Ncuti Gatwa"],"plate":"doctor-who-2023","prop":null},
  {"id":"doctor-who-2024","showId":"doctor-who","part":1,"title":"Joy to the World","year":2024,"s":null,"e":null,"runtime":56,"hook":"Joy opens a door to the Time Hotel and finds dinosaurs on her Christmas itinerary.","vibes":["Warm","Absurd"],"format":"Christmas special","tags":["TARDIS","Dr Who","Ncuti Gatwa"],"plate":"doctor-who-2024","prop":null},
  {"id":"glee-2-10","showId":"glee","part":1,"title":"A Very Glee Christmas","year":2010,"s":2,"e":10,"runtime":40,"hook":"Sue rigs Secret Santa while Artie discovers Brittany still believes in the real thing.","vibes":["Warm","Chaotic"],"format":"Musical","tags":["New Directions","McKinley"],"plate":"glee-2-10","prop":null},
  {"id":"glee-3-9","showId":"glee","part":1,"title":"Extraordinary Merry Christmas","year":2011,"s":3,"e":9,"runtime":41,"hook":"Two Christmas gigs put New Directions in demand at exactly the wrong time.","vibes":["Warm","Nostalgic"],"format":"Musical","tags":["New Directions","McKinley"],"plate":"glee-3-9","prop":null},
  {"id":"glee-4-10","showId":"glee","part":1,"title":"Glee, Actually","year":2012,"s":4,"e":10,"runtime":41,"hook":"The kids get their own Love Actually as separate holiday stories start to overlap.","vibes":["Warm","Nostalgic"],"format":"Musical","tags":["New Directions","McKinley"],"plate":"glee-4-10","prop":null},
  {"id":"glee-5-8","showId":"glee","part":1,"title":"Previously Unaired Christmas","year":2013,"s":5,"e":8,"runtime":40,"hook":"McKinley casts a living Nativity while Rachel, Kurt and Santana take jobs as mall elves.","vibes":["Chaotic","Absurd"],"format":"Musical","tags":["New Directions","McKinley"],"plate":"glee-5-8","prop":null},
  {"id":"christmas-classics-snowdog","showId":"christmas-classics","part":1,"title":"The Snowman and the Snowdog","year":2012,"s":null,"e":null,"runtime":24,"hook":"Billy saves the last of the snow for a puppy with two mismatched socks for ears.","vibes":["Warm","Kid-Friendly"],"format":"Cartoon","tags":["Raymond Briggs","snow dog","Billy","animation","animated","snow day"],"plate":"christmas-classics-snowdog","prop":null},
  {"id":"bobs-burgers-4-8","showId":"bobs-burgers","part":1,"title":"Christmas in the Car","year":2013,"s":4,"e":8,"runtime":20,"hook":"The Belchers go looking for a Christmas tree and end up outrunning a giant candy cane.","vibes":["Chaotic","Absurd"],"format":"Cartoon","tags":["Belchers","candy cane truck","family road trip","animation","animated"],"plate":"bobs-burgers-4-8","prop":null},
  {"id":"bobs-burgers-9-10","showId":"bobs-burgers","part":1,"title":"Better Off Sled","year":2018,"s":9,"e":10,"runtime":20,"hook":"The kids defend their sledding hill while Bob races to knit three scarves by Christmas.","vibes":["Chaotic","Nostalgic"],"format":"Cartoon","tags":["Belchers","snowballs","sledding","snow day","Louise","animation","animated"],"plate":"bobs-burgers-9-10","prop":null},
  {"id":"christmas-classics-pluto-tree","showId":"christmas-classics","part":1,"title":"Pluto’s Christmas Tree","year":1952,"s":null,"e":null,"runtime":7,"hook":"Mickey brought home a beautiful tree, and Pluto is the only one who noticed the tenants.","vibes":["Classic","Kid-Friendly"],"format":"Cartoon","tags":["Christmas short","Chip and Dale","Chip n Dale","Mickey Mouse","Disney","animation","animated"],"plate":"christmas-classics-pluto-tree","prop":null},
  {"id":"christmas-classics-shaun-flight","showId":"christmas-classics","part":1,"title":"Shaun the Sheep: The Flight Before Christmas","year":2021,"s":null,"e":null,"runtime":30,"hook":"Shaun goes looking for a bigger stocking and comes back one lamb short.","vibes":["Absurd","Kid-Friendly"],"format":"Stop-motion","tags":["Aardman","Timmy","Mossy Bottom Farm","claymation","animation","animated"],"plate":"christmas-classics-shaun-flight","prop":null},
  {"id":"christmas-classics-guardians-holiday","showId":"christmas-classics","part":1,"title":"The Guardians of the Galaxy Holiday Special","year":2022,"s":null,"e":null,"runtime":44,"hook":"Drax and Mantis find the perfect gift for Peter Quill, but nobody asked Kevin Bacon.","vibes":["Absurd","Warm"],"format":"Special","tags":["Marvel","MCU","GOTG","Knowhere","Drax","Mantis","Kevin Bacon","Peter Quill","space"],"plate":"christmas-classics-guardians-holiday","prop":null}
]
// END CLASSICS
const parts=new Map()
const originals=rows.map(([id,part,runtime,hook,...vibes])=>({id,part,runtime,hook,vibes}))
const lights=Object.freeze([...originals,...additions].map((row,bit)=>{
  const {id}=row
  const entry=Object.freeze({...row,vibes:Object.freeze(row.vibes),tags:Object.freeze(row.tags||[]),bit})
  if(!parts.has(id))parts.set(id,[])
  parts.get(id).push(entry)
  return entry
}))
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
function encode(bits,count=lights.length){
  if(!Number.isInteger(count)||count<originals.length||count>lights.length)throw Error('Invalid light count')
  const bytes=new Uint8Array(Math.ceil(count/8))
  for(let bit=0;bit<count;bit++)if(bits.has(bit))bytes[bit>>3]|=1<<(bit%8)
  const token=btoa(String.fromCharCode(...bytes)).replace(/=+$/,'').replaceAll('+','-').replaceAll('/','_')
  return count===originals.length?token:'v2.'+count+'.'+token
}
function unpack(token){
  if(typeof token!=='string')return null
  const match=token.match(/^v2\.([1-9]\d*)\.([\w-]+)$/)
  const count=match?Number(match[1]):originals.length
  const body=match?match[2]:token
  if(count<originals.length||count>lights.length||!/^[-\w]+$/.test(body)||
     body.length!==Math.ceil(Math.ceil(count/8)*4/3))return null
  const bytes=atob(body.replaceAll('-','+').replaceAll('_','/'))
  const bits=new Set()
  for(let bit=0;bit<count;bit++)if(bytes.charCodeAt(bit>>3)&(1<<(bit%8)))bits.add(bit)
  // Reject nonzero reserved bits and noncanonical trailing padding bits.
  return encode(bits,count)===token?{bits,count}:null
}
function decode(token){return unpack(token)?.bits??null}
window.season=Object.freeze({lights,additions:Object.freeze(lights.slice(originals.length)),decorate,encode,decode,unpack})
})()
