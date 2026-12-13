// A printable season snapshot. All lettering comes from the supplied snapshot,
// never from live history, the wall clock, a network font or the active canvas.
;(() => {
  'use strict'
  const pine='#103f35', wine='#982f32', gold='#c99952', paper='#f8ebcd'
  const serif='Georgia, "Iowan Old Style", "Times New Roman", serif'
  const sans='"Avenir Next", Avenir, system-ui, sans-serif'
  const clean=s=>String(s??'').replace(/\s+/g,' ').trim()
  const num=n=>Number.isSafeInteger(n)&&n>0?n:0
  const tau=Math.PI*2

  async function globe(plate) {
    if(!/^[a-z0-9-]+$/.test(plate||'')||!window.asset)return null
    try{
      const src=window.asset('assets/'+plate+'.webp')
      if(!src)return null
      return await new Promise(resolve=>{
        const image=new Image()
        const timer=setTimeout(()=>resolve(null),4500)
        image.onload=()=>{clearTimeout(timer);resolve(image.naturalWidth?image:null)}
        image.onerror=()=>{clearTimeout(timer);resolve(null)}
        image.src=src
      })
    }catch{return null}
  }

  function compose(s,art) {
    const card=document.createElement('canvas')
    card.width=1080;card.height=1350
    const g=card.getContext('2d')
    if(!g)throw Error('Unable to draw the postcard.')
    g.imageSmoothingQuality='high'
    g.textAlign='center'
    g.textBaseline='middle'

    // Stable flurries when the same card is saved more than once.
    let seed=2026
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
    function disk(x,y,r,color){
      g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=color;g.fill()
    }
    function polygon(color,...points){
      g.beginPath()
      for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
      g.closePath();g.fillStyle=color;g.fill()
    }
    function star(x,y,r,color){
      polygon(color,x,y-r,x+r*.2,y-r*.22,x+r*.8,y,x+r*.2,y+r*.22,x,y+r,x-r*.2,y+r*.22,x-r*.8,y,x-r*.2,y-r*.22)
    }
    function words(text,y,size,color,style='',width=908,font=serif){
      g.fillStyle=color
      for(;size>=30;size-=2){
        g.font=style+' '+size+'px '+font
        if(g.measureText(text).width<=width)break
      }
      if(g.measureText(text).width>width){
        const chars=Array.from(text).slice(0,120)
        while(chars.length&&g.measureText(chars.join('')+'…').width>width)chars.pop()
        text=chars.join('').trimEnd()+'…'
      }
      g.fillText(text,540,y,width)
    }
    function label(text,y){
      words(text,y,30,wine,'bold',890,sans)
      const space=g.measureText(text).width/2+31
      for(const dir of [-1,1]){
        const x=540+dir*space
        box(x,y,dir*98,2,gold)
        star(x+dir*105,y,7,gold)
      }
    }

    const sky=g.createLinearGradient(0,0,0,700)
    sky.addColorStop(0,'#062a28');sky.addColorStop(.57,'#155047');sky.addColorStop(1,'#78a89a')
    box(0,0,1080,1350,paper)
    box(0,0,1080,720,sky)
    for(let i=0;i<280;i++){
      const x=35+random()*1010,y=34+random()*602
      if(y>207||x<110||x>970)disk(x,y,1+random()*2.7,'#fff5dbac')
    }
    for(const [x,y,r] of [[121,91,18],[959,91,18],[184,257,19],[897,267,25],[300,351,11],[765,313,11],[90,355,14],[982,392,13]])star(x,y,r,'#efc986')
    words('C H R I S T M A S   T H R O W B A C K S',84,31,'#efd097','600',760,sans)
    words('Our Christmas',168,112,paper,'italic',860)
    function tree(x,y,h,color,snow=true){
      box(x-h*.024,y-h*.33,h*.048,h*.33,color)
      for(let i=4;i>=0;i--){
        const top=y-h+i*h*.147,w=h*(.097+i*.036),b=top+h*.35
        polygon(color,x,top,x+w,b,x,b-h*.034,x-w,b)
        if(snow)polygon('#f4e7c7',x,top,x+w*.6,top+h*.21,x+.08*w,top+h*.145,x-w*.47,top+h*.186)
      }
    }
    function hill(color,y,curve){
      g.fillStyle=color;g.beginPath();g.moveTo(0,y)
      g.quadraticCurveTo(540,y+curve,1080,y-24);g.lineTo(1080,723);g.lineTo(0,723);g.fill()
    }
    hill('#b7cec0',504,112)
    for(let i=0;i<46;i++){
      const x=i*24,y=540+Math.sin(i*.37)*24
      tree(x,y,65+random()*104,'#386c5d',false)
    }
    hill('#e1dfc8',529,109)
    function cottage(x,y,scale){
      g.save();g.translate(x,y);g.scale(scale,scale)
      box(0,-67,135,67,'#9f4235')
      box(104,-113,16,47,'#7f3b34');box(101,-117,22,8,paper)
      polygon('#723b31',0,-67,43,-108,101,-108,139,-67)
      polygon(paper,-9,-58,39,-117,103,-117,145,-58)
      polygon('#9f4235',0,-59,39,-102,76,-59)
      box(76,-58,59,58,'#6c3427')
      for(const a of [14,49,86,112]){
        box(a,-46,13,19,'#ffce73');box(a+6,-46,1,19,'#9e6436');box(a,-38,13,1,'#9e6436')
      }
      box(30,-30,16,30,pine);disk(39,-69,7,'#ffc566')
      g.restore()
    }
    cottage(186,567,.94);cottage(756,563,.93)
    hill('#f3e7cb',573,61)
    for(const [x,y,h] of [[145,595,198],[919,581,168],[46,647,309],[1024,648,284],[202,658,106],[883,659,108]])tree(x,y,h,'#0c4138')
    hill(paper,628,93)
    if(art){
      g.save()
      g.shadowColor='#001c1c88';g.shadowBlur=28;g.shadowOffsetY=12
      g.drawImage(art,328,226,424,466.4)
      g.restore()
    }else{
      // A hand-printed tree in glass if a saved plate has been retired.
      disk(540,437,205,'#d5bf87')
      disk(540,437,201,pine)
      disk(540,437,192,'#276358')
      for(let i=0;i<80;i++){
        const a=random()*tau,r=Math.sqrt(random())*181
        disk(540+Math.sin(a)*r,437+Math.cos(a)*r,2.6,paper)
      }
      tree(540,601,302,'#0a382a')
      star(540,300,35,'#ffcf70')
      for(let i=0;i<12;i++)disk(540+Math.sin(i*2.7)*(20+i*3),371+i*16,7,i%2?'#ecb754':'#d95e41')
      polygon(pine,386,666,417,603,663,603,694,666)
    }
    // A folded silk sash over the plinth.
    for(const d of [-1,1]){
      g.save();g.translate(540,0);g.scale(d,1)
      polygon('#7f262d',158,663,281,663,246,709,281,755,158,755)
      polygon('#541f24',158,755,158,723,191,723);g.restore()
    }
    box(349,636,382,89,wine)
    box(349,642,382,2,'#e3b473');box(349,717,382,2,'#e3b473')
    words(String(num(s.year)),684,74,paper,'bold',234)
    for(const x of [411,669])star(x,681,15,'#efc27c')

    const count=num(s.count),minutes=num(s.minutes),hours=Math.floor(minutes/60)
    const duration=[hours&&hours+'h',minutes%60&&minutes%60+'m'].filter(Boolean).join(' ')
    const total=count+' episode'+(count===1?'':'s')
    words(total+(duration?'   ·   ≈ '+duration+(num(s.missing)?' known':''):''),
      808,69,pine,'bold')
    const show=clean(s.show),ruling=clean(s.ruling),verdict=clean(s.verdict)
    const hasCourt=!!ruling&&!!verdict
    const groups=[]
    if(show)groups.push(['MOST WATCHED',show])
    if(hasCourt)groups.push(['CHRISTMAS COURT',ruling])
    groups.forEach(([head,value],i)=>{
      const center=groups.length===1?992:910+153*i
      label(head,center-17)
      if(head==='MOST WATCHED')return words(value,center+48,66,pine)
      const line=value+'  •  '+verdict
      g.font='40px '+serif
      if(g.measureText(line).width<=908)words(line,center+48,54,pine)
      else{
        words(value,center+27,40,pine)
        words(verdict,center+72,40,pine,'italic')
      }
    })
    if(!groups.length){
      for(const x of [467,540,613])star(x,1003,x===540?46:22,gold)
    }
    const personality=clean(s.personality)
    box(155,1170,770,2,gold)
    star(540,1171,14,gold)
    words(personality||'Merry Christmas',1232,52,wine,'italic')
    // Paper tooth and two fine gilt rules.
    for(let i=0;i<23000;i++)box(random()*1080,random()*1350,2,2,random()<.5?'#60231310':'#fff9cf10')
    g.strokeStyle='#c39955'
    for(const [d,w] of [[24,5],[36,2]]){
      g.lineWidth=w
      g.strokeRect(d,d,1080-2*d,1350-2*d)
    }
    for(const x of [62,1018])for(const y of [62,1288])star(x,y,19,gold)
    return card
  }

  window.makePostcard=async summary=>{
    const s={...summary}
    const art=await globe(s.plate)
    const card=compose(s,art)
    if(art){
      // Export is blocked if file:// or a remote host taints a canvas.
      try{card.getContext('2d').getImageData(0,0,1,1)}
      catch{return compose(s,null)}
    }
    return card
  }
})()
