// Exercise the real catalog, numbering metadata and ranked destination resolver.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require(process.env.REVIEW_JSDOM||'jsdom');

function setup(t,{activePart}={}){
  const {window:w}=new JSDOM('<div id="host"></div>',{runScripts:'outside-only',url:'https://preview.example/'});
  const calls=[],added=[];
  w.TextEncoder=TextEncoder;
  w.fetch=async url=>{calls.push(url);return {ok:true,json:async()=>({title:'',options:[]})}};
  for(const name of ['identity','destinations','selection','season','data','search']){
    w.eval(fs.readFileSync(path.join(__dirname,'../src/'+name+'.js'),'utf8'));
  }
  w.db.start(undefined,false);
  const $=s=>w.document.querySelector(s),links=()=>[...w.document.querySelectorAll('.localEpisode')];
  const cleanup=w.findShow($('#host'),{added:id=>added.push(id),
    getLink:activePart?(ep,part)=>w.db.links(ep,part??(ep.parts.length?activePart:1))[0]:undefined});
  t.after(()=>{cleanup();w.close()});
  const field=$('#findTitle');
  function type(text){
    field.value=text;field.dispatchEvent(new w.Event('input'));return links().map(a=>a.dataset.episode);
  }
  function enter(){field.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',cancelable:true}))}
  return {w,db:w.db,$,links,type,enter,calls,added,cleanup};
}

test('Lookup stays local, displays direct destinations, and separates online show search',t=>{
  const {w,db,$,type,enter,links,calls,added}=setup(t);
  const original=db.pick.id;
  assert.deepEqual(type('OFFICE: Christmas Party'),['the-office-2-10']);
  enter();
  const a=links()[0],ep=db.all.find(e=>e.id===a.dataset.episode);
  assert.equal(w.document.activeElement,a);
  assert.equal(a.href,db.links(ep)[0].url);
  assert.equal(a.querySelector('.destination').textContent,db.links(ep)[0].label);
  assert.equal(a.target,'_blank');assert.equal(a.rel,'noopener noreferrer');
  assert.equal(a.dataset.part,'1');assert.equal(db.pick.id,original);
  assert.deepEqual(type('noel'),['the-west-wing-2-10']);
  assert.deepEqual(type('NOE\u0308L'),['the-west-wing-2-10']);
  assert.equal(type('Office').length,7);
  $('.known').click();assert.deepEqual(added,['the-office']);
  assert.deepEqual(type('Frasier (1993)'),[]);
  enter();assert.equal(w.document.activeElement,$('.query [type=submit]'));
  assert.deepEqual(calls,[]);
  $('.query [type=submit]').click();
  assert.deepEqual(calls,['/api/episodes?q=Frasier%20(1993)']);
});

test('Search uses reviewed numbers and aliases within a show, with no season-wide offsets',t=>{
  const {type,links}=setup(t);
  for(const q of ['The West Wing 3x09','The West Wing S03E10','West Wing Season 3, Episode 10']){
    assert.deepEqual(type(q),['the-west-wing-3-9']);
  }
  assert.match(links()[0].textContent,/Apple TV/);
  assert.deepEqual(type('Nanny The Christmas Show'),['the-nanny-1-8']);
  assert.deepEqual(type('Festivus'),['seinfeld-9-10']);
  assert.deepEqual(type('Seinfeld S4E12'),[]);
  assert.deepEqual(type('Seinfeld S4E13'),['seinfeld-4-12']);
  assert.deepEqual(type('Psych S5E15'),[]);
  assert.deepEqual(type('Psych S5E14'),['psych-5-14']);
  assert.deepEqual(type('The Office S2E1'),[]);
  assert.deepEqual(type('The Office (2005) S2E10'),['the-office-2-10']);
  assert.deepEqual(type('The Office (2001) S2E10'),[]);
});

test('Numerical and named parts use one story key and route to the requested part',t=>{
  const {db,type,links}=setup(t,{activePart:2});
  for(const [q,id,part] of [
    ['Benihana Christmas','the-office-3-10',2],
    ['Office S3 E10','the-office-3-10',1],
    ['Office S3 E11','the-office-3-10',2],
    ['Classy Christmas Part 1','the-office-7-11',1],
    ['Classy Christmas (2)','the-office-7-11',2],
    ['The Office 7x12','the-office-7-11',2]
  ]){
    assert.deepEqual(type(q),[id]);
    const e=db.all.find(e=>e.id===id);
    assert.equal(links()[0].dataset.part,String(part));
    assert.equal(links()[0].href,db.links(e,part)[0].url);
  }
  assert.deepEqual(type('Office S3E10 Part 2'),[]);
});

test('Broad results expand in place. Custom shows, off-list episodes and remakes stay distinct',t=>{
  const {db,w,$,type,links}=setup(t);
  type('Christmas');assert.equal(links().length,8);
  $('.moreMatches').click();assert.ok(links().length>8);assert.equal(w.document.activeElement,links()[8]);
  assert.equal(db.add({title:'The Office (2001)',eps:[{s:2,e:10,title:'<img> Christmas'}]}),'');
  const custom=db.shows.at(-1);
  db.enable(custom.id,false);
  assert.deepEqual(type('The Office (2001) S2E10'),[custom.list[0].id]);
  assert.equal($('img'),null);assert.match(links()[0].textContent,/<img>/);
  assert.equal(links()[0].href,db.links(custom.list[0])[0].url);
  assert.deepEqual(type('The Office (2005) S2E10'),['the-office-2-10']);
});

test('Open search respects a preference refresh and unsubscribes on cleanup',t=>{
  const {w,type,links,db,cleanup}=setup(t);
  type('Christmas Party');
  const first=links()[0];first.focus();
  db.setServices(['peacock']);
  assert.notEqual(first,links()[0]);
  assert.equal(w.document.activeElement,links()[0]);
  assert.equal(links()[0].href,db.links(db.all.find(e=>e.id==='the-office-2-10'))[0].url);
  const last=links()[0];
  cleanup();db.setServices([]);
  assert.equal(links()[0],last);
});

test('Classics, animation formats, Christmas Day specials and Glee resolve without online search',t=>{
  const {type,calls,links}=setup(t)
  assert.deepEqual(type('Rudolph (1964)'),['christmas-classics-rudolph'])
  assert.deepEqual(type('Grinch'),['christmas-classics-grinch'])
  assert.match(links()[0].href,/peacocktv\.com\/watch-online\/movies\//)
  assert.deepEqual(type('California Raisins'),['christmas-classics-claymation'])
  assert.match(links()[0].textContent,/Rent on Prime Video/)
  for(const q of ['cartoons','Christmas cartoons','classic cartoons','Snoopy','Christmas specials']){
    assert(type(q).includes('christmas-classics-charlie-brown'),q)
  }
  assert(type('stop motion').includes('christmas-classics-rudolph'))
  assert(type('Rankin/Bass').includes('christmas-classics-frosty'))
  assert.deepEqual(type('Doctor Who (2010)'),['doctor-who-2010'])
  assert.deepEqual(type('Dr Who The Snowmen'),['doctor-who-2012'])
  assert.deepEqual(type('The End of Time Part 1'),['doctor-who-2009'])
  assert.deepEqual(type('Doctor Who (1963)'),[])
  assert.deepEqual(type('Glee S5 E8'),['glee-5-8'])
  assert.equal(type('Glee').length,4)
  assert.deepEqual(calls,[])
})

test('Snow days, holiday shorts and the Belchers resolve locally',t=>{
  const {type,calls}=setup(t)
  for(const [query,id] of [
    ["Bob's Burgers S4E8",'bobs-burgers-4-8'],
    ['Better Off Sled','bobs-burgers-9-10'],
    ['snowdog','christmas-classics-snowdog'],
    ['Pluto','christmas-classics-pluto-tree'],
    ['Shaun the Sheep','christmas-classics-shaun-flight'],
    ['Guardians of the Galaxy','christmas-classics-guardians-holiday']
  ])assert.deepEqual(type(query),[id])
  assert.deepEqual(calls,[])
})
