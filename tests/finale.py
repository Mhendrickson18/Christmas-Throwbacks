"""Test the actual game and archive in both release formats. Only synthetic progress."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
 for filename in ['index.html','Christmas-Throwbacks.html']:
  errors=[]
  p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce')
  p.set_default_timeout(5000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('https://**/*',lambda r:r.abort())
  p.goto((root/filename).as_uri())
  def card():
   p.tap('#lights');p.tap('[data-do=capsule]')
  card()
  assert 'first bulb' in p.inner_text('#cardPreview')
  p.tap('[data-do=close]')
  p.tap('#browse');p.tap('[data-do=showdown]')
  assert p.locator('#showdown .sdCards button').count()==2
  p.tap('[data-flip]')
  title=p.inner_text('[data-pick="1"] b')
  p.tap('[data-pick="1"]')
  assert p.inner_text('#episode')==title and p.evaluate('db.lightBits().size===0')
  assert p.evaluate('stream.href===db.links(db.pick,db.nextPart(db.pick))[0].url')
  p.evaluate("db.select('the-west-wing-3-9')")
  p.tap('#watch');p.tap('#rule');p.tap('[data-ruling=no]');p.tap('[data-dispute]')
  assert 'three seconds' in p.inner_text('#showdown')
  p.tap('#showdown [data-close]')
  p.evaluate("db.mark('the-office-3-10',true); db.enable('the-office',false)")
  card()
  p.wait_for_selector('#cardPreview canvas')
  assert '3 episodes' in p.get_attribute('#cardPreview canvas','aria-label')
  p.get_by_text('Keep for next Christmas',exact=True).tap()
  assert p.evaluate('capsule.archive()[0].card.count===3')
  with p.expect_download() as result:p.get_by_text('Save picture',exact=True).tap()
  blob=result.value.path().read_bytes()
  assert blob[:4]==b'\x89PNG' and int.from_bytes(blob[16:20],'big')==1080
  p.tap('[data-do=progress]')
  p.tap('[data-do=seasonReset]');p.tap('#confirmReset')
  assert p.evaluate('db.lightBits().size===0')
  p.reload();card()
  p.locator('.capsuleTabs button').last.tap()
  assert '3 episodes' in p.locator('#cardPreview canvas').get_attribute('aria-label')
  p.get_by_text('Remove saved card',exact=True).tap()
  p.get_by_text('Confirm removal',exact=True).tap()
  assert p.evaluate('capsule.archive().length===0')
  assert not errors,errors
  print('PASS',filename,'Showdown, Court, progress, postcard PNG, reset, saved archive, deletion')
  p.close()
 b.close()
