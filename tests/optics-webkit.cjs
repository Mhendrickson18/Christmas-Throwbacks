/* Test-only fixture generation. The native offscreen WebView reports itself
 * hidden and schedules no animation frames, so step the renderer by hand.
 * Leave production assets and source untouched. Run from a temporary folder.
 * Call opticsProbe(16) in review-webkit.m for a mid-shake frame at 60 Hz.
 */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
if(path.resolve('.')===root) throw Error('Run in an empty temporary folder');
const source=fs.readFileSync(path.join(root,'Christmas-Throwbacks.html'),'utf8');
const html=source.replace('window.createGlobe = function createGlobe(canvas) {',`window.createGlobe = function createGlobe(canvas) {
  const requestAnimationFrame=()=>1, cancelAnimationFrame=()=>{};
  let seed=25121997;
  const Math=Object.create(window.Math);
  Math.random=()=>((seed=(window.Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  window.opticsProbe=async n=>{
    visible=true;
    set(db.pick,true);
    await ready;
    let frames=[],sum=0;
    for(let i=1;i<=n;i++){
      const start=performance.now();
      simulate(1/60);
      draw();
      // Include deferred raster work by forcing a synchronous read.
      g.getImageData(0,0,1,1);
      const dt=performance.now()-start;
      sum+=dt;frames.push(dt);
    }
    frames.sort((a,b)=>a-b);
    window.measured={n,mean:sum/n,p95:frames[Math.floor(.95*n)],max:frames.at(-1),w,h,visible,count};
  };`).replace('return visible && !document.hidden && !reduced;', 'return visible && !reduced;')
    .replace('|| reduced || document.hidden || !visible','|| reduced || !visible');
if (!html.includes('window.opticsProbe')) throw Error('Missing renderer');
fs.writeFileSync('Christmas-Throwbacks.html',html);
