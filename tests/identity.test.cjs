// Run with node --test tests/identity.test.cjs. No network or user storage.
'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const {episodes}=require('../src/search.js');
const fixtures=require('./fixtures/identity.json');
const code=name=>fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8');
const window={};
vm.runInNewContext(code('identity'),{window});
const {review,decorate}=window.episodeIdentity;

for(const fixture of fixtures.cases){
  test('Numbered search and independent review – '+fixture.case,()=>{
    const {rows,showId,numberedMatches,reviewedClasses}=fixture;
    assert.equal(episodes(rows).episodes.length,numberedMatches);
    const r=review(showId,rows);
    assert.deepEqual(Array.from(r.candidates,e=>e.classification),reviewedClasses);
    assert.equal(r.excluded.length,showId===1072?1:0);
    assert.equal(r.unreviewed,showId===null?1:0);
    if(showId===1119 && rows[0].id===103584) assert.equal(r.candidates[0].kind,'animated_episode');
    if(showId===517){
      const [movie]=r.candidates;
      assert.equal(movie.kind,'movie');
      assert.equal(movie.e,null);
      assert.equal(movie.targetShowId,'psych');
      assert.equal(movie.tvmazeId,1327417);
    }
  });
}

test('UK specials stay distinct, even reversed or repeated. US run cannot absorb them',()=>{
  const {rows}=fixtures.cases[0];
  const {candidates}=review(1292,[rows[1],rows[0],rows[1]]);
  assert.equal(new Set(candidates.map(e=>e.storyId)).size,1);
  assert.deepEqual(Array.from(candidates,e=>[e.tvmazeId,e.part,e.s,e.e,e.targetShowId]),
    [[110286,2,2,null,null],[110285,1,2,null,null]]);
  assert.equal(review(526,rows).candidates.length,0);
  assert.equal(review(1292,[rows[1]]).candidates[0].part,2);
  for(const edit of [{id:null},{id:'110285'},{id:110286},{name:'Other'},{number:0},{season:1},{airdate:'2003-12-27'}]){
    assert.equal(review(1292,[{...rows[0],...edit}]).unreviewed,1);
  }
  const special=decorate({...candidates[0],show:{id:'office-uk'},id:'uk',year:2003});
  assert.equal(special.display,'Season 2 · Special · 2003');
  assert.doesNotMatch(special.when,/null|undefined|episode/i);
});

test('Editorial review distinguishes nonfiction, minisodes and winter settings',()=>{
  const carol={id:102314,name:"Blackadder's Christmas Carol",season:3,number:null,airdate:'1988-12-23'};
  const [documentary]=fixtures.cases.find(f=>f.showId===1072).rows;
  const r=review(1072,[carol,documentary]);
  assert.equal(r.candidates[0].kind,'special');
  assert.equal(r.excluded[0].classification,'exclude_nonfiction');
  assert.equal(review(1072,[{...documentary,number:7}]).candidates.length,0);
  assert.equal(review(2094,[{id:165800,name:'Christmas Trees',season:2,number:null,airdate:'1982-12-27'}]).candidates[0].kind,'minisode');
  assert.equal(review(80,[{id:995845,name:'Snow Ball',season:8,number:9,airdate:'2016-12-14'}]).candidates[0].classification,'winter');
});

