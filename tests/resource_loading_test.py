"""Deterministic resource races; fixture photos are never written to production."""

import json
from playwright.sync_api import expect, sync_playwright
from support import BASE, E, ROOT, launch_browser

DATA = json.loads((ROOT / 'dist' / 'data.json').read_text(encoding='utf-8-sig'))
ENTRY = DATA['entries'][0]
ENTRY_ID = ENTRY['id']


def photo(index, verified=True):
    return {
        'localPath': f'__fixture__/loading-{index}.svg',
        'sourcePage': f'https://example.com/source/{index}',
        'originalUrl': f'https://example.com/original/{index}',
        'sourceTitle': f'Loading test source {index}',
        'sourceKind': 'media',
        'matchedProduct': ENTRY['name'],
        'alt': f'Loading test fixture {index}',
        'verified': verified,
        'width': 400,
        'height': 500,
    }


MANIFEST = {'entries': [
    {
        'entryId': entry['id'],
        'images': [photo(1), photo(2), photo(3), photo(4, False)] if entry['id'] == ENTRY_ID else [],
        'missingReason': '' if entry['id'] == ENTRY_ID else 'Loading test fixture: no matching image.',
    }
    for entry in DATA['entries']
]}
SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="#d6dfcc"/><text x="50" y="250" font-size="24">LOADING TEST ONLY</text></svg>'


