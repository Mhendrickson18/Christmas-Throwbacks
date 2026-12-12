// Public lights v1. Bit positions are permanent, independent of shelf order,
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
const parts=new Map()
const lights=Object.freeze(rows.map(([id,part,runtime,hook,...vibes],bit)=>{
  const entry=Object.freeze({id,part,runtime,hook,vibes:Object.freeze(vibes),bit})
  if(!parts.has(id))parts.set(id,[])
  parts.get(id).push(entry)
  return entry
}))
function decorate(ep){
  const entries=parts.get(ep.id)
  if(!entries||ep.show.custom)return ep
  const {runtime,hook,vibes}=entries[0]
  const installments=ep.parts.map((p,i)=>{
    const {runtime,hook,vibes}=entries[i]
    return Object.freeze({...p,runtime,hook,vibes})
  })
  return Object.freeze({...ep,runtime,hook,vibes,parts:Object.freeze(installments)})
}
function encode(bits){
  const bytes=new Uint8Array(7)
  for(const {bit} of lights)if(bits.has(bit))bytes[bit>>3]|=1<<(bit%8)
  return btoa(String.fromCharCode(...bytes)).slice(0,10).replaceAll('+','-').replaceAll('/','_')
}
function decode(token){
  if(typeof token!=='string'||!/^[\w-]{10}$/.test(token))return null
  const bytes=atob(token.replaceAll('-','+').replaceAll('_','/')+'==')
  const bits=new Set()
  for(const {bit} of lights)if(bytes.charCodeAt(bit>>3)&(1<<(bit%8)))bits.add(bit)
  // Reject nonzero reserved bits and noncanonical trailing padding bits.
  return encode(bits)===token?bits:null
}
window.season=Object.freeze({lights,decorate,encode,decode})
})()
