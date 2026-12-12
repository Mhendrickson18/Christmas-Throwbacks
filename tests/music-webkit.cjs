// macOS WebKit DSP check. No speakers, network, live storage or production files.
// Decode the real recorded excerpt and render it with the shake cue offline.
const fs=require('node:fs'), os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'window-seat-'));
try{
 const code=fs.readFileSync(path.join(__dirname,'../src/sound.js'),'utf8');
 const page=`<html><head></head><body><script>
  const rate=44100,duration=24;
  let graph;
  window.jazzExcerpt='${fs.readFileSync(path.join(__dirname,"../assets/jazz-excerpt.mp3")).toString("base64")}';
  Object.defineProperty(document,'hidden',{value:false});
  window.AudioContext=function(){
    graph=new OfflineAudioContext(2,duration*rate,rate);
    return new Proxy(graph,{
     // Native event setters, including onstatechange, require the audio context as receiver.
     set(target,k,value){return Reflect.set(target,k,value,target)},
     get(target,k){
      if(k==='state')return 'running';
      const v=target[k];
      return typeof v==='function'?v.bind(target):v;
     }
    });
  };
  ${code}
  async function check(){
    if(graph)throw Error('Loaded before shake');
    await new Promise((resolve,reject)=>{
      window.addEventListener('soundchange',()=>{
        if(jazz.warning) reject(Error(jazz.warning));
        else if(jazz.playing && jazz.excerpt) resolve();
      });
      jazz.play();
      jazz.shake();
    });
    const audio=await graph.startRendering();
    const l=audio.getChannelData(0),r=audio.getChannelData(1);
    let peak=0,power=0,side=0;
    for(let i=0;i<l.length;i++){
      peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
      power+=l[i]**2+r[i]**2;side+=(l[i]-r[i])**2;
    }
    window.result={seconds:duration,peak,dBFS:10*Math.log10(power/(2*l.length)),side:Math.sqrt(side/l.length)};
  }
 </script></body></html>`;
 fs.writeFileSync(path.join(dir,'Christmas-Throwbacks.html'),page);
 execFileSync('clang',['-fobjc-arc','-Wno-deprecated-declarations','-framework','WebKit','-framework','AppKit',path.join(__dirname,'review-webkit.m'),'-o',path.join(dir,'check')]);
 const proc=require('node:child_process').spawnSync('./check',['390','844','snap.png','check()','2','JSON.stringify({result:window.result,errors:qaErrors})'],{cwd:dir,encoding:'utf8'});
 console.log(proc.stderr);
 const {result,errors}=JSON.parse(proc.stderr.match(/RESULT (.+)/)[1]);
 assert.deepEqual(errors,[]);assert.ok(result.peak>.04 && result.peak<.9 && result.dBFS>-48 && result.side>.0001);
}finally{fs.rmSync(dir,{recursive:true,force:true});}
