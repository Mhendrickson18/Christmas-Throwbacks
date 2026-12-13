'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const ledger=require('../docs/playback/destinations.json')
const now=Date.parse('2026-12-12T17:00:00Z')
const storage=new Map()
const w={localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},addEventListener(){},dispatchEvent(){}}
const ctx=vm.createContext({window:w,document:w,setTimeout(){},clearTimeout(){},CustomEvent,TextEncoder,Date:class extends Date{
  constructor(...args){super(...(args.length?args:[now]))}
  static now(){return now}
}})
for(const name of ['identity','destinations','selection','season','data'])
 vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src/'+name+'.js'),'utf8'),ctx)
const {db,destinations:d}=w
const episode=id=>db.all.find(e=>e.id===id)
const apple='apple',party='the-office-2-10',family='modern-family-3-10'
function get(id,services=[],part=1){
 const e=episode(id)
 return d.resolve(e,db.baseLinks(e),services,part)
}
test('all legacy URLs retained and each public target bound to reviewed story and part',()=>{
 let exact=0,sub=0,parts=0
 for(const ep of db.all){
  const first=get(ep.id)
  for(const old of db.baseLinks(ep))assert(first.some(r=>r.url===old.url),ep.id+' '+old.url)
  if(first[0].level===1)exact++
  if(first[0].access==='subscription'&&first[0].level===1)sub++
  for(let part=1;part<=ep.n;part++){
   const links=get(ep.id,[],part)
   assert.equal(links.at(-1).provider,'justwatch')
   assert.equal(new Set(links.map(l=>l.url)).size,links.length)
   assert(!links.some(l=>/play now|included|watch free/i.test(l.label)))
   parts++
   for(const route of links.slice(0,-1)){
    assert.equal(route.verified,true)
    const row=ledger.records.find(r=>r.id===ep.id&&r.status==='verified'&&(r.part||1)===part&&r.url===route.url)
    assert(row&&row.source&&row.observed)
    if(row.kind==='episode'){
     assert.equal(route.level,1)
     if(row.providerEpisode!=null){
      const display=ep.id==='seinfeld-4-12'?13:ep.id==='the-west-wing-3-9'?10:ep.e+part-1
      assert.equal(row.providerEpisode,display,ep.id+' '+row.provider)
     }
    }
   }
  }
 }
 assert.equal(exact,90);assert.equal(sub,39);assert.equal(parts,92)
})
test('provider order and strength of fallback are visible',()=>{
 assert.equal(get(family)[0].provider,'peacock')
 assert.equal(get(family,['hulu','peacock'])[0].provider,'peacock')
 const h=get(family,['hulu'])[0]
 assert.equal(h.provider,'hulu');assert.equal(h.preferred,true);assert.equal(h.level,2)
 assert.match(h.label,/collection/i)
 assert.equal(get(family,['peacock','hulu'])[0].level,1)
 assert.equal(get(party,['netflix'])[0].preferred,false)
 assert.equal(get('raymond-3-12',['paramount'])[0].kind,'episode')
 assert.equal(get('raymond-1-12',['paramount'])[0].kind,'episode')
 assert.equal(get('seinfeld-4-12',['netflix'])[0].kind,'series')
 const a=get('seinfeld-4-12',['apple'])[0]
 assert.equal(a.provider,apple);assert.equal(a.preferred,false);assert.match(a.label,/options/i)
 const guide=get('the-nanny-3-14')[0]
 assert.equal(guide.level,1);assert.equal(guide.access,'directory');assert.match(guide.label,/options/)
 assert.equal(get('monk-4-9')[0].access,'ad-supported')
 assert.equal(get('the-west-wing-3-9',['netflix'])[0].provider,'netflix')
 assert(!get('the-nanny-3-14').some(r=>r.url.includes('/us/episode/')))
 assert(!get('monk-4-9').some(r=>r.provider==='peacock'))
})
test('two complete multipart stories, part 2 never opens part 1',()=>{
 for(const id of ['the-office-3-10','the-office-7-11']){
  const first=get(id),second=get(id,[],2)
  for(const provider of ['peacock','apple']){
   const link=second.find(r=>r.provider===provider)
   assert(link&&!first.some(r=>r.url===link.url));assert.match(link.label,/Part 2/)
  }
 }
 assert.equal(get(party,[],2)[0].provider,'justwatch')
})
const ep=episode(party)
const page={...ledger.records.find(r=>r.id===party&&r.provider==='Peacock'),part:1,provider:'peacock'}
function ranked(patch={},region='US',date=now){
 return d.rank(ep,[{...page,...patch}],['peacock'],1,date,region)
}
test('withdrawn, broken, wrong market, mismatched identity, unknown URL and stale pages',()=>{
 for(const status of ['unavailable','broken','region-blocked','unverified','mismatch'])assert.equal(ranked({status}).length,0)
 for(const patch of [{id:'other'},{part:2},{provider:'other'},{url:'http://www.peacocktv.com/'},{url:'https://www.peacocktv.com.example.org/'},{kind:'signup'}])assert.equal(ranked(patch).length,0)
 assert.equal(ranked({},'CA').length,0)
 for(const route of [ranked({checkedAt:'yesterday'})[0],ranked({},'US',now+91*86400000)[0]]){
  assert.equal(route.level,6);assert(!route.verified&&!route.preferred);assert.match(route.label,/Check/)
 }
 assert.equal(ranked({kind:'providerSearch'})[0].level,4)
})
test('purchase and rental do not receive subscription priority',()=>{
 for(const [access,label] of [['purchase',/Buy/],['rental',/Rent/]]){
  const r=ranked({access})[0];assert.equal(r.preferred,false);assert.match(r.label,label)
 }
})
test('unknown custom record gets escaped US lookup, never a guessed destination',()=>{
 const title='A & B (2025) #2'
 const r=d.resolve({id:'c-a-b-1-1',show:{title}},[{url:'https://www.peacocktv.com/watch-online/tv/bogus'}],['peacock'])
 assert.equal(r.length,1);assert.equal(r[0].verified,false);assert.equal(r[0].level,5)
 assert.equal(new URL(r[0].url).searchParams.get('q'),title)
})

