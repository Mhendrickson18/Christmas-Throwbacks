const fs=require('node:fs'),read=p=>fs.readFileSync(p,'utf8')
process.chdir(__dirname)
const files=fs.readdirSync('assets',{recursive:true}).filter(x=>x.endsWith('.webp')).map(x=>'assets/'+x)
const optional=p=>fs.existsSync(p)?read(p):''
const css=['home','panels','search','cheer','court','showdown','capsule'].map(n=>optional('src/'+n+'.css')).join('\n')
const js=['identity','destinations','selection','season','cheer-data','court','cheer','data','team-a','team-b','team-c','sound','magic','globe','placement','detail','picture','search','bingo','filters','lights','cheer-panel','showdown','postcard','capsule','app'].map(n=>read('src/'+n+'.js')).join('\n;\n')
new Function(js)
// Messages reads the initial HTML without running the app. Leave the portable
// copy self-contained and keep every shared link independent of family history.
const site='https://the-christmas-episodes.vercel.app/'
const title='Shake the globe for tonight’s Christmas episode'
const description='From the Festivus pole to the Yankee Swap, find a holiday favorite and see where to watch it.'
const photo=site+'assets/christmas-throwbacks-globe.jpg'
const alt='A snow globe holds a vintage TV showing a snowman beside a glowing Christmas tree.'
const icon=site+'assets/snow-globe-icon.png'
const preview=`
<link rel="canonical" href="${site}">
<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Christmas Throwbacks">
<meta property="og:url" content="${site}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${photo}">
<meta property="og:image:secure_url" content="${photo}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${photo}">
<meta name="twitter:image:alt" content="${alt}">
<link rel="apple-touch-icon" sizes="180x180" href="${icon}">
<link rel="icon" type="image/png" sizes="180x180" href="${icon}">
`
// Place the brief recorded fallback after boot. The main set only loads on a sound gesture.
const excerpt=fs.readFileSync('assets/jazz-excerpt.mp3').toString('base64')
const html=(style,init,head='')=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#08140f"><meta name="referrer" content="no-referrer"><title>Christmas Throwbacks</title>${head}<style>${style}</style></head><body>
${read('src/home.html')}
<dialog id="sheet" aria-labelledby="sheetTitle"></dialog><div id="notice" role="status" hidden></div><div id="toast" role="status" hidden></div>
<script>${init};\n${js.replace(/<\/script/gi,'<\\/script')}</script>
<script>window.jazzExcerpt='${excerpt}'</script></body></html>`
fs.writeFileSync('index.html',html(css,'window.asset=p=>p',preview))
const embedded=Object.fromEntries(files.map(f=>[f,'data:image/webp;base64,'+fs.readFileSync(f).toString('base64')]))
const song='assets/window-seat-december.mp3'
embedded[song]='data:audio/mpeg;base64,'+fs.readFileSync(song).toString('base64')
// File viewers may suppress scripts. Show the initial scene and explain how
// to get the interactive experience instead of leaving an empty canvas.
const portable=html(css.replaceAll('assets/room.webp',()=>embedded['assets/room.webp']),
  'document.getElementById("filePreview").remove();const artFiles=('+JSON.stringify(embedded)+');window.asset=p=>artFiles[p]')
fs.writeFileSync('Christmas-Throwbacks.html',portable.replace('<canvas id="world"',()=>`
  <span id="filePreview" style="position:absolute;inset:0;pointer-events:none">
    <img alt="Snow globe" width="600" height="660" style="width:100%;height:auto" src="${embedded['assets/the-office.webp']}">
    <span style="position:absolute;bottom:2%;left:5%;width:90%;background:#08140ff2;color:#fff;padding:8px;border-radius:12px;font:15px/1.3 system-ui">Static preview · Open the file in a browser to shake the globe.</span>
  </span>
  <canvas id="world"`))
