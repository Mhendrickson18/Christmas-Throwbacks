/* Independent portrait keepsake. Its only application input is an episode.
 * No playback state, live canvas, watched history or query term enters the file.
 */
(() => {
  'use strict';
  const W = 1080, H = 1350, measure = 928;
  const ivory = '#fff2db', gold = '#dbb986', ink = '#071410';
  const serif = 'Georgia, "Iowan Old Style", "Times New Roman", serif';
  const sans = '"Avenir Next", Avenir, system-ui, sans-serif';
  const clean = text=>String(text || '').replace(/\s+/g,' ').trim().replace(/'/g,'’');
  const segments = typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter('en',{granularity:'grapheme'}) : null;

  function load(name) {
    return new Promise(resolve => {
      const img = new Image();
      const timer = setTimeout(()=>resolve(null),6400);
      img.onload = ()=>{ clearTimeout(timer); resolve(img.naturalWidth && img.naturalHeight ? img : null); };
      img.onerror = ()=>{ clearTimeout(timer); resolve(null); };
      img.src = window.asset('assets/'+name+'.webp');
    });
  }
  function wraps(g,text) {
    const lines=[];
    let line='';
    for (const word of text.split(' ')) {
      const joined=line ? line+' '+word : word;
      if (g.measureText(joined).width <= measure) { line=joined; continue; }
      if (line) lines.push(line);
      line=word;
      if (g.measureText(word).width <= measure) continue;
      line='';
      for (const unit of segments ? segments.segment(word) : word) {
        const ch=unit.segment || unit;
        if (line && g.measureText(line+ch).width > measure) { lines.push(line); line=''; }
        line+=ch;
      }
    }
    if (line) lines.push(line);
    return lines;
  }
  function block(g, text, style, max, min, rows, leading, color, before) {
    for (let size=max;size>=min;size-=2) {
      const font=style.replace('%',size+'px');
      g.font=font;
      const lines=wraps(g,text);
      const pitch=Math.ceil(size*leading);
      if (lines.length <= rows || size <= min + 1)
        return {font, lines, pitch, color, before, height:pitch*lines.length+before};
    }
  }
  function lettering(g,ep) {
    const show=clean(ep.show.title), title=clean(ep.title);
    const facts='Season '+ep.s+'    ·    '+(ep.n===2?'Episodes '+ep.e+' & '+(ep.e+1):'Episode '+ep.e)
      +(ep.year?'    ·    '+ep.year:'');
    const items=[
      block(g,show,'600 % '+sans,35,25,2,1.28,gold,0),
      block(g,title,'400 % '+serif,86,36,2,1.14,ivory,8),
      block(g,facts,'500 % '+sans,30,24,1,1.3,'#e1cdb0',20)
    ];
    // Retain the host's original writing whenever it fits. Title and number take priority.
    const extras=[];
    if (ep.line) extras.push(block(g,clean(ep.line),'400 % '+sans,30,26,3,1.34,ivory,32));
    if (ep.pair) extras.push(block(g,'Serve with '+clean(ep.pair)+'.','italic % '+serif,34,28,2,1.24,gold,15));
    let total=items.reduce((n,b)=>n+b.height,0);
    for (const item of extras) if (total+item.height<=525) {
      items.push(item); total+=item.height;
    }
    return {items,total};
  }
  // An engraved brass ornament remains printable when the browser denies local
  // image readback or both the miniature and its generic substitute are missing.
  function ornament(g,x,y,r) {
    g.save();g.translate(x,y);g.scale(r,r);
    const shell=g.createRadialGradient(-.42,-.36,.01,0,0,1);
    for (const [p,c] of [[0,'#f8db9e'],[.15,'#8a6031'],[.54,'#40291d'],[.87,'#24150f'],[.97,'#ae7c42'],[1,'#543920']])
      shell.addColorStop(p,c);
    g.lineWidth=.013;g.strokeStyle=gold;
    g.beginPath();g.arc(0,-1.16,.12,0,Math.PI*2);g.stroke();
    g.fillStyle=gold;g.fillRect(-.15,-1.095,.3,.16);
    g.beginPath();g.arc(0,0,1,0,Math.PI*2);g.fillStyle=shell;g.fill();
    g.lineWidth=.009;g.strokeStyle='#edcf97';g.lineCap='round';
    for(let i=0;i<6;i++){
      g.rotate(Math.PI/3);
      g.beginPath();g.moveTo(0,0);g.lineTo(0,.62);
      for (const v of [.33,.48]) {
        g.moveTo(-.094,v+.082);g.lineTo(0,v);g.lineTo(.094,v+.082);
      }
      g.moveTo(0,.28);g.lineTo(.084,.161);g.lineTo(.242,.14);g.stroke();
    }
    g.restore();
  }
  function compose(ep,room,globe,detail) {
    const c=document.createElement('canvas');
    c.width=W; c.height=H;
    const g=c.getContext('2d');
    if (!g) throw Error('Your browser could not prepare the picture.');
    g.fillStyle=ink;g.fillRect(0,0,W,H);
    g.imageSmoothingQuality='high';
    const {items,total}=lettering(g,ep);
    const floor=H-116-total;
    const size=Math.min(808,(floor-104)/1.1);
    const top=floor-size*1.1, left=(W-size)/2;
    if (room) {
      // Keep the tree in frame, with a small band of table behind the plinth.
      const rh=(floor-size*.142)/.82;
      const rw=Math.max(W,rh*room.naturalWidth/room.naturalHeight);
      g.drawImage(room,0,0,rw,rh);
      const fade=g.createLinearGradient(0,0,0,H);
      fade.addColorStop(0,'#04100dba');fade.addColorStop(.14,'#04100d00');
      fade.addColorStop((floor-82)/H,'#07141000');
      fade.addColorStop(Math.min(rh,floor+46)/H,ink);
      g.fillStyle=fade; g.fillRect(0,0,W,H);
    }
    if (globe) {
      g.save(); g.translate(left,top);
      const shadow=g.createRadialGradient(0,0,0,0,0,size*.5);
      shadow.addColorStop(0,'#070401');shadow.addColorStop(.63,'#070402b0');shadow.addColorStop(1,'#07040200');
      g.save();g.translate(size*.5,size*1.07);g.scale(1,.09);
      g.fillStyle=shadow;g.fillRect(-size*.5,-size*.5,size,size);g.restore();
      g.drawImage(globe,0,0,size,size*1.1);
      if (detail && window.drawDetail) {
        g.save();
        try { window.drawDetail(g,ep,size,size*1.1,0); } finally { g.restore(); }
      }
      g.restore();
    } else ornament(g,W/2,top+.6*size,.406*size);
    g.fillStyle=ivory;g.textAlign='center';g.textBaseline='middle';
    g.font='400 43px '+serif;
    g.fillText('Christmas Throwbacks',W/2,top/2+5,measure);
    let y=floor+47;
    for(const item of items) {
      g.font=item.font;g.fillStyle=item.color;
      y+=item.before;
      for (const line of item.lines) {
        g.fillText(line,W/2,y+item.pitch*.5,measure);
        y+=item.pitch;
      }
    }
    return c;
  }
  // Some embedded WebKit views can read pixels but have no native PNG encoder.
  // Use lossless stored DEFLATE blocks only when the platform encoder is missing.
  // Reading a tainted surface still throws and triggers the image-free composition.
  function rawPNG(c) {
    const px=c.getContext('2d').getImageData(0,0,W,H).data;
    const size=(1+4*W)*H, n=Math.ceil(size/65535);
    const compressed=new Uint8Array(size+n*5+6);
    let out=2, a=1, b=0, input=0;
    compressed.set([120,1]);
    for(let offset=0;offset<size;offset+=65535) {
      const span=Math.min(65535,size-offset);
      compressed.set([offset+span===size?1:0,span,span>>8,~span,(~span)>>8],out);
      out+=5;
      for(let i=offset;i<offset+span;i++) {
        const value=i%(1+4*W)===0 ? 0 : px[input++];
        compressed[out++]=value;
        a=(a+value)%65521;b=(b+a)%65521;
      }
    }
    new DataView(compressed.buffer).setUint32(out,(b<<16)|a);
    const crcTable=Uint32Array.from({length:256},(_,v)=>{
      for(let i=0;i<8;i++) v=(v>>>1)^((v&1)?0xedb88320:0);
      return v;
    });
    function chunk(type,bytes) {
      const data=new Uint8Array(bytes.length+12), view=new DataView(data.buffer);
      view.setUint32(0,bytes.length);
      data.set(Array.from(type,ch=>ch.charCodeAt(0)),4);data.set(bytes,8);
      let crc=0xffffffff;
      for(let i=4;i<data.length-4;i++) crc=crcTable[(crc^data[i])&255]^(crc>>>8);
      view.setUint32(data.length-4,~crc);
      return data;
    }
    const header=new Uint8Array(13), view=new DataView(header.buffer);
    view.setUint32(0,W);view.setUint32(4,H);
    header.set([8,6],8);
    return new Blob([new Uint8Array([137,80,78,71,13,10,26,10]),chunk('IHDR',header),
      chunk('IDAT',compressed),chunk('IEND',[])],{type:'image/png'});
  }
  async function png(c) {
    if (c.toBlob) {
      const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
      if (blob?.size) return blob;
    }
    return rawPNG(c);
  }
  window.makePicture=async function makePicture(ep) {
    if (!ep?.id || !ep.show || !ep.title) throw Error('Choose an episode first.');
    const key=window.globePlate(ep);
    const [room,world,detail]=await Promise.all([
      load('room'),load(key),
      Promise.resolve().then(()=>window.prepareDetail?.(ep)).then(()=>true,()=>false),
      document.fonts?.ready
    ]);
    const art=world || (key==='custom' ? null : await load('custom'));
    let blob;
    try { blob=await png(compose(ep,room,art,detail && world)); }
    catch { blob=await png(compose(ep,null,null,false)); }
    const name='tonight-'+ep.id+'.png';
    if (typeof File==='function') return new File([blob],name,{type:'image/png'});
    return Object.assign(blob,{name});
  };
})();
