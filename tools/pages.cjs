// Rebuild the small local route cache. Unverified links remain in the dossier only.
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..')
const {records}=JSON.parse(fs.readFileSync(path.join(root,'docs/playback/destinations.json'),'utf8'))
const ids=new Map([['Prime Video','prime'],['Peacock','peacock'],['Apple TV','apple'],['Hulu','hulu'],['Netflix','netflix'],['Paramount+','paramount'],['The Roku Channel','roku'],['Roku guide','rokuGuide']])
ids.set('Disney+','disney')
ids.set('Apple TV+','appletvplus')
ids.set('JustWatch title','guide')
ids.set('AMC+ via Prime Video','amcPrime')
ids.set('Ameba via Prime Video','amebaPrime')
ids.set('Fandango at Home','fandango')
const pages=Object.create(null)
for(const row of records){
 const {id,kind,url,checkedAt,territory,status,access}=row
 const provider=ids.get(row.provider)
 if(row.exclude||!provider||status!=='verified'||territory!=='US')continue
 const part=row.part||1
 ;(pages[id]??=[]).push({id,provider,part,kind,url,checkedAt,territory,status,access,channel:row.channel,
   ...(provider==='amcPrime'?{providerSeason:row.providerSeason,providerEpisode:row.providerEpisode}:{})})
}
const target=path.join(root,'src/destinations.js')
const source=fs.readFileSync(target,'utf8')
const table=Object.entries(pages).map(([id,rows])=>'  '+JSON.stringify(id)+':'+JSON.stringify(rows)).join(',\n')
const out=source.replace(/(\/\/ BEGIN REVIEWED PAGES\n)[\s\S]*?(\/\/ END REVIEWED PAGES)/,(_,a,b)=>a+'const pages={\n'+table+'\n}\n'+b)
if(process.argv.includes('--check')){
 if(source!==out)throw Error('Run node tools/pages.cjs, then node build.cjs')
}else fs.writeFileSync(target,out)

// Keep the browser copy small and the permanent light order explicit.
const {episodes}=JSON.parse(fs.readFileSync(path.join(root,'docs/playback/episodes.json'),'utf8'))
const seasonPath=path.join(root,'src/season.js')
const season=fs.readFileSync(seasonPath,'utf8')
const additions=episodes.slice(49).map(({id,showId,part,title,year,s,e,runtime,hook,vibes,format,tags,plate,prop,displayNote,bit},i)=>{
 if(bit!==49+i||!showId||!id.startsWith(showId+'-')||!format||part!==1)throw Error('Invalid addition '+id)
 for(const img of [plate,'props/'+prop]){
  if(!fs.existsSync(path.join(root,'assets',img+'.webp')))throw Error('Missing art '+img)
 }
 return JSON.stringify({id,showId,part,title,year,s,e,runtime,hook,vibes,format,tags,plate,prop,displayNote})
})
const updated=season.replace(/\/\/ BEGIN CLASSICS[\s\S]*?\/\/ END CLASSICS/,()=>
 '// BEGIN CLASSICS\n/** @type {SpecialEpisode[]} */\nconst additions=[\n  '+additions.join(',\n  ')+'\n]\n// END CLASSICS')
if(process.argv.includes('--check')){
 if(updated!==season)throw Error('Run node tools/pages.cjs, then node build.cjs')
}else fs.writeFileSync(seasonPath,updated)
