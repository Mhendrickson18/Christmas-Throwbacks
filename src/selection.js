/* Order only the remaining offers. Rendering and Previous do not call the draw. */
(() => {
'use strict';
function recommend({rows,current,previous,offered,watched,favorites,link,random}){
  if(!rows.length)return null;
  const seen=new Set(offered);
  if(current)seen.add(current.id);
  let pool=rows.filter(e=>!seen.has(e.id));
  const refill=!pool.length;
  if(refill)pool=rows.filter(e=>e.id!==current?.id);
  if(!pool.length)return null;

  function prefer(test){
    const matches=pool.filter(test);
    if(matches.length)pool=matches;
  }
  // Hard constraints were applied before checking the offer history. When
  // reruns are allowed, finish unseen choices first within each pass.
  prefer(e=>!watched.has(e.id));
  if(refill){
    // The most recent dismissal can differ from the navigation history.
    prefer(e=>e.id!==offered.at(-2));
    prefer(e=>e.id!==previous?.id);
  }

  // Allow a second episode of the same series when it is the only
  // preferred service match. After two, vary the show when possible.
  const routes=new Map(pool.map(ep=>[ep,link(ep)]));
  if(current&&previous?.show.id===current.show.id)prefer(ep=>ep.show.id!==current.show.id);
  prefer(ep=>{
    const route=routes.get(ep);
    return route?.verified&&route.preferred&&route.level<=3;
  });
  prefer(ep=>ep.show.id!==current?.show.id);

  // Among those options favor favorite shows and precise episode links.
  let top=-Infinity,choices=[];
  for(const ep of pool){
    const route=routes.get(ep);
    const level=route?.verified?route.level:6;
    const score=(favorites.has(ep.show.id)?4:0)
      +(6-level)+(level===1&&route.access==='subscription'?2:0);
    if(score>top){top=score;choices=[]}
    if(score===top)choices.push(ep);
  }
  // Keep the familiar opener only if it wins the same ranking as its peers.
  const next=random?choices[Math.floor(random()*choices.length)]:
    choices.find(e=>e.id==='the-office-2-10')||choices[0];
  return {next,refill};
}
window.episodeSelection=Object.freeze({recommend});
})();
