/* Christmas Throwbacks — local catalog and state.
   The built-in catalog, copy, bingo order and URL tables are verbatim from
   Christmas-Throwbacks 0afe7f91, index.html lines 339–407 and 427–565. */
(() => {
'use strict';
/* [season, episode, title, year, host line, pairing, note, episode count] */
var SHOWS=[
 {id:"modern-family",svc:"Hulu, Peacock",title:"Modern Family",motif:"wreath",obj:"couch",hue:"#0d7a56",eps:[
  [1,10,"Undeck the Halls",2009,"A burn on the couch, no confession, and a dad who cancels Christmas. Bold strategy.","cocoa and a full confession"],
  [3,10,"Express Christmas",2011,"The whole holiday, assembled in one afternoon. A documentary for anyone who shops on the 24th.","whatever is already open"],
  [5,10,"The Old Man & the Tree",2013,"Somebody decides the tree must be earned the hard way. The tree has no comment.","pine needles, in everything"],
  [7,9,"White Christmas",2015,"One cabin, the whole family, zero exits. Peace on earth is a stretch goal.","a second cabin"],
  [10,10,"Stuck in a Moment",2018,"Also the name of the silence after someone asks who is hosting next year.","a slow walk toward the door"],
  [11,9,"The Last Christmas",2019,"The final one. Sit next to whoever cries first, then blame the sniffles on them.","tissues, casually placed"]],
  bonus:[["S8 E9","Snow Ball",2016,"A winter episode that some lists count as a Christmas one."]]},
 {id:"raymond",svc:"Peacock",title:"Everybody Loves Raymond",motif:"gift",obj:"toaster",hue:"#2456c9",eps:[
  [1,12,"The Ball",1996,"A boy, a prized autographed baseball, and a father with suspiciously good penmanship.","peanuts and forgiveness"],
  [2,12,"All I Want for Christmas",1997,"Ray has exactly one item on his list. The universe has other plans.","a wish list, laminated"],
  [3,12,"The Toaster",1998,"He engraved a toaster with love. They exchanged it for a coffee maker with speed.","toast, pointedly"],
  [4,11,"The Christmas Picture",1999,"A family portrait is planned. Everyone has opinions about who counts as family.","matching sweaters, under protest"],
  [5,11,"Christmas Present",2000,"A generous gift with a golf trip hiding behind it. Gift wrap is not a disguise.","a gift receipt"],
  [6,12,"Season's Greetings",2001,"The annual family newsletter goes out. So do several long-held grudges.","a red pen"],
  [7,11,"The Thought That Counts",2002,"Ray nails the perfect gift. The credit, it turns out, belongs to someone else.","humble pie, served warm"],
  [8,10,"Jazz Records",2003,"He finally replaces the records he wrecked as a kid. On the wrong format.","something on vinyl"]],bonus:[]},
 {id:"the-nanny",title:"The Nanny",motif:"star",obj:"bow",hue:"#b82d73",eps:[
  [1,8,"Christmas Episode",1993,"The title promises nothing fancy. The outfits deliver everything.","leopard print, any course"],
  [3,12,"The Kibbutz",1995,"A debate about a winter getaway turns into a trip down memory lane, in heels.","a packed bag by the door"],
  [3,14,"Oy to the World",1995,"The whole cast goes animated for one night. That voice needed no animation.","cereal, like a Saturday morning","Animated"]],
  bonus:[["S6 E10","The Hanukkah Story",1998,""]]},
 {id:"coach",title:"Coach",motif:"tree",obj:"whistle",hue:"#23663a",eps:[
  [3,12,"Christmas Brains",1990,"The title is not a recipe. Probably.","ham. Definitely ham"],
  [5,12,"My True Love Gave to Me…",1992,"Two Christmas gifts get switched. One of them is a ring. Clear your evening.","five golden anything"],
  [6,12,"Christmas of the Van Damned",1993,"Luther finds out he has relatives close by. A lot of relatives. The title did try to warn you.","one deep breath"],
  [9,8,"You Win Some, You Lose Some",1996,"A football coach at Christmas, which is a playoff with tinsel.","the gift you actually wanted"]],bonus:[]},
 {id:"seinfeld",svc:"Netflix",title:"Seinfeld",motif:"pole",obj:"pole",hue:"#7140bd",eps:[
  [3,12,"The Red Dot",1991,"A cashmere sweater at a suspicious discount. Nobody will notice the dot. Everybody notices the dot.","club soda, for the dot"],
  [4,12,"The Pick",1992,"Proof the Christmas card photo. Then proof it again.","a strict review process","Sometimes listed as episode 13"],
  [6,10,"The Race",1994,"Kramer takes a job as a department store Santa. Nobody asked the children.","milk, cookies, and a head start"],
  [7,10,"The Gum",1995,"One pack of gum becomes a binding social contract. 'Tis the season.","one piece, to be polite"],
  [8,10,"The Andrea Doria",1996,"An apartment goes to whoever has the saddest life story. George likes his odds.","a competitive sob story"],
  [9,10,"The Strike",1997,"Festivus. An aluminum pole, the airing of grievances, and feats of strength. No tinsel. Too distracting.","your grievances, alphabetized","The Festivus one"]],bonus:[]},
 {id:"the-office",svc:"Peacock",title:"The Office",motif:"ornament",obj:"teapot",hue:"#c8283c",eps:[
  [2,10,"Christmas Party",2005,"A simple gift exchange becomes a hostile takeover. One teapot holds it all together.","a $20 limit, strictly enforced"],
  [3,10,"A Benihana Christmas",2006,"Two rival office parties, one building. Choose your karaoke wisely.","hibachi and divided loyalties","Parts 1 and 2",2],
  [5,11,"Moroccan Christmas",2008,"A themed office party, an actual fire, and an intervention nobody RSVP'd for.","mint tea and a fire extinguisher"],
  [6,13,"Secret Santa",2009,"Two Santas, one office. This will not be resolved peacefully.","a second chair, for the second Santa"],
  [7,11,"Classy Christmas",2010,"Half classy party, half snowball war. Dwight does not recognize ceasefires.","mittens, worn tactically","Parts 1 and 2",2],
  [8,10,"Christmas Wishes",2011,"Everyone gets one wish granted. Management regrets the policy immediately.","a wish jar, closely supervised"],
  [9,9,"Dwight Christmas",2012,"Dwight hosts a traditional Christmas and rules on who is impish and who is admirable. Mostly impish.","something pickled"]],bonus:[]},
 {id:"the-west-wing",title:"The West Wing",motif:"bell",obj:"napkin",hue:"#2b3d8f",eps:[
  [1,10,"In Excelsis Deo",1999,"The one that makes grown adults go quiet. Keep the tissues within reach.","something warm and a long hug"],
  [2,10,"Noël",2000,"A cello, a hard conversation, and one of the best hours of television. Bring your full attention.","warm cider, every phone face down"],
  [3,9,"Bartlet for America",2001,"A cocktail napkin does more work in this hour than most campaign budgets.","a good napkin. You'll see","Sometimes listed as episode 10"],
  [4,11,"Holy Night",2002,"Snow falls on Washington and old family business shows up unannounced. As it does.","carols from the next room"],
  [5,9,"Abu el Banat",2003,"The president's whole family comes home for Christmas. Governing was easier.","a seat far from the head of the table"],
  [6,9,"Impact Winter",2004,"Sounds like the weather report. It is not the weather report.","a blanket and a briefing"]],
  bonus:[["S7 E9","The Wedding",2005,""]]},
 {id:"psych",svc:"Peacock",title:"Psych",motif:"cane",obj:"pineapple",hue:"#0d7f8c",eps:[
  [2,10,"Gus' Dad May Have Killed an Old Guy",2007,"The title says it all. Gus would like it to say less.","pineapple, obviously"],
  [3,9,"Christmas Joy",2008,"Shawn meets the holidays with his usual restraint. Which is none.","pineapple in a tiny Santa hat"],
  [5,14,"The Polarizing Express",2010,"Shawn gets the what-if-you-were-never-here treatment. The answer is less flattering than he hoped.","a ticket you did not buy","Sometimes listed as episode 15"]],
  bonus:[["Movie","Psych: The Movie",2017,"Promoted as a Christmas movie."]]},
 {id:"monk",svc:"Peacock",title:"Monk",motif:"flake",obj:"wipes",hue:"#b8480a",eps:[
  [4,9,"Mr. Monk and the Secret Santa",2005,"The office gift exchange includes one bottle nobody should open. Monk reads the label.","sealed beverages only"],
  [5,9,"Mr. Monk Meets His Dad",2006,"Monk spends Christmas in the cab of his father's truck. Count the things he wipes down.","wipes. So many wipes"],
  [6,10,"Mr. Monk and the Man Who Shot Santa Claus",2007,"A rooftop Santa, one bad afternoon, and Monk has some explaining to do.","cookies, individually wrapped"],
  [7,9,"Mr. Monk and the Miracle",2008,"A fountain, several monks, and one Monk. He has questions about the water.","bottled, never fountain"]],bonus:[]}
];
var START=["seinfeld-9-10","the-office-2-10","the-west-wing-1-10","raymond-3-12","monk-6-10","modern-family-1-10"];
/* The order is fixed: a saved bingo card stores positions in this list. Each trope has 22 characters or fewer. */
var TROPES=["True meaning learned","A gift goes wrong","Last-second snow","Proud ugly sweater","The tree goes down","A very wrong Santa","Stuck on Christmas Eve","Office party regret","One speech fixes it","Badly timed carolers","Dad versus the lights","Regifting gets caught","Mistletoe panic","Eggnog was a mistake","Childhood flashback","The grump comes around","Surprise at the door","Secret Santa drama","Last-minute shopping","The power goes out","Somebody burns dinner","A what-if vision","Group hug","Two parties, one night","The kid says it best","Someone is on a roof","Obviously fake snow","Right gift, wrong name"];
var HUES=["#8a5a12","#5b3fa8","#1f6f64","#9c2f5a","#345e9e","#6b6a1c"],MOTIFS=["star","bell","gift","tree","ornament","flake","wreath","cane"];
var KEY="xmas-episodes-watched-v1",KSND="xmas-episodes-sound-v1",KBINGO="xmas-episodes-bingo-v1",KCUSTOM="xmas-episodes-custom-v1",KOFF="xmas-episodes-off-v1",KTONIGHT="xmas-episodes-tonight-v1";
var MAXSHOWS=12,MAXEPS=16;
var streams={
 "modern-family-1-10": [
  "https://tv.apple.com/us/episode/undeck-the-halls/umc.cmc.5ujw3rsbxag6eguvrs4r912l4?showId=umc.cmc.cmw0vccgg7hpwfa3wgvvu5q0",
  "https://www.peacocktv.com/watch-online/tv/modern-family/6158438733133910112/seasons/1/episodes/undeck-the-halls-episode-10/cb1bb7ae-0e94-35f5-97f7-3fb3dfbd15c5"
 ],
 "modern-family-3-10": [
  "https://tv.apple.com/us/episode/express-christmas/umc.cmc.7gbvii6lqw35b5z4v2os4bqob?showId=umc.cmc.cmw0vccgg7hpwfa3wgvvu5q0",
  "https://www.peacocktv.com/watch-online/tv/modern-family/6158438733133910112/seasons/3/episodes/express-christmas-episode-10/f8b0269d-6c59-3156-aa70-ddc0cf492e10"
 ],
 "modern-family-5-10": [
  "https://tv.apple.com/us/episode/the-old-man--the-tree/umc.cmc.1125k70wwjv1hf6t0lkf70p3p?showId=umc.cmc.cmw0vccgg7hpwfa3wgvvu5q0",
  "https://www.peacocktv.com/watch-online/tv/modern-family/6158438733133910112/seasons/5/episodes/the-old-man-and-the-tree-episode-10/c1433f42-ec5a-37f7-a9aa-f2d794e66340"
 ],
 "modern-family-10-10": [
  "https://tv.apple.com/us/episode/stuck-in-a-moment/umc.cmc.6nnc1el8fpr2hnp5mhjz9kxo3?showId=umc.cmc.cmw0vccgg7hpwfa3wgvvu5q0",
  "https://www.peacocktv.com/watch-online/tv/modern-family/6158438733133910112/seasons/10/episodes/stuck-in-a-moment-episode-10/58829810-996b-33c3-9f7c-5eeca1e77024"
 ],
 "modern-family-11-9": [
  "https://tv.apple.com/us/episode/the-last-christmas/umc.cmc.7gaff3i6erj0skae2dbtno2co?showId=umc.cmc.cmw0vccgg7hpwfa3wgvvu5q0",
  "https://www.peacocktv.com/watch-online/tv/modern-family/6158438733133910112/seasons/11/episodes/the-last-christmas-episode-9/fa2f407b-4173-3666-842f-606b799dd92d"
 ],
 "raymond-1-12": [
  "https://tv.apple.com/us/episode/the-ball/umc.cmc.3dihh0iglzmgesfe05x9x0y3g?showId=umc.cmc.6u71oc2i9xonb73wtftcd2lg6"
 ],
 "raymond-3-12": [
  "https://tv.apple.com/us/episode/the-toaster/umc.cmc.1x4qemf4bs4stqbpp2bw67urr?showId=umc.cmc.6u71oc2i9xonb73wtftcd2lg6"
 ],
 "raymond-4-11": [
  "https://tv.apple.com/us/episode/the-christmas-picture/umc.cmc.629r1o3gmo4ksoalw6lxaiiyk?showId=umc.cmc.6u71oc2i9xonb73wtftcd2lg6"
 ],
 "raymond-7-11": [
  "https://tv.apple.com/us/episode/the-thought-that-counts/umc.cmc.k0wkikll64ey0hw2oeeqnlfo?showId=umc.cmc.6u71oc2i9xonb73wtftcd2lg6"
 ],
 "raymond-8-10": [
  "https://tv.apple.com/us/episode/jazz-records/umc.cmc.1xvasfsgqku0shthone4f31a3?showId=umc.cmc.6u71oc2i9xonb73wtftcd2lg6"
 ],
 "the-nanny-1-8": [
  "https://tv.apple.com/us/episode/the-christmas-show/umc.cmc.3k2nq2f5kc7dg3j53hpik03p8?showId=umc.cmc.6y94ohraft1c4rsuuf5oeunwc"
 ],
 "the-nanny-3-12": [
  "https://tv.apple.com/us/episode/the-kibbutz/umc.cmc.6dg9rs9mfyslt990h339xyuak?showId=umc.cmc.6y94ohraft1c4rsuuf5oeunwc"
 ],
 "coach-3-12": [
  "https://tv.apple.com/us/episode/christmas-brains/umc.cmc.5gwl08qjs8xku19xu3mxnfusd?showId=umc.cmc.2a6kgo9oyzmzfm5wotkt80sxz"
 ],
 "coach-5-12": [
  "https://tv.apple.com/us/episode/my-true-love-gave-to-me/umc.cmc.7hquq965eh1tkmuwwuhn8wp8i?showId=umc.cmc.2a6kgo9oyzmzfm5wotkt80sxz"
 ],
 "seinfeld-3-12": [
  "https://tv.apple.com/us/episode/the-red-dot/umc.cmc.13i6mksn18rbt01wmmljdh25g?showId=umc.cmc.7wi0fpx37shx0bfxau56ufps"
 ],
 "seinfeld-4-12": [
  "https://tv.apple.com/us/episode/the-pick/umc.cmc.76w81hcgp5mmt5nxhj2vy2i5z?showId=umc.cmc.7wi0fpx37shx0bfxau56ufps"
 ],
 "seinfeld-6-10": [
  "https://tv.apple.com/us/episode/the-race/umc.cmc.5hx3gqphp2kur2zkxopjsl1vo?showId=umc.cmc.7wi0fpx37shx0bfxau56ufps"
 ],
 "seinfeld-7-10": [
  "https://tv.apple.com/us/episode/the-gum/umc.cmc.4ucx2qwwy8n0rhjmkodvhs1bn?showId=umc.cmc.7wi0fpx37shx0bfxau56ufps"
 ],
 "seinfeld-8-10": [
  "https://tv.apple.com/us/episode/the-andrea-doria/umc.cmc.7g6q2uhwbgpz8lxvpls83vsat?showId=umc.cmc.7wi0fpx37shx0bfxau56ufps"
 ],
 "seinfeld-9-10": [
  "https://tv.apple.com/us/episode/the-strike/umc.cmc.7bakfegoqt7hqkovqi8moltpn?showId=umc.cmc.7wi0fpx37shx0bfxau56ufps"
 ],
 "the-office-2-10": [
  "https://tv.apple.com/us/episode/christmas-party/umc.cmc.5aoji5mwu5nlszdwvyfcs6cib?showId=umc.cmc.455js879szmdywutf3qjewagm",
  "https://www.peacocktv.com/watch-online/tv/the-office/4902514835143843112/seasons/2/episodes/christmas-party-episode-10/50d8218a-46f0-30c9-88d9-1cf11222b1ad"
 ],
 "the-office-3-10": [
  "https://tv.apple.com/us/episode/a-benihana-christmas-part-1/umc.cmc.23bu5q8u4d94bum2scz47ku3s?showId=umc.cmc.455js879szmdywutf3qjewagm"
 ],
 "the-office-6-13": [
  "https://tv.apple.com/us/episode/secret-santa/umc.cmc.4zt9aq2ug614wvxul0kb5ik4p?showId=umc.cmc.455js879szmdywutf3qjewagm",
  "https://www.peacocktv.com/watch-online/tv/the-office/4902514835143843112/seasons/6/episodes/secret-santa-episode-13/b6808016-9702-346d-b9f9-d88a30a8fa41"
 ],
 "the-office-7-11": [
  "https://tv.apple.com/us/episode/classy-christmas-pt-1/umc.cmc.2d08fud0rswpqx36im46b28ka?showId=umc.cmc.455js879szmdywutf3qjewagm",
  "https://www.peacocktv.com/watch-online/tv/the-office/4902514835143843112/seasons/7/episodes/classy-christmas-part-1-episode-11/a971ef84-fc48-31f6-a97a-fb1b8757d9e1"
 ],
 "the-office-8-10": [
  "https://tv.apple.com/us/episode/christmas-wishes/umc.cmc.qa3zum12jbwi81bsqnybkvl0?showId=umc.cmc.455js879szmdywutf3qjewagm"
 ],
 "the-office-9-9": [
  "https://tv.apple.com/us/episode/dwight-christmas/umc.cmc.2es3va5hve3tj62mi3ym32pu3?showId=umc.cmc.455js879szmdywutf3qjewagm",
  "https://www.peacocktv.com/watch-online/tv/the-office/4902514835143843112/seasons/9/episodes/dwight-christmas-episode-9/52dfa30e-e805-3228-a252-3f24b465da8c"
 ],
 "the-west-wing-1-10": [
  "https://tv.apple.com/us/episode/in-excelsis-deo/umc.cmc.4trgjtsm4zj4yq3hc53wv8hft?showId=umc.cmc.6hflo28r5ubzod2qfebs0dowf"
 ],
 "the-west-wing-2-10": [
  "https://tv.apple.com/us/episode/noel/umc.cmc.2okovc6yb0t4frl0dnvpx5rr9?showId=umc.cmc.6hflo28r5ubzod2qfebs0dowf"
 ],
 "the-west-wing-3-9": [
  "https://tv.apple.com/us/episode/bartlet-for-america/umc.cmc.mp9wn8238y4ow8fus3nc2ghn?showId=umc.cmc.6hflo28r5ubzod2qfebs0dowf"
 ],
 "the-west-wing-4-11": [
  "https://tv.apple.com/us/episode/holy-night/umc.cmc.5bxf7cwashgbp7yy8paij71j9?showId=umc.cmc.6hflo28r5ubzod2qfebs0dowf"
 ],
 "the-west-wing-5-9": [
  "https://tv.apple.com/us/episode/abu-el-banat/umc.cmc.3nj6vvo12b3w4psdmstmh71p6?showId=umc.cmc.6hflo28r5ubzod2qfebs0dowf"
 ],
 "the-west-wing-6-9": [
  "https://tv.apple.com/us/episode/impact-winter/umc.cmc.70robz27gajjhgo5dmj1wqp2k?showId=umc.cmc.6hflo28r5ubzod2qfebs0dowf"
 ],
 "psych-2-10": [
  "https://tv.apple.com/us/episode/gus-dad-may-have-killed-an-old-guy/umc.cmc.7ewxy64xkssg6m7ovlvq0c71r?showId=umc.cmc.4mrda39021a4w75i3fbehihi5",
  "https://www.peacocktv.com/watch-online/tv/psych/4918109785724927112/seasons/2/episodes/gus-dad-may-have-killed-an-old-guy-episode-10/062c8248-df96-3972-bf0b-9278c6fd2fc5"
 ],
 "psych-3-9": [
  "https://tv.apple.com/us/episode/christmas-joy/umc.cmc.5ocpnksv327xutm5x5syysu6i?showId=umc.cmc.4mrda39021a4w75i3fbehihi5",
  "https://www.peacocktv.com/watch-online/tv/psych/4918109785724927112/seasons/3/episodes/christmas-joy-episode-9/5b4891af-b1b3-3166-a8b3-9663122b54cc"
 ],
 "psych-5-14": [
  "https://tv.apple.com/us/episode/the-polarizing-express/umc.cmc.2k2pzrfgv2owst1x8mit5hhub?showId=umc.cmc.4mrda39021a4w75i3fbehihi5",
  "https://www.peacocktv.com/watch-online/tv/psych/4918109785724927112/seasons/5/episodes/the-polarizing-express-episode-14/8de122d0-4fdb-3b40-a864-50e333d4881f"
 ],
 "monk-4-9": [
  "https://tv.apple.com/us/episode/mr-monk-and-the-secret-santa/umc.cmc.5rw1uig9ulu371j8yzocxm8ne?showId=umc.cmc.3ex33ik94lruzc3atqc4nb66d"
 ],
 "monk-5-9": [
  "https://tv.apple.com/us/episode/mr-monk-meets-his-dad/umc.cmc.3q88u4c61t6at24434yq26145?showId=umc.cmc.3ex33ik94lruzc3atqc4nb66d"
 ],
 "monk-6-10": [
  "https://tv.apple.com/us/episode/mr-monk-and-the-man-who-shot-santa/umc.cmc.27ik1clj4dm75jl0uvnpvg8ib?showId=umc.cmc.3ex33ik94lruzc3atqc4nb66d"
 ],
 "monk-7-9": [
  "https://tv.apple.com/us/episode/mr-monk-and-the-miracle/umc.cmc.2aisaig1znv30ba95vuet603i?showId=umc.cmc.3ex33ik94lruzc3atqc4nb66d"
 ],
 "modern-family-7-9": [
  "https://tv.apple.com/us/episode/white-christmas/umc.cmc.6j0h3yrce3t0t15vtrgkodbkg?showId=umc.cmc.cmw0vccgg7hpwfa3wgvvu5q0",
  "https://www.peacocktv.com/watch-online/tv/modern-family/6158438733133910112/seasons/7/episodes/white-christmas-episode-9/d5ec9e67-be14-355c-bab1-f08a2ce5d077"
 ],
 "the-office-5-11": [
  "https://tv.apple.com/us/episode/moroccan-christmas/umc.cmc.6f4ezqg973ltm15ywhm3u211?showId=umc.cmc.455js879szmdywutf3qjewagm"
 ]
};
var series={coach:"coach/umc.cmc.2a6kgo9oyzmzfm5wotkt80sxz",raymond:"everybody-loves-raymond/umc.cmc.6u71oc2i9xonb73wtftcd2lg6","the-nanny":"the-nanny/umc.cmc.6y94ohraft1c4rsuuf5oeunwc"};

const json=JSON.stringify, own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,keys)=>record(v)&&Object.keys(v).length===keys.length&&keys.every(k=>own(v,k));
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const numeric=n=>typeof n==='string'&&/^\s*\d+\s*$/.test(n)?Number(n):n;
const norm=s=>s.trim().replace(/\s+/g,' ').normalize('NFC').toLowerCase();
const dateKey=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
const today=()=>dateKey(new Date());
// The strict v1 backup stays portable. These browser-local records
// change independently (a favorite edit must not rewrite a service ranking).
const KSERVICES='xmas-episodes-services-v1',KFAVORITES='xmas-episodes-favorites-v1',KOFFERS='xmas-episodes-offers-v1';
const legacy=[KCUSTOM,KOFF,KEY,KTONIGHT], backupKeys=[...legacy,KSND,KBINGO];
const KFILTERS='xmas-episodes-filters-v1';
const defaults=()=>({services:[],vibes:[],quick:false,kids:false,reruns:false});
const keys=[...legacy,KSERVICES,KFAVORITES,KOFFERS,KFILTERS],allKeys=[...keys,KSND,KBINGO];
// Keep legacy SHOWS separate. Older backups may already contain a custom
// Doctor Who or Glee with different IDs, numbering and watched history.
const shelves=[['christmas-classics','Christmas Classics'],['doctor-who','Doctor Who'],['glee','Glee'],['bobs-burgers',"Bob's Burgers"]]
  .map(([id,title])=>({id,title,bonus:[],collection:true,
    eps:window.season.additions.filter(row=>row.showId===id)
      .map(row=>[row.s,row.e,row.title,row.year,row.hook,'',row.displayNote,1,row])}));
const maxRows=window.season.additions.length+SHOWS.reduce((n,s)=>n+s.eps.length,0)+MAXSHOWS*MAXEPS;
const supported=id=>window.destinations.services.some(service=>service.id===id);
const keyName=k=>k.slice(14,-3);
const invalid=msg=>{throw Error(msg)};
function field(s,limit,optional=false){
  if(optional&&s==null)return '';
  if(typeof s!=='string'||/[\u0000-\u001f\u007f]/.test(s))invalid('Please use plain text.');
  const value=s.trim().replace(/\s+/g,' ');
  if(!value&&!optional)invalid('Enter a show and episode title.');
  if(value.length>limit)invalid('Use at most '+limit+' characters.');
  try{encodeURIComponent(value)}catch{invalid('A title contains invalid text.')}
  return value;
}
function validateEpisodes(input,strict){
  if(!Array.isArray(input)||!input.length)invalid('Choose at least one episode.');
  if(input.length>MAXEPS)invalid('Choose up to 16 episodes per show.');
  const seen=new Set();
  return input.map(row=>{
    if(!record(row)||(strict&&!exact(row,['s','e','title','year','line','pair'])))invalid('Invalid episode record.');
    const s=numeric(row.s),e=numeric(row.e),year=row.year==null||row.year===''?0:numeric(row.year);
    if(!integer(s,1,40)||!integer(e,1,60))invalid('Enter season 1–40 and episode 1–60.');
    if(year!==0&&!integer(year,1900,2100))invalid('Enter a year from 1900 to 2100 or leave it blank.');
    if(seen.has(s+'-'+e))invalid('That episode is already on the list.');
    seen.add(s+'-'+e);
    return {s,e,title:field(row.title,90),year,line:field(row.line,160,true),pair:field(row.pair,60,true)};
  });
}
function validateCustom(input,strict=false){
  if(!Array.isArray(input)||input.length>MAXSHOWS)invalid('Your shelf holds up to 12 added shows.');
  const ids=new Set(),titles=new Set(SHOWS.map(s=>norm(s.title)));
  return input.map((v,i)=>{
    if(!record(v)||typeof v.id!=='string'||!/^c-[a-z0-9-]{0,60}$/.test(v.id)||
       (strict&&!exact(v,['id','title','eps','hue','motif'])))invalid('Invalid show record.');
    const title=field(v.title,80),id=v.id,hue=v.hue??HUES[i%HUES.length],motif=v.motif??MOTIFS[i%MOTIFS.length];
    if(typeof hue!=='string'||!/^#[0-9a-f]{6}$/i.test(hue)||!MOTIFS.includes(motif))invalid('Invalid show artwork.');
    if(ids.has(id)||titles.has(norm(title)))invalid('That show is already on the shelf.');
    ids.add(id); titles.add(norm(title));
    return {id,title,hue,motif,eps:validateEpisodes(v.eps,strict)};
  });
}
// A returning shelf can receive new lights without reordering older picks.
const pickOrder=new Map(window.season.lights.filter(e=>e.part===1).map(e=>[e.id,e.bit]));
function buildCatalog(custom,off){
  const extras=custom.map(c=>({id:c.id,title:c.title,motif:c.motif,hue:c.hue,custom:true,bonus:[],
    eps:c.eps.map(e=>[e.s,e.e,e.title,e.year,e.line,e.pair])}));
  const shows=[],all=[],byId=new Map();
  for(const item of [...SHOWS,...shelves,...extras]){
    const show={...item,off:off.has(item.id),count:0};
    show.list=show.eps.map(([s,e,title,year=0,line='',pair='',note='',n=1,entry])=>{
      const id=entry?.id||show.id+'-'+s+'-'+e;
      const identity=window.episodeIdentity.decorate({show,id,s,e,title,year,line,pair,note,n});
      const ep=window.season.decorate(entry?{...identity,classification:'christmas',
        plate:entry.plate,prop:entry.prop,format:entry.format,
        display:e==null?entry.format+' · '+year:identity.display}:identity);
      byId.set(id,ep);
      show.count+=n;
      if(!show.off)all.push(ep);
      return ep;
    });
    const years=show.list.map(ep=>ep.year).filter(Boolean);
    show.from=years.length?Math.min(...years):0; show.to=years.length?Math.max(...years):0;
    shows.push(show);
  }
  const order=ep=>pickOrder.get(ep.id)??window.season.lights.length;
  all.sort((a,b)=>order(a)-order(b));
  // Exact matches on a pre-existing family shelf stay independently editable.
  // Deduplicate only the automatic draw, never merge or rewrite watched IDs.
  const duplicates=new Map();
  for(const ep of all)if(ep.show.custom&&ep.year){
    const match=all.find(other=>other.show.collection&&norm(other.show.title)===norm(ep.show.title)&&
      other.year===ep.year&&norm(other.title)===norm(ep.title)&&
      (other.e==null||(ep.s===other.s&&ep.e===other.e)));
    if(match)duplicates.set(ep.id,match.id);
  }
  return {shows,all,byId,duplicates};
}
function baseLinks(ep){
  const row=catalog.byId.get(ep?.id);
  if(!row)return [];
  const [apple,peacock]=own(streams,row.id)?streams[row.id]:[];
  const seriesPath=own(series,row.show.id)?series[row.show.id]:null;
  const list=[],prefix=row.n===2?'Open Part 1 on ':'Open on ';
  if(peacock?.startsWith('https://www.peacocktv.com/watch-online/tv/'))list.push({label:prefix+'Peacock',url:peacock});
  if(apple?.startsWith('https://tv.apple.com/us/episode/'))list.push({label:prefix+'Apple TV',url:apple});
  if(!list.length&&seriesPath)list.push({label:'View series on Apple TV',url:'https://tv.apple.com/us/show/'+seriesPath});
  list.push({label:'Search JustWatch (US)',url:'https://www.justwatch.com/us/search?q='+encodeURIComponent(row.show.id==='christmas-classics'?row.title:row.show.title)});
  // Newly confirmed episode destination. Keep the original series fallback as well.
  if(row.id==='raymond-6-12')list.unshift({label:prefix+'Apple TV',url:'https://tv.apple.com/us/episode/seasons-greetings/umc.cmc.6w9uxxa2izw7f77edxhi339ry?showId=umc.cmc.6u71oc2i9xonb73wtftcd2lg6'});
  return list;
}
// Family settings rank providers. An optional, separate whitelist restricts
// the draw without erasing that ranking, or hiding the alternate links.
function links(ep,part=1,filters=project(KFILTERS)){
  const row=catalog.byId.get(ep?.id);
  const priority=project(KSERVICES),only=filters.services;
  const choices=only.length?[...new Set([...priority.filter(id=>only.includes(id)),...only])]:priority;
  return row?window.destinations.resolve(row,baseLinks(row),choices,part):[];
}
const multipart=window.season.lights.filter(row=>row.part===2).map(row=>row.id);
const partial=(id,part)=>id+'-part-'+part;
// A failed first-part save may be retried on top of another device tab's
// second-part mark. Reduce the union to the v1 whole-story key in one write.
function canonicalMarks(ids){
  const marks=new Set(ids);
  for(const id of multipart){
    const first=partial(id,1),second=partial(id,2);
    if(marks.has(id)||(marks.has(first)&&marks.has(second))){
      marks.delete(first);marks.delete(second);marks.add(id);
    }
  }
  return [...marks];
}
function validate(key,value,strict=false){
  if(key===KFILTERS){
    // Previously saved v1 filters have no vibes. Keep their other choices.
    if(record(value)&&!own(value,'vibes'))value={...value,vibes:[]};
    if(!exact(value,Object.keys(defaults()))||!['quick','kids','reruns'].every(k=>typeof value[k]==='boolean')||
       !Array.isArray(value.vibes)||!value.vibes.every(v=>window.season.vibeTags.includes(v)))
      invalid('Invalid filters.');
    return {...value,services:validate(KSERVICES,value.services),vibes:[...new Set(value.vibes)]};
  }
  if(key===KCUSTOM)return validateCustom(value,strict);
  const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9-]{1,96}$/.test(id);
  if(key===KSERVICES||key===KFAVORITES){
    if(!Array.isArray(value)||!value.every(key===KSERVICES?supported:validId))invalid('Invalid preference.');
    return [...new Set(value)];
  }
  if(key===KOFFERS){
    const list=ids=>Array.isArray(ids)&&ids.length<=maxRows&&ids.every(validId);
    if(!exact(value,['ids','trail'])||!list(value.ids)||!list(value.trail)||
      new Set(value.ids).size!==value.ids.length)invalid('Invalid offer history.');
    return value;
  }
  if(key===KOFF||key===KEY){
    if(!Array.isArray(value)||!value.every(s=>typeof s==='string'&&(!strict||/^[a-zA-Z0-9-]{1,96}$/.test(s))))invalid('Invalid history.');
    return key===KEY?canonicalMarks(value):[...new Set(value)];
  }
  if(key===KTONIGHT){
    if(value===null)return null;
    if(!exact(value,['date','id'])||typeof value.id!=='string'||typeof value.date!=='string'||
       !/^\d{4}-\d{1,2}-\d{1,2}$/.test(value.date))invalid('Invalid saved pick.');
    const [year,month,day]=value.date.split('-').map(Number);
    if(dateKey(new Date(year,month-1,day))!==value.date)invalid('Invalid saved pick.');
    return value;
  }
  if(key===KSND&&typeof value==='boolean')return value;
  if(key===KBINGO){
    if(value===null)return null;
    if(!exact(value,['c','m','won'])||typeof value.won!=='boolean')invalid('Invalid bingo record.');
    const {c,m}=value;
    if(!Array.isArray(c)||!Array.isArray(m)||c.length!==16||m.length>16)invalid('Invalid bingo board.');
    const card=c.map(numeric),marked=m.map(numeric);
    if(!card.every(n=>integer(n,0,27))||!marked.every(n=>integer(n,0,15))||
       new Set(card).size!==16||new Set(marked).size!==marked.length)invalid('Invalid bingo squares.');
    const lines=[[0,5,10,15],[3,6,9,12]];
    for(let i=0;i<4;i++)lines.push([0,1,2,3].map(n=>4*i+n),[0,1,2,3].map(n=>i+4*n));
    return {c:card,m:marked,won:lines.some(line=>line.every(i=>marked.includes(i)))};
  }
  invalid('Invalid saved setting.');
}
const empty=k=>k===KFILTERS?defaults():k===KOFFERS?{ids:[],trail:[]}:k===KTONIGHT||k===KBINGO?null:k===KSND?false:[];
// raw is the last observed on-disk value. Failed membership edits carry only
// the intended ID changes. A failed pick or custom update carries a precondition.
const raw=new Map(),disk=new Map(),blocked=new Map(),pending=new Map();
let catalog,custom=[],off=new Set(),watched=new Set(),pick=null,trail=[];
let stamp=today(),clock,revision=0,recovery=null;
const eligible=id=>{
  const ep=catalog.byId.get(id);
  return ep&&!ep.show.off?ep:null;
};
const warning=()=>{
  if(recovery)return 'Recovery needed for '+recovery.damaged.map(keyName).join(', ')+'. Save a recovery copy before leaving.';
  if(pending.get(KCUSTOM)?.conflict)return 'Another tab changed this show. Your copy is here for this visit only. Review the episode before leaving.';
  if(blocked.size)return 'Could not read '+[...blocked.keys()].map(keyName).join(', ')+'. Changes here may last only for this visit.';
  if(pending.size)return 'Some changes are for this visit only. Retry saving on this browser.';
  return '';
};
const notify=reason=>window.dispatchEvent(new CustomEvent('dbchange',{detail:{reason}}));
function load(k){
  const before=raw.get(k),status=blocked.get(k);
  try{
    const text=window.localStorage.getItem(k);
    if(text===before&&!status)return false;
    raw.set(k,text);
    try{
      disk.set(k,text===null?empty(k):validate(k,JSON.parse(text)));
      blocked.delete(k);
    }catch{
      blocked.set(k,'invalid');
      disk.set(k,empty(k));
      // Keep readable members visible without ever overwriting a corrupt list.
      try{
        const list=JSON.parse(text);
        if(Array.isArray(list)){
          if(k===KEY||k===KOFF)disk.set(k,validate(k,list.filter(v=>typeof v==='string')));
          if(k===KCUSTOM){
            let good=[];
            for(const c of list)try{good=validateCustom([...good,c])}catch{}
            disk.set(k,good);
          }
        }
      }catch{}
    }
  }catch{
    blocked.set(k,'inaccessible');
    if(!disk.has(k))disk.set(k,empty(k));
  }
  return raw.get(k)!==before||status!==blocked.get(k);
}
function project(k){
  const value=disk.get(k),op=pending.get(k);
  if(!op)return value;
  if(op.edits){
    const result=new Set(value);
    // Bind retries to only the installments the user touched. If another
    // tab removed the other half, do not recreate it as a side effect.
    if(k===KEY)for(const id of multipart)if(
      (op.edits.has(partial(id,1))||op.edits.has(partial(id,2)))&&result.delete(id)){
      result.add(partial(id,1));result.add(partial(id,2));
    }
    for(const [id,on] of op.edits)on?result.add(id):result.delete(id);
    return k===KEY?canonicalMarks(result):[...result];
  }
  return op.value;
}
function offered(current){
  const ids=project(KOFFERS).ids.filter(id=>catalog.byId.has(id)&&id!==current?.id);
  if(current)ids.push(current.id);
  return ids;
}
// Fully watched stories retain the original ID. A partial mark is also a
// valid v1 membership ID, inert in clients predating per-part progress.
function partWatched(id,part=1,marks=watched){
  return marks.has(id)||(multipart.includes(id)&&marks.has(partial(id,part)));
}
function nextPart(ep){
  return ep.n===2&&!watched.has(ep.id)&&partWatched(ep.id,1)?2:1;
}
// Reopen a completed rotation without changing the saved rerun preference.
function completed(){
  const ids=new Set(watched);
  for(const [local,builtin] of catalog.duplicates)if(ids.has(local))ids.add(builtin);
  return catalog.all.length>0&&catalog.all.every(e=>catalog.duplicates.has(e.id)||ids.has(e.id));
}
function pool(filters=project(KFILTERS),tuning=window.cheer?.state){
  const reruns=filters.reruns||completed();
  const omitted=new Set(catalog.duplicates.keys());
  if(!reruns)for(const [local,builtin] of catalog.duplicates)if(watched.has(local))omitted.add(builtin);
  return catalog.all.filter(ep=>{
    if(window.cheer&&!window.cheer.matches(ep,tuning))return false;
    if(omitted.has(ep.id)||(!reruns&&watched.has(ep.id)))return false;
    const part=nextPart(ep),item=ep.parts[part-1]||ep;
    if(filters.quick&&!(item.runtime>0&&item.runtime<30))return false;
    if(filters.kids&&!item.vibes?.includes('Kid-Friendly'))return false;
    if(filters.vibes?.length&&!item.vibes?.some(tag=>filters.vibes.includes(tag)))return false;
    if(!filters.services.length)return true;
    const route=links(ep,part,filters)[0];
    return route.preferred&&route.verified&&route.level<=3;
  });
}
function recommend(current,random,rows=pool()){
  return window.episodeSelection.recommend({
    affinity:window.cheer?.affinity,rows,current,previous:eligible(trail.at(-1)??offered(current).at(-2)),offered:offered(current),watched,random,
    favorites:new Set(project(KFAVORITES)),link:ep=>links(ep,nextPart(ep))[0]
  });
}
// Keep navigation separate from pass membership. Popping a visit must not
// return a rejected story to the pool. Bound the trail even across refills.
function visits(ids,current){
  const result=ids.filter(eligible).slice(-maxRows);
  while(result.length&&result.at(-1)===current?.id)result.pop();
  return result;
}
function place(next,{back=false,refill=false,temporary=false}={}){
  // Recycling a small themed pool must not clear offers from other moods.
  const recycled=refill?new Set(pool().map(e=>e.id)):null;
  const ids=offered(pick).filter(id=>id!==next.id&&!recycled?.has(id));
  ids.push(next.id);
  trail=visits(back?trail.slice(0,-1):pick?[...trail,pick.id]:trail,next);
  pick=next;
  if(temporary)return;
  scalar(KTONIGHT,{id:pick.id,date:stamp});
  scalar(KOFFERS,{ids,trail});
}
function start(requested,returning){
  // A provider return keeps the tab's card. Ordinary loads continue the
  // shuffle pass, but start a fresh Previous trail.
  if(!requested&&returning&&pick&&project(KTONIGHT)?.date===stamp)return;
  const prior=pick;
  let next=eligible(requested),refill=false;
  if(!next){
    const fresh=pool({...project(KFILTERS),reruns:false});
    const rows=fresh.length?fresh:pool();
    const result=recommend(prior,Math.random,rows);
    next=result?.next||(rows.includes(prior)?prior:null);
    refill=!!result?.refill;
  }
  pick=null;
  trail=[];
  if(next)place(next,{refill,temporary:blocked.size>0||!!recovery});
  else if(prior&&!blocked.size&&!recovery)scalar(KTONIGHT,null);
}
function rebuild(){
  const opening=!catalog;
  const newCustom=project(KCUSTOM),disabled=project(KOFF);
  if(!catalog||custom!==newCustom||json([...off])!==json(disabled)){
    custom=newCustom; off=new Set(disabled); catalog=buildCatalog(custom,off);
  }
  watched=new Set(project(KEY));
  const chosen=project(KTONIGHT),history=project(KOFFERS);
  const last=eligible(chosen?.id);
  pick=last;
  trail=last&&history.ids.at(-1)!==last.id?[]:visits(history.trail,last);
  // On boot, wait for the URL and session return card before drawing.
  if(opening||last&&chosen.date===stamp)return;
  if(!catalog.all.length){
    trail=[];
    if(chosen)scalar(KTONIGHT,null);
    return;
  }
  // The day changed, or the selection became unavailable. A singleton
  // remains usable even when there is no alternative to shake to.
  const result=recommend(last,last||!history.ids.length?Math.random:undefined);
  if(result||last)place(result?.next||last,{refill:result?.refill,temporary:blocked.size||recovery});
}
function commit(k){
  const op=pending.get(k);
  if(!op||op.conflict||blocked.has(k)||recovery)return false;
  const unsaved=pending.get(KCUSTOM);
  if(unsaved&&k!==KCUSTOM){
    // Do not orphan watch, eligibility or pick references for unsaved episodes.
    const diskShows=disk.get(KCUSTOM);
    const missing=unsaved.value.filter(sh=>!diskShows.some(old=>json(old)===json(sh)));
    const ids=op.edits?[...op.edits.keys()]:k===KOFFERS?op.value.ids:[op.value?.id];
    if(missing.some(sh=>ids.some(id=>k===KOFF||k===KFAVORITES?id===sh.id:sh.eps.some(ep=>id===sh.id+'-'+ep.s+'-'+ep.e))))return false;
  }
  if(!op.edits&&op.before!==raw.get(k)){
    pending.delete(k);
    return false;
  }
  try{
    const storage=window.localStorage,value=project(k),text=json(value),before=raw.get(k);
    if(k===KOFFERS&&(pending.has(KTONIGHT)||storage.getItem(KTONIGHT)!==raw.get(KTONIGHT)))return false;
    if(storage.getItem(k)!==before)return false;
    if(text!==before)storage.setItem(k,text);
    if(storage.getItem(k)!==text)return false;
    disk.set(k,value);raw.set(k,text);pending.delete(k);
    return true;
  }catch{return false}
}
function scalar(k,value){
  pending.set(k,{value,before:raw.get(k),base:disk.get(k)});
  commit(k);
}
// Additions can safely rebase onto a newer list if all touched episode
// identities still refer to the same title and numbers. Never revive a
// deleted show, or silently drop an in-memory addition on a conflict.
function rebaseCustom(op){
  const latest=disk.get(KCUSTOM),out=latest.slice();
  try{
    for(const edited of op.value){
      const start=op.base.find(s=>s.id===edited.id);
      if(json(start)===json(edited))continue;
      const index=out.findIndex(s=>s.id===edited.id);
      if(index<0){
        if(start)throw Error();
        out.push(edited);
        continue;
      }
      const current=out[index];
      if(norm(current.title)!==norm(edited.title))throw Error();
      const eps=current.eps.slice();
      for(const ep of edited.eps){
        if(start?.eps.some(e=>e.s===ep.s&&e.e===ep.e))continue;
        const saved=eps.find(e=>e.s===ep.s&&e.e===ep.e);
        if(saved&&json(saved)!==json(ep))throw Error();
        if(!saved)eps.push(ep);
      }
      out[index]={...current,eps:eps.sort((a,b)=>a.s-b.s||a.e-b.e)};
    }
    op.value=validateCustom(out);op.base=latest;op.before=raw.get(KCUSTOM);op.conflict=false;
    if(json(op.value)===json(latest))pending.delete(KCUSTOM);
  }catch{op.conflict=true}
}
// Only discard unsaved changes to identities that a different tab removed
// or replaced. Never trim historical IDs from the saved membership lists.
function retirePending(){
  if(blocked.has(KCUSTOM)||!catalog)return;
  const incoming=project(KCUSTOM);
  if(custom===incoming)return;
  const discard=(key,id)=>{
    const edits=pending.get(key)?.edits;
    if(edits?.delete(id)&&!edits.size)pending.delete(key);
  };
  for(const sh of custom){
    const same=incoming.find(other=>other.id===sh.id&&norm(other.title)===norm(sh.title));
    if(!same){discard(KOFF,sh.id);discard(KFAVORITES,sh.id)}
    for(const ep of sh.eps){
      if(same?.eps.some(other=>other.s===ep.s&&other.e===ep.e&&norm(other.title)===norm(ep.title)))continue;
      const id=sh.id+'-'+ep.s+'-'+ep.e;
      discard(KEY,id);
      if(pending.get(KTONIGHT)?.value?.id===id)pending.delete(KTONIGHT);
      if(pending.get(KOFFERS)?.value.ids.includes(id))pending.delete(KOFFERS);
      if(pick?.id===id)pick=null;
    }
  }
}
function reconcile(){
  const day=today();
  let changed=day!==stamp;
  stamp=day;
  for(const k of keys){
    if(!load(k))continue;
    changed=true;
    // A newer scalar wins. Never replace another tab's complete catalog or pick.
    const op=pending.get(k);
    if(k===KTONIGHT&&!blocked.has(k)&&op?.before!==raw.get(k))pending.delete(KOFFERS);
    if(op&&!op.edits&&!blocked.has(k)&&(op.before!==raw.get(k)||op.conflict)){
      if(k===KCUSTOM)rebaseCustom(op);
      else pending.delete(k);
    }
  }
  if(changed){retirePending();rebuild();revision++}
  return changed;
}
function refresh(){if(reconcile())notify('refresh')}
function changed(reason){revision++;notify(reason)}
function edit(k,id,on){
  const op=pending.get(k)||{edits:new Map()};
  op.edits.set(id,on);pending.set(k,op);commit(k);
}
function mark(id,on,part){
  refresh();
  const ep=catalog.byId.get(id);
  if(!ep||typeof on!=='boolean'||(part!==undefined&&!integer(part,1,ep.n)))return false;
  const op=pending.get(KEY)||{edits:new Map()};
  let changedMark=false;
  function set(key,wasOn){
    if(wasOn===on)return;
    changedMark=true;
    op.edits.set(key,on);
  }
  if(ep.n===1)set(id,watched.has(id));
  else for(const n of part?[part]:[1,2])set(partial(id,n),partWatched(id,n));
  if(!changedMark)return false;
  pending.set(KEY,op);commit(KEY);
  watched=new Set(project(KEY));changed('mark');return true;
}
function enable(id,on){
  refresh();
  if(!catalog.shows.some(s=>s.id===id)||typeof on!=='boolean'||off.has(id)!==on)return false;
  edit(KOFF,id,!on);rebuild();
  changed('enable');return true;
}
function favorite(id,on){
  refresh();
  if(typeof on!=='boolean'||!catalog.shows.some(s=>s.id===id)||project(KFAVORITES).includes(id)===on)return false;
  edit(KFAVORITES,id,on);changed('preferences');return true;
}
function setServices(ids){
  refresh();
  if(!Array.isArray(ids)||!ids.every(supported))return false;
  const services=[...new Set(ids)];
  if(json(services)===json(project(KSERVICES)))return false;
  scalar(KSERVICES,services);changed('preferences');return true;
}
function setFilters(input=defaults()){
  refresh();
  let value;
  try{value=validate(KFILTERS,input)}catch{return false}
  if(json(value)!==json(project(KFILTERS)))scalar(KFILTERS,value);
  if(!pool().includes(pick)){
    const result=recommend(pick,Math.random);
    if(result)place(result.next,result);
  }
  changed('filters');return true;
}
function choose(id,reason){
  const next=eligible(id);
  if(!next||next.id===pick?.id)return false;
  place(next,{back:reason==='back'});
  changed(reason);return true;
}
function dismiss(id){
  refresh();
  if(!pick||!eligible(id))return false;
  const ids=offered(pick);
  if(ids.includes(id))return false;
  // A sheet result can be declined without becoming tonight's selection.
  // Keep the actual selection last so a reload still recognizes its trail.
  ids.splice(ids.length-1,0,id);
  scalar(KOFFERS,{ids,trail});
  changed('dismiss');return true;
}
function shake(){
  refresh();
  const result=recommend(pick,Math.random);
  if(!result)return false;
  place(result.next,result);
  changed('shake');return true;
}
function retry(){
  reconcile();
  for(const k of keys)if(pending.has(k))commit(k);
  rebuild();changed('retry');
}
function reserved(id){
  if(catalog.shows.some(sh=>sh.id===id)||off.has(id)||project(KFAVORITES).includes(id))return true;
  const parent=epId=>epId?.replace(/-\d+-\d+$/,'');
  return parent(disk.get(KTONIGHT)?.id)===id||[...watched].some(epId=>parent(epId)===id);
}
function idFor(title){
  let slug=norm(title).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40);
  if(slug.length<3)slug='u'+Array.from(title).slice(0,10).map(c=>c.codePointAt(0).toString(36)).join('-');
  let i=1,id='c-'+slug;
  while(reserved(id))id='c-'+slug+'-'+(++i);
  return id;
}
// Series premiere years for exact-run identity. Release dates checked against
// https://en.wikipedia.org/wiki/ plus the following article names in order:
// Modern_Family, Everybody_Loves_Raymond, The_Nanny, Coach_(TV_series),
// Seinfeld, The_Office_(American_TV_series), The_West_Wing, Psych, Monk_(TV_series).
const premieres=new Map([['modern-family',2009],['raymond',1996],['the-nanny',1993],['coach',1989],
  ['seinfeld',1989],['the-office',2005],['the-west-wing',1999],['psych',2006],['monk',2002],['doctor-who',2005],['glee',2009],['bobs-burgers',2011]]);
