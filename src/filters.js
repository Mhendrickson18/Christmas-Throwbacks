window.createFilters=function({$,panel,esc,notify}){
 const label=(n,f)=>'Pool: '+n+(f.reruns?' picks':' unwatched')
 const active=f=>f.quick||f.kids||f.reruns||f.services.length>0
 function apply(filters){
  if(!filters)window.cheer?.choose(0,'')
  db.setFilters(filters)
  if($('sheet').open)$('sheet').close()
  if(!db.pool().length)notify(db.all.length?'No matching picks. Change filters or include watched episodes.':'Add a show to your rotation in Browse shows.')
  else $('stream').focus({preventScroll:true})
 }
 function open(){
  const f=db.filters
  const flag=(name,title)=>'<label><input type="checkbox" name="'+name+'" '+(f[name]?'checked':'')+'>'+title+'</label>'
  const service=({id,name})=>{
   const n=db.pool({services:[id],reruns:true}).length
   return '<label><input type="checkbox" name="service" value="'+id+'" '+(f.services.includes(id)?'checked':'')+'>'+
    esc(name)+'<small>'+n+'</small></label>'
  }
  const host=panel('filters','Pick filters',
   '<form id="filterForm"><div class="quick">'+flag('quick','Quick watch (under 30m)')+flag('kids','Kid-Friendly')+flag('reruns','Include already watched')+'</div>'+
   '<p class="stats">Two-part stories count as one pick. Quick watch uses each part’s runtime. Kid-Friendly is a suggestion for watching together with a parent.</p>'+
   '<h3>My Streamers</h3><p class="stats">Select any that you have, or leave all clear for every service.</p>'+
   '<div class="streamers">'+destinations.services.map(service).join('')+'</div>'+
   '<p class="stats">Counts show U.S. subscription matches in your rotation, including season and series links. Zero means no confirmed matches. Plans vary. Apple TV purchases and rentals don’t count.</p>'+
   '<div class="actions filterActions"><button type="submit" class="primary" id="applyFilters"></button>'+
   '<button type="button" id="clearFilters">Reset filters</button></div></form>','')
  function read(){
   const form=new FormData($('filterForm'))
   return {services:form.getAll('service'),quick:form.has('quick'),kids:form.has('kids'),reruns:form.has('reruns')}
  }
  function preview(){
   const next=read(),n=db.pool(next).length
   $('applyFilters').textContent='Apply · '+label(n,next)
   $('applyFilters').disabled=!n
   $('clearFilters').classList.toggle('primary',!n)
  }
  host.onchange=preview
  $('filterForm').onsubmit=ev=>{ev.preventDefault();apply(read())}
  $('clearFilters').onclick=()=>apply()
  preview()
 }
 function draw(){
  const f=db.filters,n=db.pool(f).length
  $('pool').textContent=label(n,f)
  $('filters').setAttribute('aria-label','Filters · My Streamers · '+label(n,f))
  $('filters').classList.toggle('active',active(f))
  $('resetFilters').hidden=!!n||!active(f)
  $('shake').hidden=!$('resetFilters').hidden
  $('shake').disabled=!n
  if(!n&&window.cheer?.active()){
   $('resetFilters').hidden=false
   $('resetFilters').textContent='Clear mood'
   $('shake').hidden=true
   return
  }
  if(!n&&!active(f)&&db.all.length){
   $('shake').hidden=true
   $('resetFilters').hidden=false
   $('resetFilters').textContent='Include watched'
  }else $('resetFilters').textContent='Reset filters'
 }
 $('filters').onclick=open
 $('resetFilters').onclick=()=>{
  if(window.cheer?.active()){
   cheer.choose(0,'')
   return apply(db.filters)
  }
  apply(active(db.filters)?undefined:{...db.filters,reruns:true})
 }
 return {open,draw}
}
