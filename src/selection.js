/* Order only the remaining offers. Rendering and Previous do not call the draw. */
(() => {
'use strict';
// Keep up to two other shows between visits. Reserve enough slots for
// the largest series so a run of its episodes isn't stranded at the end.
function spaced(pool,counts,remaining,recent){
  const sizes=[...counts.values()], largest=Math.max(...sizes);
  const tied=sizes.filter(size=>size===largest).length;
  for(let gap=recent.length;gap>0;gap--){
    // Two tied pairs need at least five slots at gap 2 (A B C A B).
    const needed=(largest-1)*(gap+1)+tied;
    if(needed>remaining)continue;
    const resting=recent.slice(0,gap);
    const choices=pool.filter(ep=>{
      const show=ep.show.id;
      if(needed===remaining&&counts.get(show)!==largest)return false;
      return !resting.includes(show);
    });
    if(choices.length)return {choices,gap};
  }
  // A narrow filter or a partly used pass can make even one gap impossible.
  const others=pool.filter(ep=>ep.show.id!==recent[0]);
  return {choices:others.length?others:pool,gap:0};
}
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
  for(const ep of pool){
    const show=ep.show.id;
    counts.set(show,(counts.get(show)||0)+1);
  }
  // At a refill, the last card can return later in the new pass.
  let remaining=pool.length;
  if(refill&&current&&rows.some(ep=>ep.id===current.id)&&watched.has(current.id)===watched.has(pool[0].id)){
    counts.set(current.show.id,(counts.get(current.show.id)||0)+1);
    remaining++;
  }
  const recent=[current,previous].map(ep=>ep?.show.id);
  const {choices:candidates,gap}=spaced(pool,counts,remaining,recent);
  const choices=candidates.map(ep=>{
    const show=ep.show.id;
    const route=link(ep);
    const level=route?.verified?route.level:6;
    // Soft preferences only. Filters and pass membership are handled above.
    let score=level===1?(route.access==='subscription'?1.2:1):level<=3 ? .8 : .5;
    if(route?.preferred&&level<=3)score*=5;
    if(favorites.has(show))score*=2;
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

  // Preserve opening weights. Later, favor shows with fewer possible
  // starting slots to avoid a predictable cycle late in the pass.
  let total=0;
  for(const choice of choices){
    const count=counts.get(choice.ep.show.id);
    const starts=current&&gap?remaining-(count-1)*(gap+1):remaining;
    total+=choice.score/Math.sqrt(count)*(remaining/starts);
    choice.end=total;
  }
  const draw=random()*total;
  const winner=choices.find(c=>draw<c.end)||choices.at(-1);
  return {next:winner.ep,refill};
}
window.episodeSelection=Object.freeze({recommend});
})();
