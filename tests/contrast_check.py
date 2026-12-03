import json
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True)
    page=browser.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce')
    page.goto('http://127.0.0.1:4173');page.locator('.drink-card').first.wait_for()
    samples=page.evaluate('''() => {
      const selectors=['.hero-description','.hero-footnote','.site-header nav a','.button.primary','.text-button','.stat span','.snapshot small','.search-box input','.sort-box select','.brand-filters button','.card-name','.card-brand','.card-detail','.photo-missing','.gallery-end p','footer p'];
      const rgb=v=>v.match(/[\\d.]+/g).map(Number);
      const luminance=c=>c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
      return selectors.map(selector=>{
        const el=document.querySelector(selector),style=getComputedStyle(el);let node=el,bg;
        while(node){const candidate=rgb(getComputedStyle(node).backgroundColor);if(candidate.length===3 || candidate[3]===1){bg=candidate;break}node=node.parentElement}
        const fg=rgb(style.color);const a=luminance(fg),b=luminance(bg);
        return {selector,color:style.color,background:bg.slice(0,3),ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
      });
    }''')
    (ROOT/'evidence/contrast.json').write_text(json.dumps(samples,indent=2),encoding='utf-8')
    assert all(s['ratio']>=4.5 for s in samples),samples
    browser.close()
    print(f"PASS {len(samples)} representative computed text styles; minimum contrast {min(s['ratio'] for s in samples):.2f}:1")

