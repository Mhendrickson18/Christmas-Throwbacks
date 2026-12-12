/* Run with @napi-rs/canvas on NODE_PATH. The independent Skia raster check
 * exercises real layout, pixels and PNG encoding; it is not browser evidence.
 * Set CARD_PROOFS to an existing temporary directory to inspect the PNGs.
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createCanvas,Image,loadImage}=require('@napi-rs/canvas');
const root=path.join(__dirname,'..');
const parse=name=>fs.readFileSync(path.join(root,'src',name+'.js'),'utf8');
const noop=()=>{}, traces=[];
let disableEncoding=false;
const env={document:{createElement(){
  const c=createCanvas(1,1);
  if(disableEncoding) c.toBlob=fn=>fn(null);
  const g=c.getContext('2d'),fill=g.fillText.bind(g);
  g.fillText=(line,x,y,max)=>{
    const size=Number(g.font.match(/(\d+)px/)[1]);
    traces.push({line,x,y,size,width:g.measureText(line).width,max});
    fill(line,x,y,max);
  };
  return c;
}},File,Blob,Image,setTimeout,clearTimeout,asset:s=>path.join(root,s)};
env.window=env;
const data={localStorage:{getItem:()=>null},addEventListener:noop};
const state={window:data,document:data,setTimeout:noop,clearTimeout:noop,URL};
for (const name of ['identity','destinations','selection','season','data']) vm.runInNewContext(parse(name),state);
env.episodeIdentity=data.episodeIdentity;
for (const name of ['globe','team-a','team-b','team-c','detail','picture']) {
  if (fs.existsSync(path.join(root,'src',name+'.js'))) vm.runInNewContext(parse(name),env);
}
async function verify(ep,label) {
  traces.length=0;
  const file=await env.makePicture(ep);
  assert.equal(file.name,'tonight-'+ep.id+'.png');
  assert.equal(file.type,'image/png');
  const bytes=Buffer.from(await file.arrayBuffer());
  assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16),1080);assert.equal(bytes.readUInt32BE(20),1350);
  if (process.env.CARD_PROOFS) fs.writeFileSync(path.join(process.env.CARD_PROOFS,label+'.png'),bytes);
  const image=await loadImage(bytes);
  const sample=createCanvas(108,135).getContext('2d');
  sample.drawImage(image,0,0,108,135);
  const colors=new Set(new Uint32Array(sample.getImageData(0,0,108,135).data.buffer));
  assert(colors.size>200,'nonblank picture');
  const joined=traces.map(t=>t.line).join('').replace(/\s/g,'');
  assert(joined.includes(ep.title.replace(/'/g,'’').replace(/\s/g,'')));
  assert(joined.includes(ep.show.title.replace(/'/g,'’').replace(/\s/g,'')));
  assert(joined.includes('Season'+ep.s));
  if (ep.n===2) assert(joined.includes('Episodes'+ep.parts.map(p=>p.e).join('&')));
  if (ep.id==='seinfeld-4-12') {
    assert(joined.includes('Season4·Episode13·1992'));
    assert(!joined.includes('Episode12'));
  }
  let edge=0;
  for (const {line,x,y,size,width,max} of traces) {
    assert(y-size/2>=edge,'vertical collision at '+line);
    assert(x-max/2>=70 && x+max/2<=1010 && width<=max,'text bounds '+line);
    edge=y+size/2;
    assert(edge<=1300);
  }
  console.log(label,bytes.length+' bytes',colors.size+' sampled colors',traces.length+' text lines');
}
(async()=>{
  const ep=id=>data.db.all.find(e=>e.id===id);
  await verify(ep('the-office-2-10'),'party');
  await verify(ep('the-office-7-11'),'double');
  await verify(ep('seinfeld-4-12'),'the-pick');
  await verify(ep('monk-6-10'),'long');
  await verify({show:{id:'c-test',custom:true,title:'W'.repeat(80)},id:'c-test-40-60',s:40,e:60,title:'W'.repeat(90),year:2055},'extreme');
  disableEncoding=true;
  await verify(ep('the-office-2-10'),'no-encoder');
  disableEncoding=false;
  env.asset=()=>path.join(root,'assets/does-not-exist.webp');
  await verify(ep('the-office-2-10'),'missing');
})().catch(e=>{console.error(e);process.exitCode=1;});
