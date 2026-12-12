const fs=require('fs'),assert=require('assert'),sha=require('crypto').createHash('sha256').update(fs.readFileSync('Christmas-Throwbacks.html')).digest('hex')
let count=0
for(const n of ['art','interaction','geometry','motion','worlds','pictures','fallback','extended']){
 const r=JSON.parse(fs.readFileSync('proof/review-'+n+'.json'));assert.equal(r.sha256,sha)
 JSON.stringify(r,(k,v)=>{if(k==='pass'){assert(v);count++}if(k==='errors')assert.equal(v.length,0);return v})
 if(n==='art'){const a=r.data.result.rows;assert(r.data.result.done);assert.equal(new Set(a.map(x=>x.hash)).size,47);assert(a.every(x=>x.titleMatch&&x.link&&x.detail))}
 if(n==='geometry'){assert.equal(r.data.length,7);assert(r.data.every(x=>x.result.entries===47))}
 console.log(n,'OK')
}
assert.equal(count,80);console.log(count,sha)