function matchShow(title,year,episodes=[]){
  const split=s=>norm(s).match(/^(.*?)(?:\s*\((\d{4})\))?$/);
  const [,base,qualifier]=split(title);
  const wanted=+qualifier||year;
  const exact=catalog.shows.find(sh=>sh.custom&&norm(sh.title)===norm(title))||
    catalog.shows.find(sh=>norm(sh.title)===norm(title));
  if(exact&&(!wanted||premieres.get(exact.id)===wanted||qualifier))return exact;
  return catalog.shows.find(sh=>{
    const [,name,suffix]=split(sh.title),start=premieres.get(sh.id)||+suffix;
    if(name!==base)return false;
    if(wanted&&start)return wanted===start;
    // Historical custom rows have no premiere field. A matching episode
    // anchors the series when only one of the two titles carries a year.
    return episodes.some(ep=>sh.list.some(old=>+ep.s===old.s&&+ep.e===old.e&&
      (ep.year&&old.year?+ep.year===old.year:typeof ep.title==='string'&&norm(ep.title)===norm(old.title))));
  });
}
function add(input){
  refresh();
  if(pending.get(KCUSTOM)?.conflict)return warning();
  let candidate;
  try{
    const title=field(input?.title,80);
    const incoming=validateEpisodes(input.eps);
    const existing=matchShow(title,0,incoming);
    if(existing&&!existing.custom)invalid('That show is already on the shelf.');
    const old=custom.find(c=>c.id===existing?.id);
    if(old&&input.id&&old.id!==input.id)invalid('That show is already on the shelf.');
    const id=old?.id??input.id??idFor(title);
    if(!old&&reserved(id))invalid("That show identifier is already in use.");
    const eps=[...(old?.eps||[]),...incoming].sort((a,b)=>a.s-b.s||a.e-b.e);
    const record=old?{...old,eps}:{id,title,eps,hue:input.hue,motif:input.motif};
    candidate=validateCustom(old?custom.map(c=>c===old?record:c):[...custom,record]);
  }catch(err){return err.message}
  scalar(KCUSTOM,candidate);rebuild();changed('add');return '';
}

