import json, statistics
from playwright.sync_api import sync_playwright, expect
from support import BASE, E, ROOT, launch_browser
DATA=json.loads((ROOT/'dist/data.json').read_text(encoding='utf-8-sig'))
def run():
  with sync_playwright() as p:
    browser=launch_browser(p)
    page=browser.new_page(viewport={'width':1440,'height':1000},device_scale_factor=1)
    errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(BASE)
    expect(page.get_by_role('heading',name='每一口， 都有偏爱。')).to_be_visible()
    expect(page.locator('.drink-card')).to_have_count(50)
    manifest=json.loads((ROOT/'dist/images.json').read_text(encoding='utf-8-sig'))
    expect(page.locator('.image-count')).to_have_count(sum(any(photo['verified'] for photo in entry['images']) for entry in manifest['entries']))
    page.wait_for_timeout(900)
    page.screenshot(path=str(E/'desktop.png'),full_page=True)
    page.screenshot(path=str(E/'desktop-hero.png'))
    expect(page.locator('.perfect-badge')).to_have_count(5)
    assert page.locator('.drink-card[data-score="4.8"] .perfect-badge').count()==0
    for brand in DATA['brands']:
      page.locator('#brands button').filter(has_text=brand['name']).click()
      expect(page.locator('.drink-card')).to_have_count(brand['count'])
      assert page.locator('#random').is_disabled()==(brand['count']==0)
    page.locator('#brands button').filter(has_text='古茗').click()
    expect(page.locator('#empty')).to_be_visible()
    page.wait_for_timeout(400)
    page.screenshot(path=str(E/'empty.png'))
    page.locator('#reset').click(); expect(page.locator('.drink-card')).to_have_count(50)
    page.locator('#perfect').click(); expect(page.locator('.drink-card')).to_have_count(5)
    assert all(float(x)==5 for x in page.locator('.drink-card').evaluate_all('(els)=>els.map(e=>e.dataset.score)'))
    page.locator('#perfect').click()
    page.locator('#search').fill('  葡萄  ')
    expected=[e for e in DATA['entries'] if '葡萄' in e['name'] or '葡萄' in e['brand']]
    expect(page.locator('.drink-card')).to_have_count(len(expected))
    page.locator('#random').click(); expect(page.locator('dialog')).to_be_visible()
    assert page.locator('#detail-name').inner_text() in [e['name'] for e in expected]
    page.keyboard.press('Escape'); expect(page.locator('dialog')).not_to_be_visible()
    expect(page.locator('#random')).to_be_focused()
    for reset in ['#reset', '#empty-reset']:
      page.locator('#search').fill('不存在的饮品'); expect(page.locator('#empty')).to_be_visible()
      page.locator(reset).press('Enter')
      expect(page.locator('#all-mode')).to_be_focused()
      expect(page.locator('#all-mode')).to_be_in_viewport()
    for sort in ['asc','desc','source']:
      page.locator('#sort').select_option(sort)
      actual=page.locator('.drink-card').evaluate_all('(els)=>els.map(e=>e.dataset.id)')
      expected=DATA['entries'] if sort=='source' else sorted(DATA['entries'],key=lambda e:e['score'],reverse=sort=='desc')
      assert actual==[e['id'] for e in expected]
    page.locator('.drink-card').first.focus(); page.keyboard.press('Enter')
    expect(page.locator('dialog')).to_be_visible()
    page.wait_for_timeout(850)
    page.screenshot(path=str(E/'detail.png'))
    page.keyboard.press('Shift+Tab'); expect(page.locator('#detail-source')).to_be_focused()
    page.keyboard.press('Tab'); expect(page.locator('#close-detail')).to_be_focused()
    assert page.evaluate('document.querySelector("dialog").contains(document.activeElement)')
    page.keyboard.press('Escape'); expect(page.locator('.drink-card').first).to_be_focused()
    # A completed normal exit must not leave an invisible dialog after motion is reduced.
    page.emulate_media(reduced_motion='reduce')
    page.locator('.drink-card').first.click()
    expect(page.locator('dialog')).to_have_js_property('open',True)
    expect(page.locator('dialog')).to_have_css('opacity','1')
    expect(page.locator('dialog')).to_have_css('transform','none')
    expect(page.locator('#close-detail')).to_be_focused()
    page.keyboard.press('Escape'); expect(page.locator('dialog')).not_to_be_visible()
    expect(page.locator('.drink-card').first).to_be_focused()
    page.emulate_media(reduced_motion='no-preference')
    for i in range(20):
      page.locator('#search').fill('葡萄' if i%2 else '')
      page.locator('#sort').select_option('asc' if i%2 else 'desc')
    page.locator('#reset').click(); expect(page.locator('.drink-card')).to_have_count(50)
    page.emulate_media(reduced_motion='reduce')
    page.locator('#perfect').click(); expect(page.locator('.drink-card')).to_have_count(5)
    assert page.evaluate('document.getAnimations().filter(a=>a.playState==="running").length')==0
    page.locator('#reset').click(); page.emulate_media(reduced_motion='no-preference')
    # Representative warm workload: 30 filter/sort updates and 12 modal toggles.
    page.evaluate('''() => {window.sample={frames:[],longTasks:[],latencies:[]}; let last=performance.now(); window.frameId=requestAnimationFrame(function tick(now){sample.frames.push(now-last);last=now;window.frameId=requestAnimationFrame(tick)});window.observer=new PerformanceObserver(list=>sample.longTasks.push(...list.getEntries().map(e=>e.duration)));observer.observe({type:'longtask',buffered:false});}''')
    for i in range(30):
      latency=page.evaluate('''async i=>{const start=performance.now();const search=document.querySelector('#search');search.value=i%2?'葡萄':'';search.dispatchEvent(new Event('input'));const sort=document.querySelector('#sort');sort.value=i%2?'asc':'desc';sort.dispatchEvent(new Event('change'));await new Promise(requestAnimationFrame);return performance.now()-start}''',i)
      page.evaluate('(n)=>sample.latencies.push(n)',latency)
      if i<12:
        page.locator('#random').click();page.keyboard.press('Escape')
        expect(page.locator('dialog')).not_to_be_visible()
    metrics=page.evaluate('''()=>{cancelAnimationFrame(frameId);observer.disconnect();return {...sample,payload:performance.getEntriesByType('resource').map(r=>({name:r.name.split('/').pop(),bytes:r.transferSize,duration:r.duration}))}}''')
    frames=metrics['frames']; latencies=metrics['latencies']
    percentile=lambda v,n:sorted(v)[min(len(v)-1,int(len(v)*n))]
    metrics['summary']={'frameIntervalMedianMs':statistics.median(frames),'frameIntervalP95Ms':percentile(frames,.95),'frameIntervalMaxMs':max(frames),'updateLatencyMedianMs':statistics.median(latencies),'updateLatencyP95Ms':percentile(latencies,.95),'longTaskCount':len(metrics['longTasks']),'longTaskMaxMs':max(metrics['longTasks'],default=0)}
    (E/'performance.json').write_text(json.dumps(metrics,indent=2),encoding='utf-8')
    page.locator('#reset').click()
    for width,height in [(1024,900),(390,844),(320,780)]:
      page.set_viewport_size({'width':width,'height':height});page.evaluate('window.scrollTo(0,0)');page.wait_for_timeout(100)
      assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),f'overflow at {width}'
      if width==390:
        page.screenshot(path=str(E/'mobile.png'),full_page=True)
        page.screenshot(path=str(E/'mobile-hero.png'))
        page.evaluate("window.scrollTo({top:document.getElementById('collection').offsetTop,behavior:'instant'})")
        page.screenshot(path=str(E/'mobile-gallery.png'))
        page.locator('.drink-card').first.click();page.wait_for_timeout(850)
        page.screenshot(path=str(E/'mobile-detail.png'));page.keyboard.press('Escape')
        expect(page.locator('dialog')).not_to_be_visible()
      page.locator('#search').fill('益禾堂');expect(page.locator('.drink-card')).to_have_count(next(b['count'] for b in DATA['brands'] if b['name']=='益禾堂'))
      page.locator('#reset').click()
    page.close()
    # Reduced motion also applies on initial load, not only preference changes.
    quiet=browser.new_page(reduced_motion='reduce');quiet.goto(BASE)
    expect(quiet.locator('.drink-card')).to_have_count(50)
    assert quiet.evaluate('document.getAnimations().filter(a=>a.playState==="running").length')==0
    quiet.locator('.drink-card').first.click();quiet.locator('#close-detail').click()
    expect(quiet.locator('dialog')).not_to_be_visible()
    expect(quiet.locator('.drink-card').first).to_be_focused()
    quiet.close()
    # Genuine network failure and retry use the existing data endpoint only.
    failure=browser.new_page(); failure.route('**/data.json',lambda route:route.fulfill(status=503,body='unavailable'))
    failure.goto(BASE);expect(failure.locator('#load-error')).to_be_visible()
    expect(failure.locator('#perfect')).to_be_disabled()
    failure.unroute('**/data.json');failure.locator('#retry').click();expect(failure.locator('.drink-card')).to_have_count(50)
    failure.close()
    assert not errors,errors
    browser.close()
    print(json.dumps({'result':'PASS','checks':'source/brands/search/perfect/sort/random/dialog/keyboard/rapid updates/reduced motion/overflow/error retry','performance':metrics['summary']},ensure_ascii=False))
if __name__=='__main__':run()
