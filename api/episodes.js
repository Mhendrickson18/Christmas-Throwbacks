// Vercel GET /api/episodes?q=Frasier%20(1993). Use id only after showing
// alternatives. No user history or custom list is sent to TVmaze.
const {query,lookup}=require('../src/search.js');
module.exports=async function episodes(req,res){
  if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).end()}
  const input=query(req.query?.q,req.query?.id);
  if(!input)return res.status(400).json({error:'Enter a valid show name.'});
  const signal=AbortSignal.timeout(8000);
  async function get(path){
    const r=await fetch('https://api.tvmaze.com/'+path,{signal,headers:{'User-Agent':'ChristmasThrowbacks/2.0'}});
    if(!r.ok)throw Error(String(r.status));
    return r.json();
  }
  try{
    const result=await lookup(input,get);
    res.setHeader('Cache-Control','public, max-age=300, s-maxage=86400, stale-while-revalidate=3600');
    return res.json(result);
  }catch(err){
    return res.status(err.message==='429'?429:502).json({error:'TVmaze is temporarily unavailable.'});
  }
};
