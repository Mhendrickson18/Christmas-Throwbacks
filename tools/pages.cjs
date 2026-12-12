// Rebuild the small local route cache. Unverified links remain in the dossier only.
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..')
const {records}=JSON.parse(fs.readFileSync(path.join(root,'docs/playback/destinations.json'),'utf8'))
const ids=new Map([['Prime Video','prime'],['Peacock','peacock'],['Apple TV','apple'],['Hulu','hulu'],['Netflix','netflix'],['Paramount+','paramount'],['The Roku Channel','roku'],['Roku guide','rokuGuide']])
const pages=Object.create(null)
for(const row of records){
 const {id,kind,url,checkedAt,territory,status,access}=row
 const provider=ids.get(row.provider)
 if(row.exclude||!provider||status!=='verified'||territory!=='US')continue
 const part=row.part||1
 ;(pages[id]??=[]).push({id,provider,part,kind,url,checkedAt,territory,status,access})
}
const target=path.join(root,'src/destinations.js')
const source=fs.readFileSync(target,'utf8')
const table=Object.entries(pages).map(([id,rows])=>'  '+JSON.stringify(id)+':'+JSON.stringify(rows)).join(',\n')
const out=source.replace(/(\/\/ BEGIN REVIEWED PAGES\n)[\s\S]*?(\/\/ END REVIEWED PAGES)/,(_,a,b)=>a+'const pages={\n'+table+'\n}\n'+b)
if(process.argv.includes('--check')){
 if(source!==out)throw Error('Run node tools/pages.cjs, then node build.cjs')
}else fs.writeFileSync(target,out)
