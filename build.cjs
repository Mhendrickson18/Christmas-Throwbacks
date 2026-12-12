const fs=require('node:fs'),read=p=>fs.readFileSync(p,'utf8')
process.chdir(__dirname)
const files=fs.readdirSync('assets',{recursive:true}).filter(x=>x.endsWith('.webp')).map(x=>'assets/'+x)
const optional=p=>fs.existsSync(p)?read(p):''
const css=['home','panels','search'].map(n=>optional('src/'+n+'.css')).join('\n')
const js=['identity','destinations','selection','data','team-a','team-b','team-c','sound','globe','placement','detail','picture','search','bingo','app'].map(n=>read('src/'+n+'.js')).join('\n;\n')
new Function(js)
const html=(style,init)=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#08140f"><meta name="referrer" content="no-referrer"><title>Christmas Throwbacks</title><style>${style}</style></head><body>
${read('src/home.html')}
<dialog id="sheet" aria-labelledby="sheetTitle"></dialog><div id="notice" role="status" hidden></div><div id="toast" role="status" hidden></div>
<script>${init};\n${js.replace(/<\/script/gi,'<\\/script')}</script></body></html>`
fs.writeFileSync('index.html',html(css,'window.asset=p=>p'))
const embedded=Object.fromEntries(files.map(f=>[f,'data:image/webp;base64,'+fs.readFileSync(f).toString('base64')]))
fs.writeFileSync('Christmas-Throwbacks.html',html(css.replaceAll('assets/room.webp',()=>embedded['assets/room.webp']),'const artFiles=('+JSON.stringify(embedded)+');window.asset=p=>artFiles[p]'))
