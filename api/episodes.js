// TVmaze public data, CC BY-SA. Only send a title, never the family's history.
const holiday = /\b(?:christmas(?:time|es)?|x-?mas|yuletide|santa claus|secret santa|mistletoe|no[eë]l|festivus|hanukkah|chanukah|kwanzaa|stocking stuffers?|deck the halls|holiday (?:party|season|spirit|special|gifts?))\b/i;
const normalize = s => s.toLowerCase().replace(/&/g,'and').replace(/[^\p{L}\p{N}]/gu,'');
module.exports = async function(req,res){
  if(req.method!=='GET')return res.setHeader('Allow','GET').status(405).end();
  const q=typeof req.query.q==='string'?req.query.q.trim():'';
  if(!q||q.length>80||!normalize(q))return res.status(400).json({error:'Enter a show name.'});
  const signal=AbortSignal.timeout(8000);
  async function get(path){
    const r=await fetch('https://api.tvmaze.com/'+path,{signal,headers:{'User-Agent':'TheChristmasEpisodes/1.0'}});
    if(!r.ok)throw new Error(String(r.status));
    return r.json();
  }
  try{
    const [,name,year]=q.match(/^(.*?)(?:\s*\((\d{4})\))?$/);
    const hits=await get('search/shows?q='+encodeURIComponent(name));
    const show=hits.map(x=>x.show).filter(x=>normalize(x.name)===normalize(name)&&
      (!year||x.premiered?.startsWith(year))).sort((a,b)=>a.id-b.id)[0];
    if(!show)return res.json({title:'',episodes:[]});
    const rows=await get('shows/'+show.id+'/episodes?specials=1');
    const episodes=rows.filter(x=>x.number>0&&x.number<=60&&x.season>0&&x.season<=40&&x.name&&
      holiday.test(x.name+' '+(x.summary||'').replace(/<[^>]*>/g,' ')))
      .map(x=>({s:x.season,e:x.number,title:x.name,year:Number((x.airdate||'').slice(0,4))}));
    res.setHeader('Cache-Control','public, max-age=300, s-maxage=86400, stale-while-revalidate=3600');
    return res.json({title:show.name,episodes});
  }catch(e){return res.status(e.message==='429'?429:502).json({error:'TVmaze is temporarily unavailable.'})}
};