def run():
    with sync_playwright() as playwright:
        browser = launch_browser(playwright)
        errors = []

        def page_with_fixtures():
            page = browser.new_page(reduced_motion='reduce')
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.route('**/__fixture__/**', lambda route: route.fulfill(content_type='image/svg+xml', body=SVG))
            return page

        # Holding the request, rather than sleeping, proves ratings do not wait for photos.
        page = page_with_fixtures()
        held = []
        def hold_manifest(route):
            held.append(route)
            page.evaluate('window.manifestRequestHeld = true')
        page.route('**/images.json', hold_manifest)
        page.goto(BASE, wait_until='domcontentloaded')
        expect(page.locator('.drink-card')).to_have_count(50)
        page.wait_for_function('window.manifestRequestHeld === true')
        assert len(held) == 1, 'The manifest request must have started independently.'
        expect(page.locator('#search')).to_be_enabled()
        expect(page.locator('#sort')).to_be_enabled()
        expect(page.locator('#random')).to_be_enabled()
        page.locator('#search').fill(ENTRY['name'])
        page.locator('#sort').select_option('asc')
        card = page.locator(f'.drink-card[data-id="{ENTRY_ID}"]')
        card.evaluate('(node) => window.originalCard = node')
        expect(card.locator('.photo-missing')).to_contain_text('加载')
        assert '待补充' not in card.inner_text()
        card.click()
        expect(page.locator('#detail-name')).to_have_text(ENTRY['name'])
        expect(page.locator('#photo-status')).to_contain_text('加载')
        expect(page.locator('#close-detail')).to_be_focused()
        held.pop().fulfill(json=MANIFEST)
        expect(card.locator('.image-count')).to_have_text('3 张图片')
        expect(page.locator('#photo-counter')).to_have_text('1 / 3')
        expect(page.locator('#photo-thumbnails button')).to_have_count(3)
        expect(page.locator('#photo-status')).not_to_be_visible()
        expect(page.locator('#close-detail')).to_be_focused()
        assert card.evaluate('(node) => node === window.originalCard')
        assert page.locator('#search').input_value() == ENTRY['name']
        assert page.locator('#sort').input_value() == 'asc'
        assert page.locator('#photo-source').get_attribute('href') == 'https://example.com/source/1'
        assert page.locator('img[src*="loading-4"]').count() == 0
        page.keyboard.press('Escape')
        expect(card).to_be_focused()
        page.screenshot(path=str(E / 'manifest-late-fixture.png'))
        page.close()

        # Keep an already opened detail alive through a failed manifest and retry.
        retry = page_with_fixtures()
        retry.route('**/images.json', lambda route: route.fulfill(status=503, body='fixture failure'))
        retry.goto(BASE)
        expect(retry.locator('.drink-card')).to_have_count(50)
        expect(retry.locator('#images-error')).to_be_visible()
        retry.locator('#search').fill(ENTRY['name'])
        retry.locator('#sort').select_option('source')
        retry_card = retry.locator(f'.drink-card[data-id="{ENTRY_ID}"]')
        retry_card.evaluate('(node) => window.originalCard = node')
        retry_card.click()
        expect(retry.locator('#photo-status')).to_contain_text('失败')
        retry.keyboard.press('Escape')
        expect(retry_card).to_be_focused()
        retry.unroute('**/images.json')
        retry_held = []
        def hold_retry(route):
            retry_held.append(route)
            retry.evaluate('window.retryRequestHeld = true')
        retry.route('**/images.json', hold_retry)
        retry.locator('#images-retry').click()
        expect(retry.locator('#images-retry')).to_be_disabled()
        retry.wait_for_function('window.retryRequestHeld === true')
        assert len(retry_held) == 1
        retry_card.click()
        expect(retry.locator('#photo-status')).to_contain_text('加载')
        expect(retry.locator('#close-detail')).to_be_focused()
        retry_held.pop().fulfill(json=MANIFEST)
        expect(retry.locator('#images-error')).not_to_be_visible()
        expect(retry_card.locator('.image-count')).to_have_text('3 张图片')
        expect(retry.locator('#photo-counter')).to_have_text('1 / 3')
        expect(retry.locator('#photo-status')).not_to_be_visible()
        expect(retry.locator('#close-detail')).to_be_focused()
        assert retry_card.evaluate('(node) => node === window.originalCard')
        assert retry.locator('#search').input_value() == ENTRY['name']
        assert retry.locator('#sort').input_value() == 'source'
        retry.keyboard.press('Escape')
        expect(retry_card).to_be_focused()
        retry.close()

        # An image failure cannot claim ratings remain browsable before ratings exist.
        dual = page_with_fixtures()
        requests = {'ratings': 0, 'images': 0}
        held_ratings = []
        modes = {'ratings': 'error', 'images': 'error'}

        def ratings_route(route):
            requests['ratings'] += 1
            if modes['ratings'] == 'hold':
                held_ratings.append(route)
                dual.evaluate('window.ratingsRetryHeld = true')
            else:
                route.fulfill(status=503, body='fixture ratings unavailable')

        def images_route(route):
            requests['images'] += 1
            if modes['images'] == 'ready':
                route.fulfill(json=MANIFEST)
            else:
                route.fulfill(status=503, body='fixture images unavailable')

        dual.route('**/data.json', ratings_route)
        dual.route('**/images.json', images_route)
        with dual.expect_response(lambda response: response.url.endswith('/images.json')):
            dual.goto(BASE)
        expect(dual.locator('#load-error')).to_be_visible()
        expect(dual.locator('#images-error')).not_to_be_visible()
        expect(dual.locator('#search')).to_be_disabled()
        assert requests == {'ratings': 1, 'images': 1}, requests
        modes['ratings'] = 'hold'
        dual.locator('#retry').click()
        dual.wait_for_function('window.ratingsRetryHeld === true')
        expect(dual.locator('#loading')).to_be_visible()
        expect(dual.locator('#images-error')).not_to_be_visible()
        assert requests == {'ratings': 2, 'images': 1}, requests
        held_ratings.pop().fulfill(json=DATA)
        expect(dual.locator('.drink-card')).to_have_count(50)
        expect(dual.locator('#load-error')).not_to_be_visible()
        expect(dual.locator('#images-error')).to_be_visible()
        expect(dual.locator('#search')).to_be_enabled()
        assert requests == {'ratings': 2, 'images': 1}, requests
        modes['images'] = 'ready'
        dual.locator('#images-retry').click()
        expect(dual.locator('.image-count')).to_have_count(1)
        expect(dual.locator('#images-error')).not_to_be_visible()
        assert requests == {'ratings': 2, 'images': 2}, requests
        dual.close()

        # Syntactically valid but malformed resources use the same visible retry paths.
        for resource, payload, error_id, retry_id in [
            ('data.json', {'entries': [], 'brands': 'invalid'}, 'load-error', 'retry'),
            ('images.json', {'entries': None}, 'images-error', 'images-retry'),
        ]:
            malformed = page_with_fixtures()
            malformed.route(f'**/{resource}', lambda route: route.fulfill(json=payload))
            malformed.goto(BASE)
            expect(malformed.locator(f'#{error_id}')).to_be_visible()
            if resource == 'data.json':
                expect(malformed.locator('#search')).to_be_disabled()
            else:
                expect(malformed.locator('.drink-card')).to_have_count(50)
                expect(malformed.locator('#search')).to_be_enabled()
            malformed.unroute(f'**/{resource}')
            if resource == 'images.json':
                malformed.route('**/images.json', lambda route: route.fulfill(json=MANIFEST))
            malformed.locator(f'#{retry_id}').click()
            expect(malformed.locator(f'#{error_id}')).not_to_be_visible()
            expect(malformed.locator('.drink-card')).to_have_count(50)
            if resource == 'images.json':
                expect(malformed.locator('.image-count')).to_have_count(1)
            malformed.close()

        # A pending lazy cover must not share/shrink its frame with loading text.
        for width in [390, 1440]:
            cover = page_with_fixtures()
            cover.set_viewport_size({'width': width, 'height': 844})
            cover.route('**/images.json', lambda route: route.fulfill(json=MANIFEST))
            held_cover = []

            def hold_cover(route):
                held_cover.append(route)
                cover.evaluate('window.coverRequestHeld = true')

            cover.route('**/__fixture__/loading-1.svg', hold_cover)
            cover.goto(BASE)
            cover_card = cover.locator(f'.drink-card[data-id="{ENTRY_ID}"]')
            expect(cover_card.locator('.image-count')).to_have_text('3 张图片')
            cover_card.scroll_into_view_if_needed()
            cover.wait_for_function('window.coverRequestHeld === true')
            status = cover_card.locator('.photo-missing')
            expect(status).to_be_visible()
            expect(status).to_have_text('商品图片加载中')
            measure = '''card => {
                const rect = node => { const r=node.getBoundingClientRect(); return [r.x,r.y,r.width,r.height] };
                const status=card.querySelector('.photo-missing'), text=document.createRange();
                text.selectNodeContents(status);
                return {frame:rect(card.querySelector('.card-visual')),image:rect(card.querySelector('.card-photo')),text:rect(text)};
            }'''
            before = cover_card.evaluate(measure)
            frame, image, text = before['frame'], before['image'], before['text']
            assert all(abs(a - b) <= 0.5 for a, b in zip(frame, image)), (width, before)
            assert text[0] >= frame[0] and text[1] >= frame[1], (width, before)
            assert text[0] + text[2] <= frame[0] + frame[2] and text[1] + text[3] <= frame[1] + frame[3], (width, before)
            assert abs(text[0] + text[2] / 2 - frame[0] - frame[2] / 2) <= 3, (width, before)
            assert abs(text[1] + text[3] / 2 - frame[1] - frame[3] / 2) <= 3, (width, before)
            assert len(held_cover) == 1
            held_cover.pop().fulfill(content_type='image/svg+xml', body=SVG)
            cover_card.locator('.card-photo').evaluate('(image) => image.decode()')
            expect(status).not_to_be_visible()
            after = cover_card.evaluate(measure)
            assert all(abs(a - b) <= 0.5 for a, b in zip(after['frame'], after['image'])), (width, after)
            assert all(abs(a - b) <= 0.5 for a, b in zip(frame, after['frame'])), (width, before, after)
            assert all(abs(a - b) <= 0.5 for a, b in zip(image, after['image'])), (width, before, after)
            cover.close()

        assert not errors, errors
        browser.close()
    print('PASS resource loading: independent ratings, late manifest, open-detail retry, stable cards/focus/filters, verified-only images, isolated dual-failure retries, malformed resource retries; fixture-only evidence')


if __name__ == '__main__':
    run()
