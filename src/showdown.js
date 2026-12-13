// A single-device tiebreaker. Nothing in this round writes to family progress.
;window.openShowdown = function openShowdown(options){
  'use strict'
  const {first,choose}=options
  if(document.getElementById('showdown')?.open)return
  const dialog=document.createElement('dialog')
  dialog.id='showdown'
  dialog.setAttribute('aria-labelledby','sdTitle')
  dialog.innerHTML=`
    <header><span>★ &nbsp; Christmas Court &nbsp; ★</span>
      <button data-close aria-label="Close Showdown">×</button></header>
    <h2 id="sdTitle">Christmas Showdown</h2>
    <div class="sdStage"></div>`
  const get=selector=>dialog.querySelector(selector)
  const stage=get('.sdStage')
  const teams=['Holly','Ivy']
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const goal=reduced?'Count three seconds in your head. Closest to 3.00 wins.':'Stop the snowball in the gold ring. Closest to the center wins.'
  const scores=[]
  let pair=[],frame=0
  const close=()=>{cancelAnimationFrame(frame);dialog.close()}
  get('[data-close]').onclick=close
  dialog.onclose=()=>{cancelAnimationFrame(frame);dialog.remove()}
  dialog.onkeydown=ev=>{
    ev.stopPropagation()
    if(ev.repeat&&['Enter',' '].includes(ev.key))ev.preventDefault()
    if(ev.target.tagName==='INPUT'&&['ArrowLeft','ArrowRight'].includes(ev.key))return
    if(!['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(ev.key))return
    ev.preventDefault()
    const nodes=[...dialog.querySelectorAll('button,input')]
    const step=ev.key==='ArrowDown'||ev.key==='ArrowRight'?1:-1
    nodes[(nodes.indexOf(document.activeElement)+step+nodes.length)%nodes.length].focus()
  }
  const view=(html,focus)=>{
    stage.innerHTML=html
    dialog.scrollTop=0
    get(focus)?.focus({preventScroll:true})
  }
  const text=(node,tag,content)=>{
    const child=document.createElement(tag)
    child.textContent=content
    node.append(child)
  }
  // Recheck the pool at handoff. Another tab may have watched or disabled a finalist.
  const eligible=(ep,rows)=>rows.find(e=>e.id===ep?.id&&e.title===ep.title&&e.show.title===ep.show.title)
  function handoff(ep){
    const current=eligible(ep,window.db.pool())
    if(!current)return setup('Your picks changed. Choose from the current pool.')
    close()
    choose(current)
  }
  function setup(message=''){
    scores.length=0
    const rows=window.db.pool()
    if(rows.length<2){
      view(`<p>Showdown takes two picks. ${rows.length?'Only one fits tonight’s settings.':'Try a different mood or change your filters.'}</p>
        <button class="sdMain" data-leave>${rows.length?'Choose the only pick':'Close Showdown'}</button>`,'[data-leave]')
      if(rows.length)get('[data-leave]').textContent='Choose '+rows[0].title
      get('[data-leave]').onclick=()=>rows.length?handoff(rows[0]):close()
      return
    }
    const a=eligible(pair[0],rows)||eligible(first,rows)||rows[0]
    const opponents=rows.filter(ep=>ep.id!==a.id)
    const others=opponents.filter(ep=>ep.show.id!==a.show.id)
    const draw=others.length?others:opponents
    pair=[a,eligible(pair[1],opponents)||draw[Math.floor(Math.random()*draw.length)]]
    board(message||'Pick a favorite for each team.',false)
  }
  function board(message,final){
    view(`<p class="sdMessage" role="status"></p><div class="sdCards"></div>
      ${final?'<p>Winner chooses either episode.</p><button data-again>Play again</button>':
       '<p>'+goal+'</p><button class="sdMain" data-start>Start · Team Holly</button><button data-flip>Or flip a coin</button>'}`,'.sdMessage')
    get('.sdMessage').textContent=message
    pair.forEach((ep,i)=>{
      const card=document.createElement('button')
      card.dataset[final?'pick':'change']=i
      text(card,'strong','Team '+teams[i])
      const image=document.createElement('img')
      image.src=window.asset('assets/'+window.globePlate(ep)+'.webp')
      image.alt=''
      card.append(image)
      text(card,'small',ep.show.title)
      text(card,'b',ep.title)
      text(card,'span',final?'Choose this':'Change')
      get('.sdCards').append(card)
      card.onclick=()=>final?handoff(ep):roster(i)
    })
    if(final)get('[data-again]').onclick=()=>setup()
    else{
      get('[data-start]').onclick=()=>play(0)
      get('[data-flip]').onclick=()=>board('Coin toss · Team '+teams[Math.floor(Math.random()*2)]+' wins!',true)
    }
    get(final?'[data-pick]':'[data-start]').focus({preventScroll:true})
  }
  function roster(side){
    view(`<div class="sdPicker"><button data-back>‹ Back</button>
      <label>Team ${teams[side]}’s pick<input type="search" placeholder="Show or episode" autocomplete="off"></label>
      <div class="sdList"></div></div>`,'input')
    get('[data-back]').onclick=()=>setup()
    const field=get('input'),list=get('.sdList')
    const rows=window.db.pool().filter(e=>e.id!==pair[1-side].id)
      .sort((a,b)=>a.show.title.localeCompare(b.show.title)||a.title.localeCompare(b.title))
    const normalize=s=>s.toLowerCase().replace(/['’]/g,'').trim()
    field.oninput=()=>{
      list.replaceChildren()
      for(const ep of rows){
        if(!normalize(ep.show.title+' '+ep.title+' '+ep.display).includes(normalize(field.value)))continue
        const option=document.createElement('button')
        text(option,'small',ep.show.title+' · '+ep.display)
        text(option,'b',ep.title)
        option.onclick=()=>{pair[side]=ep;setup()}
        list.append(option)
      }
      list.scrollTop=0
      if(!list.childElementCount)text(list,'p','No match in this pool. The other team’s pick is reserved.')
    }
    field.oninput()
  }
  function play(turn){
    view(`<h3 role="status">Team ${teams[turn]}</h3><p>${goal}</p>
      <div class="sdTrack" aria-hidden="true"><i></i></div>
      <button class="sdMain" data-stop>Stop</button>`,'[data-stop]')
    const track=get('.sdTrack')
    const start=performance.now()
    let position=.5
    // Score the last painted position rather than extrapolating past what a player saw.
    function move(){
      const phase=((performance.now()-start)%3200)/1600
      position=1-Math.abs(1-phase)
      track.style.setProperty('--ball',position*100+'%')
      frame=requestAnimationFrame(move)
    }
    if(!reduced)move()
    get('[data-stop]').onclick=()=>{
      cancelAnimationFrame(frame)
      const elapsed=performance.now()-start
      scores[turn]=reduced?Math.round(elapsed/10):Math.round(200*Math.abs(position-.5))
      const result=s=>reduced?(s/100).toFixed(2)+' seconds':s===0?'Bullseye!':s+'% off center'
      if(!turn){
        view(`<h3>Team Holly</h3><p>${result(scores[0])}</p><p>Pass the phone to Team Ivy.</p>
          <button class="sdMain" data-start>Start · Team Ivy</button>`,'[data-start]')
        get('[data-start]').onclick=()=>play(1)
        return
      }
      const distance=s=>reduced?Math.abs(s-300):s
      const difference=distance(scores[0])-distance(scores[1])
      const summary='Holly · '+result(scores[0])+' &nbsp; / &nbsp; Ivy · '+result(scores[1])
      if(!difference){
        view(`<h3>It’s a tie!</h3><p>${summary}</p><button class="sdMain" data-again>Play again</button>
          <button data-flip>Or flip a coin</button>`,'[data-again]')
        get('[data-again]').onclick=()=>play(0)
        get('[data-flip]').onclick=()=>board('Coin toss · Team '+teams[Math.floor(Math.random()*2)]+' wins!',true)
      }else{
        board('Team '+teams[difference<0?0:1]+' wins!',true)
        get('.sdMessage').insertAdjacentHTML('afterend','<p class="sdResult">'+summary+'</p>')
      }
    }
  }
  document.body.append(dialog)
  dialog.showModal()
  setup()
}