function shelf(){
  const mem=new Map(), noop=()=>{};
  const w=vm.createContext({CustomEvent,URL,TextEncoder,setTimeout:noop,clearTimeout:noop,
    addEventListener:noop,dispatchEvent:noop,document:{addEventListener:noop},
    localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)}});
  w.window=w;
  for(const name of ['identity','destinations','selection','season','data'])vm.runInContext(code(name),w);
  return w.db;
}
test('Old backup restores exact keys, undated marks, disabled and custom shows, music and bingo',()=>{
  const db=shelf(), k=name=>'xmas-episodes-'+name+'-v1';
  const today=new Date(), date=[today.getFullYear(),today.getMonth()+1,today.getDate()].join('-');
  const records={
    [k('custom')]:[{id:'c-office-uk',title:'The Office (2001)',motif:'bell',hue:'#061442',
      eps:[{s:1,e:1,title:'My own episode',year:2001,line:'Memory',pair:'Tea'}]}],
    [k('off')]:['coach'],[k('sound')]:false,
    [k('watched')]:['seinfeld-4-12','the-office-3-10','the-office-7-11','c-office-uk-1-1','retired-1'],
    [k('tonight')]:{id:'seinfeld-4-12',date},
    [k('bingo')]:{c:Array.from({length:16},(_,i)=>i),m:[0,1],won:false}
  };
  const text=JSON.stringify({version:1,records});
  assert.equal(db.inspectBackup(text).watched,6);
  assert.equal(db.restore(text),'');
  assert.deepEqual(JSON.parse(db.backup()),{version:1,records});
  assert.equal(db.shows.length,13);
  assert.equal(db.pick.id,'seinfeld-4-12');
  assert.equal(db.pick.e,12);
  assert.equal(db.pick.numbering.e,13);
  assert.equal(db.pick.display,'Season 4 · Episode 13 · 1992');
  assert.equal(db.pick.when,'Season 4, episode 13, 1992');
  assert.equal(db.pick.tvmazeId,48119);
  assert.ok(db.watched(db.pick.id));
  assert.throws(()=>{db.pick.id='seinfeld-4-13'},TypeError);
  assert.equal(db.watched('seinfeld-4-13'),false);
  assert.equal(db.all.find(e=>e.id==='c-office-uk-1-1').tvmazeShowId,null);
  assert.ok(db.watched('c-office-uk-1-1'));
  assert.equal(db.watched('the-office-3-11'),false);
  assert.ok(db.mark('the-office-3-10',false));
  assert.equal(db.inspectBackup(db.backup()).watched,4);
});

test('One pick per Office story, explicit verified parts, provider aliases remain local',()=>{
  const db=shelf(), find=id=>db.all.find(e=>e.id===id);
  assert.equal(db.shows.length,12);
  assert.equal(db.all.length,84);
  assert.equal(db.all.reduce((n,e)=>n+e.n,0),86);
  for(const [id,season,nums,ids] of [
    ['the-office-3-10',3,[10,11],[47677,47678]],
    ['the-office-7-11',7,[11,12],[47776,47777]]
  ]){
    const ep=find(id);
    assert.equal(ep.parts.length,ep.n);
    assert.deepEqual(Array.from(ep.parts,p=>p.tvmazeId),ids);
    assert.deepEqual(Array.from(ep.parts,p=>p.e),nums);
    assert.ok(ep.parts.every((p,i)=>p.storyId===id && p.part===i+1 && p.showId===526 && p.s===season));
    assert.ok(Object.isFrozen(ep.parts[0]));
    assert.match(ep.display,new RegExp('Episodes '+nums.join(' & ')));
    assert.equal(db.all.filter(e=>e.id===id).length,1);
  }
  const bartlet=find('the-west-wing-3-9'), nanny=find('the-nanny-1-8');
  assert.equal(bartlet.tvmazeId,47334);
  assert.equal(bartlet.numbering.e,9);
  assert.deepEqual({...bartlet.aliases[0]},{s:3,e:10,title:'Bartlet for America',source:'Apple TV'});
  assert.equal(find('the-west-wing-3-10'),undefined);
  assert.equal(nanny.tvmazeId,103530);
  assert.equal(nanny.title,'Christmas Episode');
  assert.equal(nanny.aliases[0].title,'The Christmas Show');
  assert.equal(find('psych-5-14').aliases.length,0);
  assert.equal(find('psych-movie-2017'),undefined);
  assert.equal(find('seinfeld-9-10').classification,'festivus');
});