// Cross-record destructive edits are staged. Restore only values still equal
// to our writes, so a rollback cannot silently undo another tab's newer intent.
function capture(){
  const snapshot=new Map();
  for(const k of allKeys)snapshot.set(k,window.localStorage.getItem(k));
  return snapshot;
}
function transaction(reason,expected,build){
  refresh();
  if(expected!==revision)return 'Your list changed. Please review it before confirming again.';
  if(recovery||pending.size||blocked.size)return warning();
  let storage,before,changes;
  try{
    storage=window.localStorage; before=capture();
    if(keys.some(k=>raw.get(k)!==before.get(k)))return 'Your list changed. Please review it again.';
    changes=build();
  }catch(err){return err.message||'Cannot read saved data.'}
  const attempted=[];
  try{
    for(const [k,value] of changes){
      const next=value==null?null:json(value);
      if(storage.getItem(k)!==before.get(k))throw Error();
      if(before.get(k)===next)continue;
      attempted.push([k,next]);
      if(next===null)storage.removeItem(k);else storage.setItem(k,next);
      if(storage.getItem(k)!==next)throw Error();
    }
    for(const [k,next] of attempted)if(storage.getItem(k)!==next)throw Error();
  }catch{
    const damaged=[];
    for(const [k,next] of attempted.reverse()){
      try{
        const original=before.get(k),current=storage.getItem(k);
        if(current===original)continue;
        if(current!==next)throw Error();
        if(original===null)storage.removeItem(k);else storage.setItem(k,original);
        if(storage.getItem(k)!==original)throw Error();
      }catch{damaged.push(k)}
    }
    if(damaged.length)recovery={before,damaged};
    reconcile();changed('refresh');
    return recovery?warning():'Unable to save. Your changes were not applied.';
  }
  reconcile();
  changed(reason);return '';
}
function remove(id,expected=revision){
  return transaction('remove',expected,()=>{
    const sh=catalog.shows.find(s=>s.id===id&&s.custom);
    if(!sh)invalid('That added show is no longer on the shelf.');
    const ids=new Set(sh.list.map(e=>e.id));
    const changes=new Map();
    if(ids.has(disk.get(KTONIGHT)?.id))changes.set(KTONIGHT,null);
    if([...watched].some(x=>ids.has(x)))changes.set(KEY,[...watched].filter(x=>!ids.has(x)));
    if(off.has(id))changes.set(KOFF,[...off].filter(x=>x!==id));
    if(project(KFAVORITES).includes(id))changes.set(KFAVORITES,project(KFAVORITES).filter(x=>x!==id));
    const history=project(KOFFERS);
    changes.set(KOFFERS,{ids:history.ids.filter(x=>!ids.has(x)),trail:history.trail.filter(x=>!ids.has(x))});
    changes.set(KCUSTOM,custom.filter(c=>c.id!==id));
    return changes;
  });
}
function lightBits(){
  const bits=new Set();
  for(const {bit,id,part} of window.season.lights)if(partWatched(id,part))bits.add(bit);
  return bits;
}
function applyLights(bits,mode,expected=revision,scope=window.season.lights.length){
  if(!integer(scope,49,window.season.lights.length)||!['merge','replace','clear'].includes(mode)||!(bits instanceof Set)||
    [...bits].some(bit=>!integer(bit,0,scope-1))||(mode==='clear'&&bits.size))return 'Invalid season lights.';
  return transaction('lights',expected,()=>{
    const next=new Set(watched);
    const additions=mode==='merge'?new Set([...lightBits(),...bits]):bits;
    for(const {id,part,bit} of window.season.lights){
      if(bit>=scope)continue;
      if(catalog.byId.get(id).n===1){
        if(additions.has(bit))next.add(id);else next.delete(id);
      }else{
        next.delete(id);
        if(additions.has(bit))next.add(partial(id,part));else next.delete(partial(id,part));
        if(part===2&&next.has(partial(id,1))&&next.has(partial(id,2))){
          next.delete(partial(id,1));next.delete(partial(id,2));next.add(id);
        }
      }
    }
    return new Map([[KEY,[...next]]]);
  });
}
function reset(expected=revision){
  return transaction('reset',expected,()=>{
    const known=new Set(catalog.byId.keys());
    for(const {id,part} of window.season.lights)if(catalog.byId.get(id).n===2)known.add(partial(id,part));
    return new Map([[KEY,[...watched].filter(id=>!known.has(id))]]);
  });
}
function parseBackup(text){
  if(typeof text!=='string'||text.length>1048576||new TextEncoder().encode(text).length>1048576)
    invalid('Choose a backup file up to 1 MB.');
  let obj;
  try{obj=JSON.parse(text)}catch{invalid('This file is not valid JSON.')}
  if(!exact(obj,['version','records'])||obj.version!==1||!exact(obj.records,backupKeys))invalid('Unsupported backup format.');
  const prepared=new Map(backupKeys.map(k=>[k,validate(k,obj.records[k],true)]));
  const disabled=new Set(prepared.get(KOFF)),watch=new Set(prepared.get(KEY)),saved=prepared.get(KTONIGHT);
  const {shows,byId}=buildCatalog(prepared.get(KCUSTOM),disabled);
  if(saved){
    if(saved.date!==today())prepared.set(KTONIGHT,null);
    else if(!byId.has(saved.id)||byId.get(saved.id).show.off)invalid('The saved pick is unavailable.');
  }
  // Historical IDs may belong to retired shows. Retain them inert, just as
  // normal storage reads do. They never contribute to active light totals.
  let watched=0;
  for(const ep of byId.values())for(let part=1;part<=ep.n;part++){
    if(watch.has(ep.id)||ep.n===2&&watch.has(partial(ep.id,part)))watched++;
  }
  return {prepared,counts:{shows:shows.length,episodes:byId.size,watched,off:shows.filter(s=>s.off).length}};
}
function backup(){
  refresh();
  if(!recovery&&legacy.some(k=>pending.has(k)||blocked.has(k)))invalid(warning());
  const source=recovery?.before||capture();
  const records={};
  for(const k of backupKeys){
    const rawValue=source.get(k);
    records[k]=rawValue===null?empty(k):validate(k,JSON.parse(rawValue));
  }
  if(records[KTONIGHT]&&(!eligible(records[KTONIGHT].id)||records[KTONIGHT].date!==today())&&!recovery)records[KTONIGHT]=null;
  const text=json({version:1,records});
  parseBackup(text);
  return text;
}
function restore(text,expected=revision){
  return transaction('restore',expected,()=>{
    const {prepared}=parseBackup(text);
    // A restored collection starts its own pass. Do not transfer favorites
    // between two different custom shows which happen to share an ID.
    prepared.set(KOFFERS,null);
    const incoming=prepared.get(KCUSTOM);
    const retained=project(KFAVORITES).filter(id=>!id.startsWith('c-')||
      custom.some(sh=>sh.id===id&&incoming.some(v=>v.id===id&&norm(v.title)===norm(sh.title))));
    if(retained.length!==project(KFAVORITES).length)prepared.set(KFAVORITES,retained);
    return prepared;
  });
}
function boundary(){
  clearTimeout(clock);
  const now=new Date(),next=new Date(now);
  next.setHours(24,0,0,20);
  clock=setTimeout(resume,Math.max(50,next.getTime()-now.getTime()));
}
function resume(){refresh();boundary()}
reconcile();
window.db=Object.freeze({
  get shows(){return catalog.shows},get all(){return catalog.all},
  get pick(){return pick},get previous(){return eligible(trail.at(-1))},get warning(){return warning()},
  get services(){return project(KSERVICES).slice()},
  get filters(){return validate(KFILTERS,project(KFILTERS))},
  start,completed,pool,setFilters,lightBits,applyLights,nextPart,
  partWatched:(id,part)=>catalog.byId.has(id)&&integer(part,1,catalog.byId.get(id).n)&&partWatched(id,part),
  get favorites(){return project(KFAVORITES).filter(id=>catalog.shows.some(s=>s.id===id))},
  get starters(){return START.slice()},get tropes(){return TROPES.slice()},
  get revision(){return revision},
  watched:id=>catalog.byId.has(id)&&watched.has(id),
  select(id){refresh();return choose(id,'select')},
  back(){refresh();return choose(trail.at(-1),'back')},
  links,baseLinks,setServices,favorite,shake,dismiss,mark,enable,add,remove,retry,refresh,reset,backup,restore,matchShow,
  validateBingo:value=>validate(KBINGO,value),
  inspectBackup:text=>parseBackup(text).counts
});
window.addEventListener('storage',e=>{
  if(e.key!==null&&!allKeys.includes(e.key))return;
  try{if(e.storageArea&&e.storageArea!==window.localStorage)return}catch{}
  if([KSND,KBINGO].includes(e.key))revision++;
  refresh();
});
window.addEventListener('pageshow',resume);
window.addEventListener('focus',resume);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume()});
boundary();
})();