test('All new reviewed public targets survive generation, allowlisting and route resolution',()=>{
 const additions=db.all.filter(ep=>ep.show.collection)
 assert.equal(additions.length,43)
 for(const e of additions){
  const urls=get(e.id).slice(0,-1).map(r=>r.url)
  const rows=ledger.records.filter(r=>r.id===e.id&&r.status==='verified'&&!r.exclude)
  assert(rows.length)
  assert.deepEqual([...urls].sort(),rows.map(r=>r.url).sort(),e.id)
  assert(e.format&&e.runtime&&e.hook)
  if(!['glee','bobs-burgers'].includes(e.show.id)){
   assert.equal(e.s,null);assert.equal(e.e,null)
   assert(!/Season|Episode/.test(e.display))
  }
 }
 for(const name of ['garfield','drummer-boy','santa-claus','frosty'])
  assert.equal(get('christmas-classics-'+name)[0].provider,'paramount')
 assert.equal(get('christmas-classics-charlie-brown')[0].provider,'appletvplus')
 assert.equal(get('christmas-classics-claymation',['prime'])[0].preferred,false)
 assert.equal(get('glee-2-10',['hulu'])[0].level,3)
 assert.equal(get('doctor-who-2024',['disney'])[0].provider,'disney')
 assert.equal(get('doctor-who-2010',['appletvplus'])[0].preferred,false)
})

test('All 92 default destinations are specific to the installment, including each player and guide',()=>{
 const rows=require('../docs/playback/episodes.json').episodes.map(ep=>get(ep.id,[],ep.part)[0])
 assert.equal(rows.length,92)
 assert.equal(new Set(rows.map(row=>row.url)).size,92)
 assert(rows.every(row=>row.verified&&row.kind==='episode'))
 assert.equal(rows.filter(row=>row.access==='directory').length,1)
 for(const row of rows.slice(6,14)) assert.match(row.url,/^https:\/\/www\.paramountplus\.com\/shows\/video\//)
 for(const row of [...rows.slice(14,16),...rows.slice(17,21),...rows.slice(42,49)]){
  assert.match(row.url,/^https:\/\/app\.roku\.com\/watch\/[a-f0-9]{32}$/)
  assert.match(row.label,/player.*Ads/)
 }
 assert.equal(get('psych-2-10',['peacock'])[0].provider,'peacock')
 assert.equal(get('raymond-1-12',['prime','paramount'])[0].provider,'paramount')
 assert.match(rows[59].label,/Fandango.*ads/)
})
test('Channel subscriptions and purchases never qualify as base Prime, numbering follows the listing',()=>{
 for(const year of Array.from({length:13},(_,i)=>2005+i)){
  const routes=get('doctor-who-'+year,['prime'])
  const channel=routes.find(row=>row.provider==='amcPrime')
  assert.equal(routes[0].provider,'apple')
  assert(channel&&!channel.preferred&&channel.kind==='season')
  assert.match(channel.label,/AMC\+ via Prime · S\d+ E\d+ · Add-on/)
 }
 for(const id of ['rudolph','year-without-santa','twas-the-night','snowman']){
  const routes=get('christmas-classics-'+id,['prime'])
  assert(routes.every(row=>!row.preferred))
  assert(routes.some(row=>/Add-on|Buy on|Rent on/.test(row.label)))
 }
})

test('Prime season cards needing another channel or purchase stay out of base subscription picks',()=>{
 const extra=db.all.filter(e=>['raymond','psych'].includes(e.show.id))
 assert.equal(extra.length,11)
 for(const ep of extra){
  const route=get(ep.id,['prime']).find(row=>row.provider==='prime')
  assert(!route.preferred)
  assert.match(route.label,/Prime Video S\d+ · (Paramount\+|Peacock Premium Plus) or buy/)
 }
})

test('Lights 87–92 open the reviewed editions and keep collections separate from episodes',()=>{
 const additions=require('../docs/playback/episodes.json').episodes.slice(86)
 assert.deepEqual(additions.map(row=>[row.id,get(row.id)[0].provider]),[
  ['christmas-classics-snowdog','fandango'],['bobs-burgers-4-8','apple'],
  ['bobs-burgers-9-10','apple'],['christmas-classics-pluto-tree','disney'],
  ['christmas-classics-shaun-flight','netflix'],['christmas-classics-guardians-holiday','disney']
 ])
 for(const ep of additions){
  const item=episode(ep.id)
  assert.equal(get(ep.id)[0].kind,'episode')
  if(ep.showId==='bobs-burgers'){
   const preferred=get(ep.id,['hulu'])[0]
   assert.equal(preferred.kind,'collection')
   assert.match(preferred.label,/Hulu collection/)
   assert.equal(item.s,ep.s)
   assert.equal(item.e,ep.e)
  }
  assert.equal(item.vibes.includes('Kid-Friendly'),[86,89,90].includes(ep.bit))
 }
})
