"""Matched localhost trials. Run from a checkout with d9d6bfd in its history.
Every outbound request is intercepted. Timings are browser checkpoints, not playback.
"""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
import json, os, subprocess, time, tarfile, io, random

root = Path(__file__).resolve().parents[1]
pin = os.getenv("BASELINE_PIN", "d9d6bfd85649219c401a0b1c88d8a0a8b5806c8a")
samples = []
viewports = [(375, 630), (390, 844), (768, 1024), (1366, 768), (1920, 1080)]
init = """
document.addEventListener('DOMContentLoaded', () => {
  const stream=document.querySelector('#stream')
  const usable=()=> {
    const r=stream.getBoundingClientRect()
    return !!db.pick && r.bottom<=innerHeight && r.top>=0 &&
      document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===stream &&
      stream.href===db.links(db.pick)[0].url
  }
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    window.bootCheck={ms:performance.now(),ok:usable()}
  }))
  let t,id
  document.addEventListener('click',ev=>{
    if(ev.target.closest('#globe')){ t=performance.now();id=db.pick.id }
  },true)
  document.addEventListener('click', ev=>{
    if(ev.target.closest('#globe')){
      const ok=usable()&&db.pick.id!==id
      window.newPick={ms:performance.now()-t,ok}
    }
    if(ev.target.closest('#stream'))window.depart=performance.timeOrigin+performance.now()
  }, false)
})
"""
# Server variant models delayed HTML and failed image requests, no API responses.
class Host(SimpleHTTPRequestHandler):
    target = None
    def __init__(self,*args,**kwargs):
        super().__init__(*args, directory=self.target, **kwargs)
    def do_GET(self):
        if self.path=='/?delay':
            time.sleep(.4)
        if self.path.startswith('/api/'):
            return self.send_error(503)
        return super().do_GET()
    def log_message(self, *args): pass

def host(directory):
    handler=type("Root",(Host,),dict(target=str(directory)))
    server=ThreadingHTTPServer(('127.0.0.1',0),handler)
    server.handle_error=lambda *a:None
    Thread(target=server.serve_forever,daemon=True).start()
    return server

def trial(browser, server, version, size, mode):
    w,h=size
    url=f'http://127.0.0.1:{server.server_port}/'
    mobile=w<900
    context=browser.new_context(viewport=dict(width=w,height=h),has_touch=mobile,is_mobile=mobile,
                                reduced_motion='reduce' if mode=='reduced' else 'no-preference')
    intercepted=[]
    def handle(route):
        target=route.request.url
        if not target.startswith(url):
            intercepted.append((target, time.time()*1000))
            return route.fulfill(body="Provider navigation intercepted",content_type='text/html')
        if mode=='delayed' and route.request.resource_type=='image': return route.abort()
        route.continue_()
    context.route('**/*',handle)
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script(init)
    page.set_default_timeout(6000)
    page.goto(url+('?delay' if mode=='delayed' else ''),wait_until='domcontentloaded')
    page.wait_for_function('!!window.bootCheck')
    ready=page.evaluate('bootCheck')
    assert ready['ok'] and not intercepted,(version,mode,size,ready,intercepted)
    out=dict(version=version,size=size,mode=mode,openMs=round(ready['ms'],1))
    for phase in ['initial','surprise']:
        if phase=='surprise':
            globe=page.locator('#globe')
            globe.tap() if mobile else globe.click()
            t=page.evaluate('newPick')
            assert t['ok'],(version,mode,size,t)
            out['newPickMs']=round(t['ms'],1)
        a=page.locator('#stream')
        href=a.get_attribute('href')
        with page.expect_popup() as pop:
            a.tap() if mobile else a.click()
        assert href==pop.value.url==intercepted[-1][0]
        out[phase+'ToInterceptMs']=round(intercepted[-1][1]-page.evaluate('depart'),1)
        pop.value.close()
        page.bring_to_front()
        assert not page.evaluate('db.all.some(e=>db.watched(e.id))')
    # Fixed episode for comparable completion/feedback results.
    page.evaluate("db.select('the-office-2-10')")
    page.locator('#watch').click()
    out.update(page.evaluate("""()=>{const s=document.getElementById('shake'),r=s.getBoundingClientRect()
      return {shakeClear:s.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),
              advanced:db.pick.id!=='the-office-2-10',mark:db.watched('the-office-2-10')}}"""))
    assert out['mark'] and not errors,(out,errors)
    if version=='candidate':assert out['advanced'] and out['shakeClear'],out
    samples.append(out)
    context.close()

with TemporaryDirectory() as tmp,sync_playwright() as p:
    if not os.getenv('BASELINE_ROOT'):
        archive=subprocess.check_output(['git','archive',pin,'index.html','assets'],cwd=root)
        with tarfile.open(fileobj=io.BytesIO(archive)) as src:src.extractall(tmp,filter='data')
    servers={'baseline':host(os.getenv('BASELINE_ROOT',tmp)),'candidate':host(root)}
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True)
    try:
        jobs=[(v,size,m) for size in viewports for m in ['regular','reduced','delayed'] for v in servers]
        random.Random(12).shuffle(jobs)
        for v,size,m in jobs:trial(browser,servers[v],v,size,m)
        print(json.dumps(dict(chromium=browser.version,pin=pin,trials=samples),indent=2))
    finally:
        browser.close()
        for s in servers.values():s.shutdown()
