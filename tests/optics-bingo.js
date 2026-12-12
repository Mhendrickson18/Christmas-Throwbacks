// Run in an isolated WebView with the review-webkit.m in-memory localStorage fixture.
// Never run this fixture in the user-facing application.
(() => {
  if(typeof qaData==='undefined'||!(qaData instanceof Map)) throw Error('QA storage required');
  const report=window.bingoEvidence={lines:0,labels:0};
  const key='xmas-episodes-bingo-v1', get=()=>JSON.parse(localStorage.getItem(key));
  function verify(condition,message){ if(!condition) throw Error(message) }
  const host=document.createElement('div');
  sheet.replaceChildren(host);
  sheet.style='width:100%;max-width:100%;padding:16px;background:#08140f;color:#fff';
  sheet.showModal();
  let dispose, cells;
  function open(){
    dispose?.();
    dispose=window.openBingo(host,()=>{});
    cells=Array.from(host.querySelectorAll('.tiles button'));
    verify(cells.length===16,'card size');
  }
  qaData.set(key,'{');
  open();verify(new Set(get().c).size===16,'bad storage recovery');
  for(const offset of [0,12]){
    qaData.set(key,JSON.stringify({c:Array.from({length:16},(_,i)=>i+offset),m:[],won:false}));
    open();
    cells.forEach((cell,i)=>{
      verify(cell.textContent===db.tropes[offset+i],'label mismatch');
      verify(cell.scrollWidth<=cell.clientWidth && cell.scrollHeight<=cell.clientHeight,'overflow '+cell.textContent);
    });
  }
  report.labels=28;
  for(const line of [[0,1,2,3],[4,5,6,7],[8,9,10,11],[12,13,14,15],[0,4,8,12],[1,5,9,13],[2,6,10,14],[3,7,11,15],[0,5,10,15],[3,6,9,12]]){
    line.forEach(i=>cells[i].click());
    verify(get().won && host.querySelectorAll('.line').length===4,'win');
    open();verify(host.querySelectorAll('.line').length===4,'reopen');
    line.forEach(i=>cells[i].click());
    verify(!get().won && get().m.length===0,'undo');
    report.lines++;
  }
  cells[1].focus();
  cells[1].dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));
  verify(document.activeElement===cells[5],'down arrow');
  const orig=localStorage.setItem;
  localStorage.setItem=()=>{throw Error('quota')};
  cells[0].click();open();
  verify(!host.querySelector('.warn').hidden && cells[0].getAttribute('aria-pressed')==='true','visit-only marks');
  localStorage.setItem=orig;
  host.querySelector('.warn button').click();
  verify(get().m[0]===0 && host.querySelector('.warn').hidden,'retry');
  host.querySelector('.foot button').click();
  verify(!get().m.length,'deal');
  [0,5,10,15].forEach(i=>cells[i].click());
  report.ok=true;
  return JSON.stringify(report);
})()
