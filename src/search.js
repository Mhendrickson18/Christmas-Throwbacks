// Shared by the portable page and the Vercel handler. TVmaze titles, numbers
// and dates are filtered and reformatted under CC BY-SA 4.0.
(() => {
'use strict';
const holiday=/\b(?:christmas(?:time|es)?|x[- ]?mas|yuletide|santa claus|secret santa|mistletoe|no[eë]l|festivus|hanukkah|chanukah|kwanzaa|stocking stuffers?|deck the halls|holiday (?:party|season|spirit|special|gifts?))\b/i;
const normal=s=>s.normalize('NFC').toLowerCase().replace(/&/g,'and').replace(/[^\p{L}\p{N}]/gu,'');
const clean=(s,max)=>typeof s==='string'&&s.length<=max&&!/[\u0000-\u001f\u007f-\u009f\u2028\u2029<>]/u.test(s)?s.trim().replace(/\s+/g,' '):'';
const number=(v,max)=>Number.isInteger(v)&&v>=1&&v<=max;
const dateYear=value=>typeof value==='string'&&/^(19\d{2}|20\d{2}|2100)(?:-|$)/.test(value)?+value.slice(0,4):0;
function query(q,id){
  const title=clean(q,80);
  if(!title||id!==undefined&&(typeof id!=='string'||!/^\d{1,9}$/.test(id)||+id<1))return null;
  const [,name,year]=title.match(/^(.*?)(?:\s*\((\d{4})\))?$/);
  if(!normal(name))return null;
  try{encodeURIComponent(name)}catch{return null}
  return {name,year:+year||0,id:+id||0};
}
function candidates(rows,{name,year}){
  if(!Array.isArray(rows))throw Error('Invalid results');
  const byId=new Map();
  for(const hit of rows){
    const show=hit?.show,title=clean(show?.name,80);
    if(!title||!number(show.id,999999999)||byId.has(show.id))continue;
    const service=show.network||show.webChannel;
    byId.set(show.id,{title,id:show.id,year:dateYear(show.premiered),
      network:clean(service?.name,80),country:clean(service?.country?.code,3),language:clean(show.language,40),
      score:Number.isFinite(hit.score)?hit.score:0});
  }
  const sorted=[...byId.values()].sort((a,b)=>b.score-a.score||a.id-b.id);
  const exact=sorted.filter(v=>normal(v.title)===normal(name));
  const matches=year?exact.filter(v=>v.year===year):exact;
  const options=matches.length?matches:exact.length?exact:sorted;
  return {options,exact:!!matches.length,ambiguous:exact.length>1};
}
function episodes(rows){
  if(!Array.isArray(rows))throw Error('Invalid episodes');
  const seen=new Set(),out=[];
  let skipped=0;
  for(const row of rows){
    const summary=typeof row?.summary==='string'?row.summary.replace(/<[^>]*>/g,' '):'';
    if(!holiday.test((typeof row?.name==='string'?row.name:'')+' '+summary))continue;
    const s=row.season,e=row.number,title=clean(row.name,90),id=s+'-'+e;
    if(!number(s,40)||!number(e,60)||!title||seen.has(id)){skipped++;continue}
    seen.add(id);out.push({s,e,title,year:dateYear(row.airdate)});
  }
  return {episodes:out,skipped};
}
async function lookup(input,get){
  const result=candidates(await get('search/shows?q='+encodeURIComponent(input.name)),input);
  const {options}=result;
  const match=input.id?options.find(v=>v.id===input.id):result.exact&&options.length===1?options[0]:null;
  if(!match)return {title:'',episodes:[],...result};
  const list=episodes(await get('shows/'+match.id+'/episodes?specials=1'));
  return {title:match.title,show:match,...result,...list};
}
const sameTitle=(a,b)=>a.trim().replace(/\s+/g,' ').normalize('NFC').toLowerCase()===b.trim().replace(/\s+/g,' ').normalize('NFC').toLowerCase();
if(typeof module!=='undefined'&&module.exports){
  module.exports={query,candidates,episodes,lookup};return;
}
async function request(title,choice,signal){
  const id=choice?String(choice.id):undefined,input=query(title,id);
  if(!input)throw Error('invalid');
  const get=async path=>{
    const res=await fetch(path,{signal,credentials:path.startsWith('/api/episodes?')?'same-origin':'omit',referrerPolicy:'no-referrer'});
    if(!res.ok)throw Error(String(res.status));
    return res.json();
  };
  // Private static previews and local files have no serverless route.
  if(location.protocol==='https:'){
    try{
      return await get('/api/episodes?q='+encodeURIComponent(title)+(id?'&id='+id:''));
    }catch(error){
      // A static host may send a 404 page or the HTML app shell as a 200.
      // Respect throttling and upstream outages instead of repeating requests.
      if(error.message!=='404'&&!(error instanceof SyntaxError))throw error;
    }
  }
  const tv=path=>get('https://api.tvmaze.com/'+path);
  if(choice)return {title:choice.title,show:choice,...episodes(await tv('shows/'+choice.id+'/episodes?specials=1'))};
  return lookup(input,tv);
}
function node(tag,text,cls){
  const el=document.createElement(tag);el.textContent=text;
  if(cls)el.className=cls;
  return el;
}
function button(text,action,cls){
  const btn=node('button',text,cls);
  btn.type='button';btn.addEventListener('click',action);return btn;
}
const onShelf=title=>window.db.shows.find(s=>sameTitle(s.title,title));
function matchLine(show){
  return [show.year||'Year unknown',show.network,show.country,show.language].filter(Boolean).join(' · ');
}
// Local folding and numbering must not change TVmaze's remake matching rules.
const fold=value=>normal(value.normalize('NFD').replace(/\p{M}/gu,''));
const localLimit=8;
function collectionMatches(value){
  const shows=[],episodes=[];
  const number=value.match(/\bs(?:eason)?\s*(\d{1,2})\s*[,.-]?\s*e(?:p(?:isode)?)?\.?\s*(\d{1,2})\b/i)
    ||value.match(/\b(\d{1,2})\s*x\s*(\d{1,2})\b/i);
  const year=value.match(/\(((?:19|20)\d{2})\)/);
  const requested=value.match(/\b(?:part|pt)\.?\s*([12])\b/i)||value.match(/\(([12])\)/);
  let text=value;
  for(const token of [number,year,requested])if(token)text=text.replace(token[0],' ');
  const query=fold(text),words=text.split(/\s+/).map(fold).filter(Boolean);
  if(!query&&!number&&!requested)return {shows,episodes};
  const numbered=row=>row.s===+number[1]&&row.e===+number[2];
  for(const show of window.db.shows){
    const runMatches=!year||window.db.matchShow(show.title.replace(/\s*\(\d{4}\)$/,''),+year[1])?.id===show.id;
    const series=fold(show.title);
    if(runMatches&&!number&&!requested&&series.includes(query))shows.push(show);
    for(const ep of show.list){
      if(!runMatches&&(!show.collection||ep.year!==+year[1]))continue;
      const aliases=ep.aliases||[],parts=ep.parts||[];
      const part=(number||requested)&&parts.find(p=>(!number||numbered(p))&&(!requested||p.part===+requested[1]));
      if(requested&&!part&&!fold(ep.title).includes(fold(requested[0]))&&
         !fold(ep.title).endsWith(+requested[1]===1?'partone':'parttwo'))continue;
      if(number&&!part&&!numbered(ep.numbering||ep)&&!aliases.some(numbered))continue;
      const titles=[ep.title,...aliases.map(a=>a.title),...parts.map(p=>p.title)].filter(Boolean).map(fold);
      if(show.collection){
        titles.push(...[ep.format,...ep.tags,String(ep.year)].map(fold));
        if(ep.kind==='special')titles.push('specials');
        if(ep.format==='Cartoon'||ep.format==='CG animation')titles.push('cartoons');
      }
      if(ep.classification==='festivus')titles.push('festivus');
      if(!titles.some(title=>(series+title).includes(query))&&!words.every(w=>series.includes(w)||titles.some(title=>title.includes(w))))continue;
      episodes.push({ep,part:part?.part,exact:titles.includes(query)});
    }
  }
  episodes.sort((a,b)=>Number(b.exact)-Number(a.exact));
  return {shows,episodes};
}
window.findShow=function(host,{added,notify,getLink},initialTitle=''){
  host.innerHTML=`<section class="lookup">
    <form class="query" role="search">
      <label for="findTitle">Search your collection</label>
      <input id="findTitle" name="title" type="search" maxlength="180" placeholder="Rudolph, Doctor Who, The Office S2 E10" autocomplete="off" required>
      <div class="shelfmatch"></div>
      <div class="external">
        <button class="primary" type="submit">Search TVmaze</button>
        <p class="hint">To add a show, search online by show title. For a remake, try Frasier (1993).</p>
      </div>
    </form>
    <p class="feedback" role="status"></p>
    <div class="found"></div>
    <details class="manualEntry">
      <summary>Add an episode by hand</summary>
      <form class="manualForm">
        <label>Show title<input name="show" maxlength="80" required></label>
        <label>Episode title<input name="episodeTitle" maxlength="90" required></label>
        <div class="numbers">
          <label>Season<input type="number" inputmode="numeric" min="1" max="40" name="season" required></label>
          <label>Episode<input type="number" inputmode="numeric" min="1" max="60" name="episode" required></label>
          <label>Year<input type="number" inputmode="numeric" min="1900" max="2100" name="year" placeholder="Optional"></label>
        </div>
        <p role="status" class="manualNotice"></p>
        <button class="primary" type="submit">Add episode</button>
      </form>
    </details>
    <p class="credit">Online search sends your query to <a href="https://www.tvmaze.com/api" target="_blank" rel="noopener noreferrer">TVmaze</a>.
    Episode data filtered and reformatted under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>.</p>
  </section>`;
  const root=host.querySelector('.lookup'),$=s=>root.querySelector(s);
  const form=$('.query'),field=$('#findTitle'),status=$('.feedback'),matches=$('.shelfmatch'),results=$('.found');
  const details=$('.manualEntry'),manual=$('.manualForm'),notice=$('.manualNotice'),m=manual.elements;
  let controller=null,generation=0,stopped=false,activeQuery='',variations=false,manualTitle='';
  function cancel(){generation++;controller?.abort();controller=null}
  function cleanup(){stopped=true;cancel();window.removeEventListener('dbchange',refreshLocal)}
  function current(n){return !stopped&&n===generation&&host.contains(root)}
  function local(expanded=false){
    const {shows,episodes}=collectionMatches(field.value);
    matches.replaceChildren();
    if(!field.value.trim())return;
    const summary=node('p',shows.length||episodes.length?'In your collection':'No matches in your collection','kicker');
    summary.setAttribute('role','status');
    matches.append(summary);
    for(const sh of shows){
      const b=button(sh.title+(sh.custom?' · Yours':''),()=>added(sh.id),'known');
      b.dataset.show=sh.id;matches.append(b);
    }
    for(const {ep,part} of expanded?episodes:episodes.slice(0,localLimit)){
      const link=getLink?.(ep,part)||window.db.links(ep,part)[0];
      const a=node('a','','localEpisode');
      a.href=link.url;a.target='_blank';a.rel='noopener noreferrer';
      a.dataset.episode=ep.id;a.dataset.part=String(link.part||part||1);
      const info=node('span','');
      const item=ep.parts?.[Number(a.dataset.part)-1]||ep;
      const meta=[ep.show.title+(ep.show.custom?' · Yours':''),ep.display||ep.when,
        item.runtime&&item.runtime+'m',ep.n===2&&'Part '+a.dataset.part].filter(Boolean).join(' · ');
      info.append(node('strong',ep.title),node('small',meta));
      if(item.hook){
        const pills=node('span','','episodeVibes');
        for(const tag of item.vibes)pills.append(node('span',tag));
        info.append(node('span',item.hook,'episodeHook'),pills);
      }
      const note=ep.aliases?.length||ep.classification==='festivus'?ep.displayNote:'';
      if(note)info.append(node('small',note));
      const label=ep.n===2&&!/part [12]/i.test(link.label)?'Part '+a.dataset.part+' · '+link.label:link.label;
      a.append(info,node('span',label,'destination'));
      a.setAttribute('aria-label',[ep.title,meta,item.hook,item.vibes?.join(', '),note,label+' (opens in a new tab)'].filter(Boolean).join(' · '));
      matches.append(a);
    }
    if(!expanded&&episodes.length>localLimit)matches.append(button('Show all '+episodes.length+' episodes',()=>{
      local(true);matches.querySelectorAll('.localEpisode')[localLimit].focus();
    },'moreMatches'));
  }
  function refreshLocal(ev){
    if(!['preferences','refresh','enable','remove','restore','retry'].includes(ev.detail.reason))return;
    const active=document.activeElement?.closest('.localEpisode,.known,.moreMatches');
    local(matches.querySelectorAll('.localEpisode').length>localLimit);
    if(active&&!active.isConnected){
      const target=[...matches.querySelectorAll('a,button')].find(el=>el.dataset.episode===active.dataset.episode&&el.dataset.show===active.dataset.show);
      (target||field).focus({preventScroll:true});
    }
  }
  function save(title,eps,location){
    if(stopped)return;
    const error=window.db.add({title,eps});
    if(error){location.textContent=error;return}
    const show=window.db.matchShow(title,0,eps);
    if(!show){location.textContent='Check your shelf before trying again.';return}
    cleanup();
    added(show.id);
    notify?.(window.db.warning||('Added '+eps.length+(eps.length===1?' episode of ':' episodes of ')+show.title+'.'));
  }
  function prefill(name){
    if(!m.show.value||(m.show.value===manualTitle&&!m.episodeTitle.value&&!m.season.value&&!m.episode.value&&!m.year.value))m.show.value=name;
    manualTitle=name;
  }
  function offerManual(name){
    prefill(name);
    details.open=true;
  }
  function options(data){
    variations=!!data.ambiguous;
    status.textContent=data.exact?'Which version did you mean?':'No exact match. Check these titles or enter an episode by hand.';
    for(const option of data.options){
      if(!clean(option?.title,80)||!number(option.id,999999999))continue;
      const b=button('',()=>search(option),'version');
      b.append(node('strong',option.title),node('span',matchLine(option)));
      results.append(b);
    }
    if(!results.childElementCount){status.textContent='No shows found. Try another title or add an episode by hand.';offerManual(activeQuery)}
  }
  function list(data,choice){
    const name=clean(data.title,80),show=data.show||choice||{title:name};
    if(!name||!Array.isArray(data.episodes))throw Error('Invalid results');
    const matched=window.db.matchShow(name,show.year,data.episodes);
    const dateTitle=show.year&&(variations||data.ambiguous||query(activeQuery)?.year||onShelf(name));
    const title=matched?.title||(dateTitle?name+' ('+show.year+')':name);
    if(title.length>80){status.textContent='That show title needs a shorter name. Add the episode by hand.';offerManual(name);return}
    prefill(title);
    if(choice)results.append(button('‹ Choose another version',()=>search(null),'versionsBack'));
    results.append(node('h3',title));
    if(show.network||show.year)results.append(node('p',matchLine(show),'hint'));
    const known=onShelf(title);
    if(known){
      results.append(button('Open '+known.title,()=>added(known.id),'known'));
      if(!known.custom){status.textContent='Already in your collection.';return}
    }
    const reason=data.skipped?' Some matches had missing, repeated or unsupported titles or numbers. Only seasons 1–40 and episodes 1–60 can be added.':'';
    const entries=data.episodes.filter(e=>number(e?.s,40)&&number(e.e,60)&&clean(e.title,90));
    if(!entries.length){
      status.textContent='No numbered Christmas episodes found for '+name+'.'+reason;offerManual(title);return;
    }
    const choices=node('fieldset',''),boxes=[];
    choices.append(node('legend','Choose episodes to add'));
    for(const ep of entries){
      const label=node('label','','choice'),box=document.createElement('input'),copy=node('span','');
      box.type='checkbox';
      box.disabled=!!known?.list.some(e=>e.s===ep.s&&e.e===ep.e);
      const year=number(ep.year,2100)&&ep.year>=1900?ep.year:0;
      copy.append(node('strong',ep.title),node('small','Season '+ep.s+' · Episode '+ep.e+' · '+(year||'Year unknown')+(box.disabled?' · On shelf':'')));
      label.append(box,copy);choices.append(label);
      boxes.push({box,ep:{title:ep.title,s:ep.s,e:ep.e,year}});
    }
    const message=node('p','','selectionMessage');message.setAttribute('role','status');
    const max=16-(known?.list.length||0);
    if(!max){status.textContent='This show already has 16 episodes.';return}
    const select=()=>boxes.filter(item=>item.box.checked).map(item=>item.ep);
    const submit=button('Add selected episodes',()=>save(title,select(),message),'primary');
    const update=()=>{
      const count=select().length;submit.disabled=!count||count>max;
      message.textContent=count>max?'Choose up to '+max+' more episodes for this show.':count?count+' selected':'';
    };
    choices.addEventListener('change',update);update();
    status.textContent=(boxes.every(x=>x.box.disabled)?'These episodes are already on your shelf.':'Possible holiday matches. Check the titles before adding.')+reason;
    results.append(choices,message,submit);
  }
  async function search(choice){
    cancel();results.replaceChildren();
    if(!choice){activeQuery=field.value.trim();variations=false}
    if(!query(activeQuery)){status.textContent='Enter a show title of up to 80 characters.';field.focus();return}
    const n=generation;
    status.textContent=choice?'Looking for Christmas episodes…':'Looking for shows…';
    const abort=controller=new AbortController(),timer=setTimeout(()=>abort.abort(),8000);
    try{
      const data=await request(activeQuery,choice,abort.signal);
      if(!current(n))return;
      if(abort.signal.aborted)throw Error('timeout');
      status.textContent='';
      if(!data?.title&&Array.isArray(data?.options))options(data);
      else if(data?.title===''&&Array.isArray(data.episodes))options({options:[]});
      else list(data,choice);
      if(choice&&results.firstElementChild?.tagName==='BUTTON')results.firstElementChild.focus();
    }catch(err){
      if(!current(n))return;
      results.replaceChildren();
      status.textContent=err.message==='429'?'TVmaze is busy. Wait a few seconds, then try again.':'Search is unavailable. Try again or add an episode by hand.';
      offerManual(activeQuery);
    }finally{clearTimeout(timer)}
  }
  field.addEventListener('input',()=>{
    cancel();local();status.textContent='';results.replaceChildren();
    if(m.show.value===manualTitle&&!m.episodeTitle.value&&!m.season.value&&!m.episode.value&&!m.year.value)m.show.value='';
    manualTitle='';
  });
  // Enter goes to the first local result. Only the explicit online action sends a query.
  field.addEventListener('keydown',ev=>{
    if(ev.key!=='Enter'||ev.isComposing)return;
    ev.preventDefault();
    (matches.querySelector('button,a')||form.querySelector('[type=submit]')).focus();
  });
  window.addEventListener('dbchange',refreshLocal);
  form.addEventListener('submit',e=>{e.preventDefault();search(null)});
  details.addEventListener('toggle',()=>{if(details.open)prefill(manualTitle||field.value.trim())});
  manual.addEventListener('submit',e=>{
    e.preventDefault();cancel();
    save(m.show.value,[{s:+m.season.value,e:+m.episode.value,title:m.episodeTitle.value,year:+m.year.value}],notice);
  });
  field.value=initialTitle;local();field.focus();
  return cleanup;
};
})();
