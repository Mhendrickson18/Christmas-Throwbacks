/* Order only the remaining offers. Rendering and Previous do not call the draw. */
(() => {
'use strict';
function recommend({rows,current,previous,offered,watched,favorites,link,random,affinity}){
  const seen=new Set(offered);
  if(current)seen.add(current.id);
  let pool=rows.filter(ep=>!seen.has(ep.id));
  const refill=!pool.length;
  if(refill)pool=rows.filter(ep=>ep.id!==current?.id);
  if(!pool.length)return null;

  // Finish fresh episodes before reruns, even if a favorite has been watched.
  const fresh=pool.filter(ep=>!watched.has(ep.id));
  if(fresh.length)pool=fresh;

  if(rows.length===1)return {next:pool[0],refill};
  const counts=new Map();
  const choices=pool.map(ep=>{
    const show=ep.show.id;
    counts.set(show,(counts.get(show)||0)+1);
    const route=link(ep);
    const level=route?.verified?route.level:6;
    // Soft preferences only. Filters and pass membership are handled above.
    let score=level===1?(route.access==='subscription'?1.2:1):level<=3 ? .8 : .5;
    if(route?.preferred&&level<=3)score*=5;
    if(favorites.has(show))score*=2;
    if(show===current?.show.id)score*=show===previous?.show.id ? .04 : .38;
    if(refill&&(ep.id===offered.at(-2)||ep.id===previous?.id))score*=.1;
    const boost=affinity?.(ep);
    if(Number.isFinite(boost)&&boost>0)score*=boost;
    return {ep,score};
  });
  // Stable order also gives callers without a random source a predictable pick.
  const opening=choice=>!current&&choice.ep.id==='the-office-2-10'?1:0;
  choices.sort((a,b)=>b.score-a.score||opening(b)-opening(a));
  if(!random){
    const best=choices[0];
    const opener=choices.find(c=>c.score===best.score&&c.ep.id==='the-office-2-10');
    return {next:(opener||best).ep,refill};
  }

  // A show with nine remaining stories gets three times the total weight
  // of a one-story show, all else equal. Every story still gets a turn.
  let total=0;
  for(const choice of choices){
    total+=choice.score/Math.sqrt(counts.get(choice.ep.show.id));
    choice.end=total;
  }
  const draw=random()*total;
  const winner=choices.find(c=>draw<c.end)||choices.at(-1);
  return {next:winner.ep,refill};
}
window.episodeSelection=Object.freeze({recommend});
})();
