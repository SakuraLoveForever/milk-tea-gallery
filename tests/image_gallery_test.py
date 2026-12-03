import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1];E=ROOT/'evidence';E.mkdir(exist_ok=True)
DATA=json.loads((ROOT/'dist/data.json').read_text(encoding='utf-8-sig'))
IDS=[e['id'] for e in DATA['entries'][:5]]
# Fixture-only images. These URLs and SVGs never enter the real manifest or assets.
def photo(i,verified=True):
 return dict(localPath=f'__fixture__/photo-{i}.svg',sourcePage=f'https://example.com/source/{i}',originalUrl=f'https://example.com/original/{i}',sourceTitle=f'Fixture source {i}',sourceKind=['official','official-partner','media','user'][i%4],matchedProduct='fixture only',alt=f'Fixture view {i}',verified=verified,width=400,height=500)
MANIFEST={'entries':[{'entryId':IDS[0],'images':[],'missingReason':'Fixture: no matching image'},{'entryId':IDS[1],'images':[photo(0)]},{'entryId':IDS[2],'images':[photo(1),photo(2),photo(3),photo(4,False)]},{'entryId':IDS[3],'images':[photo(9)]},{'entryId':IDS[4],'images':[photo(10),photo(11),photo(12),photo(13)]}]}
def run():
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True)
  context=browser.new_context(viewport={'width':1440,'height':1000},reduced_motion='reduce',has_touch=True)
  context.route('**/images.json',lambda r:r.fulfill(json=MANIFEST))
  broken={'value':True}
  def image_route(route):
   if 'photo-9.' in route.request.url and broken['value']:return route.fulfill(status=404,body='fixture missing')
   route.fulfill(content_type='image/svg+xml',body='<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="#d6dfcc"/><text x="60" y="250" font-size="24">TEST FIXTURE ONLY</text></svg>')
  context.route('**/__fixture__/**',image_route)
  page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto('http://127.0.0.1:4173');expect(page.locator('.drink-card')).to_have_count(50)
  card=lambda i:page.locator(f'.drink-card[data-id="{IDS[i]}"]')
  expect(card(0).locator('.photo-missing')).to_have_text('商品图片待补充')
  expect(card(1).locator('.image-count')).to_have_text('1 张图片')
  expect(card(2).locator('.image-count')).to_have_text('3 张图片')
  assert card(1).locator('img').get_attribute('loading')=='lazy'
  assert page.locator('.drink-card svg use[href="#mini-cup"]').count()==0
  card(0).click();expect(page.locator('#photo-status')).to_have_text('商品图片待补充')
  expect(page.locator('#photo-source')).not_to_be_visible();expect(page.locator('#photo-controls')).not_to_be_visible()
  page.keyboard.press('Escape');expect(card(0)).to_be_focused()
  card(1).click();expect(page.locator('#photo-counter')).to_have_text('1 / 1')
  expect(page.locator('#photo-status')).not_to_be_visible();expect(page.locator('#photo-controls')).not_to_be_visible()
  assert page.locator('#photo-source').get_attribute('href')=='https://example.com/source/0'
  expect(page.locator('#photo-source-kind')).to_have_text('品牌官方')
  page.keyboard.press('Escape');card(2).click();expect(page.locator('#photo-thumbnails button')).to_have_count(3)
  expect(page.locator('#photo-counter')).to_have_text('1 / 3')
  page.locator('#photo-next').click();expect(page.locator('#photo-counter')).to_have_text('2 / 3')
  assert page.locator('#photo-source').get_attribute('href')=='https://example.com/source/2'
  page.locator('#photo-thumbnails button').nth(2).click();expect(page.locator('#photo-counter')).to_have_text('3 / 3')
  page.locator('#photo-gallery').focus();page.keyboard.press('ArrowLeft');expect(page.locator('#photo-counter')).to_have_text('2 / 3')
  page.keyboard.press('Home');expect(page.locator('#photo-counter')).to_have_text('1 / 3')
  page.locator('#photo-stage').dispatch_event('pointerdown',{'pointerType':'touch','clientX':250,'clientY':150})
  page.locator('#photo-stage').dispatch_event('pointerup',{'pointerType':'touch','clientX':80,'clientY':155})
  expect(page.locator('#photo-counter')).to_have_text('2 / 3')
  for i in range(24):page.locator('#photo-next').click()
  expect(page.locator('#photo-counter')).to_have_text('2 / 3')
  page.locator('#close-detail').focus();page.keyboard.press('Shift+Tab');expect(page.locator('#detail-source')).to_be_focused()
  page.keyboard.press('Tab');expect(page.locator('#close-detail')).to_be_focused()
  page.keyboard.press('Escape');card(4).click();expect(page.locator('#photo-thumbnails button')).to_have_count(4)
  page.locator('#photo-thumbnails button').nth(3).click();expect(page.locator('#photo-counter')).to_have_text('4 / 4')
  page.keyboard.press('Escape');card(3).click();expect(page.locator('#photo-status')).to_have_text('商品图片加载失败')
  expect(page.locator('#photo-retry')).to_be_visible();broken['value']=False;page.locator('#photo-retry').click()
  expect(page.locator('#photo-status')).not_to_be_visible();assert page.locator('#photo-stage img').evaluate('(img)=>img.naturalWidth')>0
  page.keyboard.press('Escape')
  page.set_viewport_size({'width':390,'height':844});card(2).click();expect(page.locator('#photo-counter')).to_have_text('1 / 3')
  assert page.evaluate('document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth')
  page.locator('#photo-next').click();expect(page.locator('#photo-counter')).to_have_text('2 / 3')
  expect(page.locator('#photo-status')).not_to_be_visible()
  assert page.locator('#photo-stage img').evaluate('(img)=>img.naturalWidth')>0
  page.screenshot(path=str(E/'image-gallery-fixture-mobile.png'))
  page.keyboard.press('Escape');page.set_viewport_size({'width':1440,'height':1000});card(2).click()
  expect(page.locator('#photo-status')).not_to_be_visible()
  page.screenshot(path=str(E/'image-gallery-fixture-desktop.png'));page.keyboard.press('Escape')
  # Manifest network errors must preserve ratings, expose an explicit retry, and recover.
  failure=browser.new_page(reduced_motion='reduce');failure.route('**/images.json',lambda r:r.fulfill(status=503,body='fixture unavailable'))
  failure.goto('http://127.0.0.1:4173');expect(failure.locator('.drink-card')).to_have_count(50)
  expect(failure.locator('#images-error')).to_be_visible();failure.unroute('**/images.json')
  failure.route('**/images.json',lambda r:r.fulfill(json=MANIFEST));failure.locator('#images-retry').click()
  expect(failure.locator('#images-error')).not_to_be_visible();expect(failure.locator('.image-count')).to_have_count(4)
  assert not errors,errors
  browser.close();print('PASS image gallery: 0/1/3/4 verified images, cover counts, source, keyboard/touch, rapid switch, load failure/retry, manifest failure/retry, mobile, reduced motion; fixture-only evidence')
if __name__=='__main__':run()
