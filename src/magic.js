// All scheduling uses the globe's visible simulation clock. No extra animation loop.
(() => {
  'use strict'
  const pi=Math.PI, clamp=n=>Math.max(0,Math.min(1,n))
  function dot(g,x,y,r,color) {
    g.beginPath();g.arc(x,y,r,0,2*pi)
    g.fillStyle=color;g.fill()
  }
  function line(g,color,width,...points) {
    g.strokeStyle=color;g.lineWidth=width;g.beginPath()
    g.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
    g.stroke()
  }
  function star(g,x,y,r) {
    g.beginPath()
    for(let i=0;i<8;i++){
      const a=i*pi/4,k=r*(i%2?.23:1)
      g.lineTo(x+Math.cos(a)*k*.8,y+Math.sin(a)*k)
    }
    g.closePath();g.fillStyle='#fff5bb';g.fill()
  }
  const ink='#301718',gold='#ffc873',red='#bd2923'
  function deer(g,x,t,lead) {
    const lift=Math.sin(t)
    g.save()
    g.translate(x,-.085*x+lift*1.25);g.rotate(.055*lift-.09)
    // Front and back legs flex out of phase. The far pair trails the near pair.
    for(const side of [-1,1]){
      const stride=side*Math.cos(t)
      line(g,ink,2,-10,0,-14+stride*4,6,-21+stride*3,8+side*2)
      line(g,ink,2,9,0,17+stride*2,4,18+stride*5,9-3*stride)
    }
    g.fillStyle=ink;g.beginPath()
    g.moveTo(-12,-2);g.lineTo(-19,-8);g.lineTo(-13,-7)
    g.bezierCurveTo(-5,-9,7,0,11,-10)
    g.lineTo(14,-14);g.lineTo(18,-13)
    g.quadraticCurveTo(16,-6,14,-1)
    g.bezierCurveTo(9,9,2,0,-7,5)
    g.bezierCurveTo(-15,9,-17,2,-12,-2);g.fill()
    dot(g,16,-13,4,ink)
    line(g,ink,4,17,-13,23,-12)
    line(g,ink,2.4,14,-13,9,-16)
    line(g,ink,1.55,16,-15,11,-20,3,-21,-2,-26)
    line(g,ink,1.5,5,-21,3,-26,4,-29)
    line(g,ink,1.45,11,-20,8,-25,9,-28)
    line(g,ink,1.5,15,-16,14,-21,16,-24)
    line(g,red,3,11,-8,16,-6)
    dot(g,16,-5,1.45,gold)
    if(lead){
      dot(g,24,-12,5,'#fc4e3544');dot(g,24,-12,2.4,'#f73324')
      dot(g,24.6,-12.5,.95,'#ffeca0')
    }
    g.restore()
  }
  function sleigh(g,t) {
    // Curved reins, then a velvet sleigh in profile with a tipped runner.
    g.lineCap=g.lineJoin='round'
    g.beginPath();g.moveTo(22,-7);g.quadraticCurveTo(50,10,81,-12)
    g.quadraticCurveTo(108,3,134,-17)
    g.strokeStyle=gold;g.lineWidth=1;g.stroke()
    deer(g,66,9*t,false);deer(g,120,9*t+1.7,true)
    g.translate(0,1.4*Math.sin(4*t))
    line(g,gold,2.5,-13,7,-17,15);line(g,gold,2.5,14,6,18,15)
    g.beginPath();g.moveTo(-29,15);g.lineTo(24,15)
    g.bezierCurveTo(37,15,35,4,30,7);g.stroke()
    dot(g,-14,-7,12,'#6a3620')
    line(g,gold,2,-19,-16,-15,-15,-21,-21)
    dot(g,4,-8,10,red);dot(g,7,-18,6,'#ffebc8')
    dot(g,11,-18,3,'#d88447');dot(g,11,-14,4,'#fff7e5')
    line(g,red,6,6,-23,0,-24,-5,-20)
    line(g,'#fff7e5',2.7,2,-21,12,-22)
    dot(g,-6,-19,2.3,'#fff7e5')
    line(g,red,5,6,-8,19,-7);dot(g,21,-7,2.7,ink)
    g.beginPath();g.moveTo(-33,-10);g.quadraticCurveTo(-25,-12,-17,-2)
    g.quadraticCurveTo(4,6,22,-4);g.quadraticCurveTo(35,-13,27,-2)
    g.lineTo(19,10);g.lineTo(-20,10);g.closePath()
    g.fillStyle='#921b20';g.fill();g.strokeStyle=gold;g.lineWidth=1.7;g.stroke()
    star(g,0,6,3.6)
  }
  function crossing(g,p,t,comet) {
    const x=(p-.5)*940,y=-191+68*(2*p-1)**2
    const alpha=clamp(Math.min(p,1-p)*8)
    g.globalAlpha=alpha
    g.translate(x,y);g.rotate(.29*(2*p-1))
    for(let i=1;i<=17;i++){
      const travel=(i/17+t*.68)%1
      g.globalAlpha=alpha*(1-travel)
      star(g,(comet?0:-26)-travel*121,travel*(13+11*Math.sin(i*29)),2+i%4)
    }
    g.globalAlpha=alpha
    // The narrow golden halo keeps the antlers legible on night scenes.
    g.save()
    if(!comet){g.translate(61,-11);g.scale(1,.47)}
    const glow=g.createRadialGradient(0,0,0,0,0,comet?36:151)
    glow.addColorStop(0,'#ffe394b0')
    if(!comet)glow.addColorStop(.55,'#ffd58b74')
    glow.addColorStop(1,'#ffd58b00')
    g.fillStyle=glow;g.fillRect(-152,-152,304,304)
    g.restore()
    if(comet)star(g,0,0,14)
    else sleigh(g,t)
  }
  function morning(g,p,t) {
    // A constellation of tiny Christmas lights forms a fir above the miniature.
    g.translate(0,-238)
    const fade=clamp((1-p)*5)
    for(let i=0;i<54;i++){
      const u=i/53,x=Math.sin(9*pi*u)*u*56
      g.globalAlpha=fade*clamp(4*p-u)*(.7+.3*Math.cos(t*3+i*2))
      dot(g,x,u*99,5,'#ffb23455')
      dot(g,x,u*99,2.1,i%3?gold:'#fff4bd')
    }
    g.globalAlpha=fade*clamp(p*5)
    star(g,0,-8,15+2*Math.cos(t*3))
  }
  window.createChristmasMagic=function({now=()=>new Date(),random=Math.random}={}){
    let nextCheck=0,drift=112,morningYear,active=null,start=0,quietUntil=0,nextWish=0
    function begin(kind,time){
      active=kind;start=time;quietUntil=time+20
      nextWish=time+130+random()*130
    }
    function check(time,visible){
      const date=now(),dec=date.getMonth()===11
      drift=dec&&date.getDate()===24?216:112
      nextCheck=time+30
      if(!visible)return
      if(dec&&date.getDate()===25&&date.getHours()<12&&morningYear!==date.getFullYear()&&!active){
        begin('morning',time+.45);morningYear=date.getFullYear()
      }
      if(!nextWish)nextWish=time+130+random()*130
    }
    return {
      get drift(){return drift},
      get active(){return !!active},
      check,
      cancel(){active=null;nextCheck=0},
      celebrate(time){begin('sleigh',time+.4)},
      shake(time){
        if(active||time<quietUntil)return
        const chance=random()
        if(chance<1/24)begin('sleigh',time+.72)
        else if(chance<1/8)begin('comet',time+.72)
      },
      draw(g,time,cx,cy,radius){
        if(time>=nextCheck)check(time,true)
        if(!active&&time>=nextWish)begin(random()<.2?'sleigh':'comet',time)
        if(!active||time<start)return
        const t=time-start,p=t/(active==='comet'?2.5:6.4)
        if(p>=1){active=null;return}
        g.save()
        g.translate(cx,cy);g.scale(radius/300,radius/300)
        if(active==='morning')morning(g,p,t)
        else crossing(g,p,t,active==='comet')
        g.restore()
      }
    }
  }
})()
