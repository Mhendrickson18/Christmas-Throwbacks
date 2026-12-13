// Run with node --test tests/search.test.cjs and jsdom installed (or REVIEW_JSDOM set).
// All network responses are deterministic fixtures. No TVmaze requests are made.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {query,candidates,episodes,lookup}=require('../src/search.js');
const endpoint=require('../api/episodes.js');
const {JSDOM}=require(process.env.REVIEW_JSDOM||'jsdom');
const hit=(name,id,year,score=1)=>({show:{name,id,premiered:year+'-09-17',language:'English',network:{name:'Sample',country:{code:'US'}}},score});
const ep=(name,number=1,season=2,summary='')=>({name,number,season,summary,airdate:'1999-12-12'});
const shows=[hit('Frasier',1,1993),hit('Frasier',2,2023,.9),hit('A different Frasier',3,2022,2)];
const rows=[ep('Merry Christmas',1),ep('Another day',2),ep('Cold',3,2,'<p>Secret Santa</p>'),ep('Xmas',null),ep('Noël',4)];
const response=data=>({ok:true,json:async()=>data});
const next=()=>new Promise(resolve=>setImmediate(resolve));
async function invoke(method,q,fetcher=async()=>{throw Error('Offline')},id){
  const res={code:200,headers:{},status(code){this.code=code;return this},setHeader(k,v){this.headers[k]=v;return this},end(){},json(data){this.body=data}};
  const previous=global.fetch;
  try{global.fetch=fetcher;await endpoint({query:{q,id},method},res)}finally{global.fetch=previous}
  return res;
}
test('GET-only endpoint rejects unsupported query shapes and embedded line breaks before calling upstream',async()=>{
  const invalid=[undefined,null,[],['a'],{},42,'....','', '   ','a'.repeat(81),'H\nI','a\rb','a\u0000','a\u2028b','(1993)','<img>'];
  let fetched=false;
  for(const q of invalid)assert.equal((await invoke('GET',q,async()=>{fetched=true})).code,400);
  assert.equal(fetched,false);
  assert.equal((await invoke('GET','Query',undefined,'../123')).code,400);
  const post=await invoke('POST','Query');assert.equal(post.code,405);assert.equal(post.headers.Allow,'GET');
});
test('Remakes require disambiguation. An explicit year wins. Normalization, score then ID rank equivalent candidates',async()=>{
  const r=candidates(shows,query('Frasier'));assert.deepEqual(r.options.map(s=>s.id),[1,2]);assert.equal(r.ambiguous,true);
  const year=candidates(shows,query('Frasier (2023)'));assert.equal(year.options[0].id,2);assert.equal(year.options.length,1);
  assert.equal(candidates(shows,query('Frasier (1968)')).exact,false);
  const other=candidates([hit('Me and You',6,1990,.3),hit('Me & You',9,2000,.4),hit('Me and You',4,1990,.4)],query('Me & You'));
  assert.deepEqual(other.options.map(s=>s.id),[4,9,6]);
  const noAuto=await lookup(query('Frasier'),async()=>shows);
  assert.equal(noAuto.title,'');assert.deepEqual(noAuto.episodes,[]);
});
test('Provider only receives a title or validated show ID. Shared timeout, exact query encoding and specials',async()=>{
  const calls=[],get=async (url,{signal})=>{calls.push([url,signal]);return response(calls.length===1?[hit('Me & You',4,2000)]:rows)};
  const reply=await invoke('GET','Me & You (2000)',get);
  assert.equal(reply.code,200);assert.equal(reply.body.title,'Me & You');
  assert.deepEqual(calls.map(x=>x[0]),['https://api.tvmaze.com/search/shows?q=Me%20%26%20You','https://api.tvmaze.com/shows/4/episodes?specials=1']);
  assert.equal(calls[1][1],calls[0][1]);assert.equal(reply.body.episodes.length,3);
  const ignored=await invoke('GET','Frasier',async()=>response(shows),'35');
  assert.equal(ignored.body.title,'');
});
test('Holiday filtering, missing year, bounds, duplicate numbered records, unnumbered, malformed and hostile titles',()=>{
  const result=episodes([...rows,ep('Christmas',61),ep('Christmas',1,41),ep('Christmas',1,2),ep('Christmas<img>',5),ep('Santa Barbara',6),{...ep('Festivus',7),airdate:null}]);
  assert.deepEqual(result.episodes.map(e=>e.e),[1,3,4,7]);assert.equal(result.skipped,5);
  assert.equal(result.episodes.at(-1).year,0);
  assert.throws(()=>episodes({}));assert.throws(()=>candidates(null,query('abc')));
});
test('No results, offline, malformed replies and rate-limit responses are distinct',async()=>{
  assert.deepEqual((await invoke('GET','xyz',async()=>response([]))).body.episodes,[]);
  assert.equal((await invoke('GET','xyz')).code,502);
  assert.equal((await invoke('GET','xyz',async()=>response(null))).code,502);
  assert.equal((await invoke('GET','xyz',async()=>({ok:false,status:429}))).code,429);
});
const source=name=>fs.readFileSync(path.resolve(__dirname,'../src/'+name+'.js'),'utf8');
function ui(t,fetch,url='http://localhost/'){
  const dom=new JSDOM('<div id="host"></div>',{url,runScripts:'outside-only'});
  const w=dom.window;w.fetch=fetch;w.TextEncoder=TextEncoder;
  const added=[],notices=[];
  for(const name of ['identity','destinations','selection','season','data','search'])w.eval(source(name));
  const $=s=>w.document.querySelector(s),$$=s=>[...w.document.querySelectorAll(s)];
  const cleanup=w.findShow($('#host'),{added:id=>added.push(id),notify:x=>notices.push(x)});
  t.after(()=>{cleanup();w.close()});
  function send(value){
    const el=$('#findTitle');el.value=value;el.dispatchEvent(new w.Event('input'));
    $('.query').dispatchEvent(new w.Event('submit',{cancelable:true}));
  }
  const manual=(name,text,e=1)=>{
    const els=$('.manualForm').elements;els.show.value=name;els.episodeTitle.value=text;
    els.season.value=1;els.episode.value=e;
    $('.manualForm').dispatchEvent(new w.Event('submit',{cancelable:true}));
  };
  return {w,$,$$,added,notices,send,manual,cleanup};
}
test('Static CORS UI lets user choose a remake and select exactly one holiday row. No automatic add',async t=>{
  const calls=[];
  const {w,$,$$,added,send}=ui(t,async(path,options)=>{calls.push({path,options});return response(path.includes('search/')?shows:rows)});
  send('Frasier');await next();
  assert.equal($$('.version').length,2);assert.equal(added.length,0);
  $$('.version')[1].click();await next();
  assert.equal($('.found h3').textContent,'Frasier (2023)');
  assert.equal($$('.choice').length,3);assert.equal($('.found .primary').disabled,true);
  $$('.choice input')[1].click();$('.found .primary').click();
  assert.equal(w.db.shows.at(-1).list[0].title,'Cold');assert.equal(w.db.shows.at(-1).count,1);
  assert.equal(added[0],'c-frasier-2023');assert.equal(calls[1].path,'https://api.tvmaze.com/shows/2/episodes?specials=1');
  assert(calls.every(c=>c.options.credentials==='omit'&&c.options.referrerPolicy==='no-referrer'));
});
test('Manual form remains usable offline. Existing built-in shortcut, duplicate detection, append and inert text',async t=>{
  const {w,$,send,manual,added}=ui(t,async()=>{throw Error('Network')});
  send('The Office');await next();assert.equal($('.known').textContent,'The Office');
  assert($('.manualEntry').open);manual('The Office','Unlisted');assert($('.manualNotice').textContent.includes('already'));
  assert.equal(added.length,0);
  w.db.add({title:'Saved',eps:[{s:1,e:1,title:'First'}]});
  manual('Saved','Duplicate');assert.equal(added.length,0);
  manual('Saved','<img onerror=alert()>',2);assert.equal(added.length,1);
  assert.equal(w.db.shows.at(-1).list.length,2);assert.equal($('img'),null);
});
test('Late arrivals and dialog cleanup do not override a newer search, even if a provider ignores abort',async t=>{
  let release;const slow=new Promise(r=>release=r);
  const {$,send,cleanup}=ui(t,async path=>path.includes('Slow')?slow:response(shows));
  send('Slow');send('Frasier');await next();
  const prior=$('.found').textContent;assert(prior.includes('1993'));
  release(response([]));await next();assert.equal($('.found').textContent,prior);
  send('Frasier');cleanup();await next();assert.equal($('.found').textContent,'');
});
test('17 selected entries require an explicit reduction. Missing data and hostile payloads do not become markup',async t=>{
  const many=Array.from({length:17},(_,i)=>ep('Christmas '+i,i+1));
  const {w,$,$$,send}=ui(t,async path=>response(path.includes('search/')?[hit('Show',1,2001)]:[...many,ep('Christmas<script>',18)]));
  send('Show');await next();assert.equal($$('.choice').length,17);assert.equal($('script'),null);
  $$('.choice input').forEach(input=>input.click());assert($('.found .primary').disabled);assert.equal(w.db.shows.length,12);
  $('.choice input').click();$('.found .primary').click();assert.equal(w.db.shows.at(-1).count,16);
});
test('HTTPS uses same-origin endpoint. HTTP 429 and empty results leave manual entry available',async t=>{
  const paths=[];
  const {$,send}=ui(t,async path=>{paths.push(path);return paths.length===1?{ok:false,status:429}:response({title:'',episodes:[]})},'https://app.example/');
  send('Me & You');await next();assert.equal(paths[0],'/api/episodes?q=Me%20%26%20You');
  assert($('.manualEntry').open);assert.match($('.feedback').textContent,/busy/);
  send('Unknown');await next();assert.match($('.feedback').textContent,/No shows/);
});
test('Same-run Office stays on the shelf while the 2001 remake can be chosen. Manual aliases are blocked too',async t=>{
  const hits=[hit('The Office',123,2005),hit('The Office',321,2001)];
  const {w,$,$$,send}=ui(t,async path=>response(path.includes('search/')?hits:[{...ep('Christmas Party',10),airdate:'2005-12-06'}]));
  send('The Office');await next();$$('.version')[0].click();await next();
  assert.match($('.feedback').textContent,/Already/);assert.equal($('.found .primary'),null);
  assert(w.db.add({title:'The Office (2005)',eps:[{s:2,e:10,title:'Christmas Party'}]}));
  send('The Office (2001)');await next();
  assert.equal($('.found h3').textContent,'The Office (2001)');$('.choice input').click();$('.found .primary').click();
  assert.equal(w.db.shows.length,13);
});
test('Static HTTPS with missing server route falls back to direct CORS. Existing yearless custom episode is detected',async t=>{
  const {w,$,send}=ui(t,async (path,options)=>{assert.equal(options.credentials,path.startsWith('/')?'same-origin':'omit');return path.startsWith('/')?{ok:false,status:404}:response(path.includes('search/')?[hit('Show',1,1995)]:[ep('Christmas')])},'https://static.example/');
  w.db.add({title:'Show',eps:[{s:2,e:1,title:'Christmas',year:1999}]});
  send('Show (1995)');await next();assert.equal($('.found h3').textContent,'Show');
  assert($('.choice input').disabled);assert.equal(w.db.shows.length,13);
});

test('Protected HTTPS preview uses its own session for both search and episode selection',async t=>{
  const calls=[];
  const {send,$$}=ui(t,async(path,options)=>{
    calls.push([path,options.credentials]);
    return options.credentials==='same-origin'
      ? response(path.includes('&id=') ? {title:'Frasier',episodes:[{s:1,e:10,title:'Reindeer Games',year:2023}]} : {title:'',options:[{title:'Frasier',year:2023,id:53775}],ambiguous:true,exact:true})
      : {ok:false,status:401};
  },'https://preview.example/');
  send('Frasier');await next();
  assert.equal($$('.version').length,1);
  $$('.version')[0].click();await next();
  assert.deepEqual(calls,[['/api/episodes?q=Frasier','same-origin'],['/api/episodes?q=Frasier&id=53775','same-origin']]);
  assert.equal($$('.choice').length,1);
});
