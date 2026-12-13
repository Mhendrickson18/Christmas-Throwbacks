"""Local Chromium tests. No streaming requests or external accounts."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    for name in ('index.html','Christmas-Throwbacks.html'):
        errors=[]
        p=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce')
        p.set_default_timeout(5000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route('https://**/*',lambda r:r.abort())
        p.goto((root/name).as_uri())
        first=p.get_attribute('#stream','href')
        p.reload()
        assert first.startswith('https://') and first==p.get_attribute('#stream','href')
        assert p.evaluate("""()=>{
          const ids=new Set(season.lights.map(row=>row.id))
          return ids.size===90&&[...ids].every(id=>{
            const ep=db.all.find(e=>e.id===id), info=cheerData[id]
            return info.level>=1&&info.level<=5&&info.moods.length&&
             info.moods.every(k=>Object.hasOwn(cheer.moods,k))&&
             info.moods.includes('kids')===ep.vibes.includes('Kid-Friendly')
          })
        }""")
        for mood in ['kids','adults','music','nostalgia','feels','laugh']:
            p.evaluate('localStorage.clear();sessionStorage.clear()')
            p.reload()
            opener=p.evaluate("db.pick.id")
            p.tap('#tune')
            p.tap('[data-mood="'+mood+'"]')
            assert not p.is_visible('#sheet')
            p.reload()
            assert p.evaluate("""([mood,opener])=>{
                const pool=db.pool(), seen=new Set(pool.filter(e=>e.id===opener).map(e=>e.id)), remaining=pool.length-seen.size
                if(!pool.length||cheer.state.mood!==mood)return false
                for(let i=0;i<remaining;i++){
                  if(!cheerData[db.pick.id].moods.includes(mood)||stream.href!==db.links(db.pick)[0].url)return false
                  seen.add(db.pick.id)
                  if(i+1<remaining)db.shake()
                }
                return seen.size===pool.length
            }""",[mood,opener]),mood
        p.tap('#tune')
        p.tap('#anyCheer')
        assert p.evaluate('!cheer.active()&&db.pool().length===90')
        p.tap('#tune')
        p.tap('[data-level="1"]')
        p.tap('[data-mood="kids"]')
        assert p.is_disabled('#spinCheer') and p.is_visible('#sheet')
        p.tap('[data-level="3"]')
        p.tap('#spinCheer')
        assert p.evaluate('db.pool().length===2&&cheer.matches(db.pick)')
        p.tap('#watch');p.wait_for_timeout(480);p.tap('#watch')
        assert p.is_visible('#resetFilters')
        p.tap('#resetFilters')
        assert p.evaluate('db.pool().length===88&&!cheer.active()')
        p.evaluate("db.select('the-west-wing-3-9')")
        p.wait_for_timeout(480)
        p.tap('#watch')
        p.tap('#rule')
        assert p.inner_text('#courtEpisode')=='Bartlet for America'
        p.tap('[data-ruling="yes"]')
        p.tap('[data-done]')
        p.reload()
        assert p.evaluate("cheer.rating({id:'the-west-wing-3-9'})===4")
        p.tap('#undo')
        assert p.evaluate("!db.watched('the-west-wing-3-9')")
        p.evaluate("db.select('the-west-wing-3-9')")
        p.tap('#more')
        p.tap('[data-do^="court:"]')
        p.tap('[data-clear]')
        p.keyboard.press('Escape')
        assert p.evaluate("cheer.rating({id:'the-west-wing-3-9'})===1")
        assert p.is_visible('#sheet') and not errors,errors
        print('PASS',name,'all six full mood pools, ratings, reload, level crossover, empty pool, recovery, Court, undo and clearing a verdict')
        p.close()
    browser.close()
