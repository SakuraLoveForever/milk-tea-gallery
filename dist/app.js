import { selectEntries, randomEntry } from './data.mjs';

const $ = id => document.getElementById(id);
const state = { query: '', brand: 'all', perfect: false, sort: 'desc' };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const animations = new Set();
const cardAnimations = new Set();
const ghosts = new Set();
const cards = new Map();
let data, results = [], opener, modalVersion = 0;
let imageEntries = new Map(), activeImages = [], photoIndex = 0, photoVersion = 0;
const sourceKinds = { official: '品牌官方', 'official-partner': '官方合作渠道', media: '媒体', user: '用户分享' };
const themes = [
  ['#efe3cf','#bf9568','#6e472e','#fff5dc','#b8a084','#735b43'],
  ['#e3e8db','#9caa80','#4e6750','#f3f0dd','#a7b29b','#53634b'],
  ['#f1deda','#d5a18e','#945343','#fff0dd','#c4a49b','#825c51'],
  ['#e4dfea','#b4a0c0','#6b5879','#f7f0e4','#b5a4bc','#6f5b78'],
  ['#eee6d8','#d4b67e','#a17648','#fffae5','#beab8a','#7d6644'],
  ['#e0e7e3','#9bb7ac','#4c6d60','#f5f2df','#9fb4a9','#516a5b']
];
function themeStyle(index) {
  const values = themes[index % themes.length];
  return ['--card-bg','--tea','--straw','--lid','--circle','--visual-ink'].map((key,i)=>`${key}:${values[i]}`).join(';');
}
function animate(element, keyframes, options, group = animations) {
  if (reduced.matches) return null;
  const controls = Motion.animate(element, keyframes, { duration: .36, ease: [.2,.8,.2,1], ...options });
  animations.add(controls); group.add(controls);
  controls.finished.then(() => { animations.delete(controls); group.delete(controls); });
  return controls;
}
function cancelCards() {
  for (const animation of cardAnimations) { animation.cancel(); animations.delete(animation); }
  cardAnimations.clear();
  for (const ghost of ghosts) ghost.remove();
  ghosts.clear();
}
reduced.addEventListener('change', () => {
  if (reduced.matches) {
    for (const animation of animations) animation.cancel();
    animations.clear(); cancelCards();
    for (const card of cards.values()) card.style.transform = '';
  }
});
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('aria-hidden','true');
  const use = document.createElementNS(svg.namespaceURI,'use');
  use.setAttribute('href',`#${name}`);svg.append(use);return svg;
}
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function createCard(entry, index) {
  const card = element('button','drink-card');
  card.type = 'button';card.dataset.id = entry.id;card.dataset.score = entry.score;
  card.style.cssText = themeStyle(data.brands.findIndex(b=>b.id===entry.brandId));
  card.setAttribute('aria-label',`${entry.brand}，${entry.name}，评分 ${entry.score} / 5，查看详情`);
  const visual = element('div','card-visual');visual.setAttribute('aria-hidden','true');
  const images = verifiedImages(entry.id);
  if (images.length) {
    const image = productImage(images[0],'lazy');image.className='card-photo';
    const status=element('span','photo-missing','商品图片加载中');
    image.addEventListener('load',()=>{status.hidden=true;});
    image.addEventListener('error',()=>{image.hidden=true;status.textContent='商品图片加载失败';status.hidden=false;});
    visual.append(image,status,element('span','image-count',`${images.length} 张图片`));
  } else visual.append(element('span','photo-missing','商品图片待补充'));
  card.setAttribute('aria-label',`${entry.brand}，${entry.name}，评分 ${entry.score} / 5，${images.length?`${images.length} 张商品图片`:'商品图片待补充'}，查看详情`);
  if (entry.score === 5) {
    const badge = element('span','perfect-badge');badge.append(icon('icon-star'),document.createTextNode('满分偏爱'));visual.append(badge);
  }
  const copy = element('div','card-copy');
  copy.append(element('p','card-brand',entry.brand),element('h3','card-name',entry.name));
  const bottom = element('div','card-bottom');
  const rating = element('span','card-rating');rating.append(icon('icon-star'),element('strong','',String(entry.score)),element('small','','/ 5'));
  const arrow = element('span','card-detail','详情');
  bottom.append(rating,arrow);copy.append(bottom);card.append(visual,copy);
  card.addEventListener('click',()=>openDetail(entry));
  card.addEventListener('pointermove',event=>{
    if (reduced.matches || !finePointer.matches || cardAnimations.size) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX-rect.left)/rect.width-.5;
    const y = (event.clientY-rect.top)/rect.height-.5;
    card.style.transform = `perspective(800px) rotateX(${-y*3}deg) rotateY(${x*3}deg) translateY(-3px)`;
  });
  card.addEventListener('pointerleave',()=>{card.style.transform='';});
  return card;
}
function verifiedImages(entryId) {
  return (imageEntries.get(entryId)?.images || []).filter(image=>image.verified===true);
}
function productImage(photo, loading='eager') {
  const image=document.createElement('img');
  image.loading=loading;image.alt=photo.alt;image.width=photo.width;image.height=photo.height;image.decoding='async';image.src=photo.localPath;
  return image;
}
function showPhoto(index) {
  photoIndex=index;const version=++photoVersion;
  $('photo-stage').querySelector('img')?.remove();
  $('photo-retry').hidden=true;
  const status=$('photo-status');status.hidden=false;
  if (!activeImages.length) {status.textContent='商品图片待补充';return;}
  const photo=activeImages[index];
  status.textContent='商品图片加载中';
  $('photo-counter').textContent=`${index+1} / ${activeImages.length}`;
  $('photo-source').href=photo.sourcePage;$('photo-source').textContent=photo.sourceTitle;
  $('photo-source-kind').textContent=sourceKinds[photo.sourceKind];
  for (const [i,button] of [...$('photo-thumbnails').children].entries()) button.setAttribute('aria-pressed',String(i===index));
  const image=productImage(photo);image.hidden=true;
  image.addEventListener('load',()=>{if(version===photoVersion){image.hidden=false;status.hidden=true;}});
  image.addEventListener('error',()=>{if(version===photoVersion){status.textContent='商品图片加载失败';$('photo-retry').hidden=false;}});
  $('photo-stage').prepend(image);
}
function preparePhotos(entry) {
  activeImages=verifiedImages(entry.id);
  $('photo-counter').hidden=!activeImages.length;
  $('photo-controls').hidden=activeImages.length<2;
  $('photo-thumbnails').hidden=activeImages.length<2;
  $('photo-attribution').hidden=!activeImages.length;
  $('photo-missing-reason').textContent=activeImages.length?'':(imageEntries.get(entry.id)?.missingReason || '尚未收录经核实的对应商品图片，评分记录照常保留。');
  $('photo-thumbnails').replaceChildren(...activeImages.map((photo,index)=>{
    const button=element('button','photo-thumbnail');button.type='button';button.setAttribute('aria-label',`查看第 ${index+1} 张商品图片`);
    const image=productImage(photo,'lazy');image.alt='';
    image.addEventListener('error',()=>{image.hidden=true;button.classList.add('thumbnail-failed');});
    button.append(image,element('span','',String(index+1)));button.addEventListener('click',()=>showPhoto(index));return button;
  }));
  showPhoto(0);
}
function stepPhoto(delta) {
  if (activeImages.length>1) showPhoto((photoIndex+delta+activeImages.length)%activeImages.length);
}
$('photo-prev').addEventListener('click',()=>stepPhoto(-1));
$('photo-next').addEventListener('click',()=>stepPhoto(1));
$('photo-retry').addEventListener('click',()=>{showPhoto(photoIndex);$('photo-gallery').focus({preventScroll:true});});
$('photo-gallery').addEventListener('keydown',event=>{
  if (!activeImages.length) return;
  const keys={ArrowLeft:()=>stepPhoto(-1),ArrowRight:()=>stepPhoto(1),Home:()=>showPhoto(0),End:()=>showPhoto(activeImages.length-1)};
  if(keys[event.key]){event.preventDefault();keys[event.key]();}
});
let swipeStart;
$('photo-stage').addEventListener('pointerdown',event=>{if(event.pointerType!=='mouse')swipeStart={x:event.clientX,y:event.clientY};});
$('photo-stage').addEventListener('pointerup',event=>{
  if(!swipeStart)return;
  const dx=event.clientX-swipeStart.x,dy=event.clientY-swipeStart.y;swipeStart=null;
  if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy))stepPhoto(dx<0?1:-1);
});
$('photo-stage').addEventListener('pointercancel',()=>{swipeStart=null;});
function render() {
  cancelCards();
  const previous = new Map([...$('grid').children].map(node=>[node.dataset.id,node.getBoundingClientRect()]));
  results = selectEntries(data.entries,state);
  const ids = new Set(results.map(e=>e.id));
  if (!reduced.matches) for (const [id,rect] of previous) {
    if (!ids.has(id) && rect.bottom>0 && rect.top<innerHeight) {
      const ghost = cards.get(id).cloneNode(true);
      ghost.classList.remove('drink-card');ghost.classList.add('card-ghost');ghost.setAttribute('aria-hidden','true');ghost.tabIndex=-1;
      ghost.style.cssText += `;position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;pointer-events:none;z-index:3;border:1px solid #e7ded2;border-radius:13px;background:#fffdf9;overflow:hidden;text-align:left;padding:0;`;
      document.body.append(ghost);ghosts.add(ghost);
      animate(ghost,{opacity:[1,0],transform:['scale(1)','scale(.95)']},{duration:.16},cardAnimations)?.finished.then(()=>{ghost.remove();ghosts.delete(ghost);});
    }
  }
  $('grid').replaceChildren(...results.map(e=>cards.get(e.id)));
  // Batch geometry reads before Motion writes: one layout, not one per card.
  for (const entry of results) cards.get(entry.id).style.transform='';
  const positions = new Map(results.map(entry=>[entry.id,cards.get(entry.id).getBoundingClientRect()]));
  let stagger = 0;
  for (const entry of results) {
    const card = cards.get(entry.id);
    const rect = positions.get(entry.id);
    if (rect.bottom<0 || rect.top>innerHeight+100) continue;
    const old = previous.get(entry.id);
    if (old) {
      const dx=old.left-rect.left,dy=old.top-rect.top;
      if (dx || dy) animate(card,{transform:[`translate(${dx}px,${dy}px)`,'translate(0px,0px)']},{duration:.34},cardAnimations);
    } else {
      animate(card,{opacity:[0,1],transform:['translateY(16px)','translateY(0px)']},{duration:.4,delay:Math.min(stagger++*.035,.21)},cardAnimations);
    }
  }
  for (const button of $('brands').children) button.setAttribute('aria-pressed',String(button.dataset.brand===state.brand));
  $('perfect').setAttribute('aria-pressed',String(state.perfect));$('all-mode').setAttribute('aria-pressed',String(!state.perfect));
  const brand = data.brands.find(b=>b.id===state.brand);
  $('result-count').replaceChildren(document.createTextNode(brand ? `${brand.name} · ` : state.perfect ? '满分偏爱 · ' : '全部收藏 · '),element('strong','',String(results.length)),document.createTextNode(' 杯心动记录'));
  $('reset').hidden = !state.query && state.brand==='all' && !state.perfect && state.sort==='desc';
  $('empty').hidden = results.length>0;
  const emptyBrand = brand?.count===0;
  $('empty-title').textContent = emptyBrand ? `${brand.name}，留一页给未来。` : '还没遇见这一杯。';
  $('empty-description').textContent = emptyBrand ? '原始手账已收录这个品牌，目前还没有评分记录。' : '试试其他名字或品牌，也许下一杯心动就在转角。';
  $('random').disabled = !results.length;$('hero-random').disabled = !results.length;
}
function reset() {
  Object.assign(state,{query:'',brand:'all',perfect:false,sort:'desc'});
  $('search').value='';$('sort').value='desc';render();
}
function openDetail(entry) {
  if (!entry) return;
  modalVersion++;
  $('detail').getAnimations().forEach(a=>a.cancel());
  opener = document.activeElement;
  $('detail-brand').textContent = entry.brand;
  $('detail-name').textContent = entry.name;
  $('detail-score').textContent = String(entry.score);
  $('detail-meta').textContent = `腾讯文档 · ${entry.brand} · 第 ${entry.sourceRow} 行 · 快照 ${data.snapshot}`;
  $('detail-source').href = `${data.source}?tab=${entry.brandId}`;
  preparePhotos(entry);
  $('score-fill').style.width = `${entry.score/5*100}%`;
  $('score-visual').setAttribute('aria-label',`原始评分 ${entry.score} 分，满分 5 分`);
  if (!$('detail').open) $('detail').showModal();
  $('close-detail').focus({preventScroll:true});
  animate($('detail'),{opacity:[0,1],transform:['translateY(16px) scale(.97)','translateY(0) scale(1)']},{duration:.28});
  animate($('score-fill'),{transform:['scaleX(0)','scaleX(1)']},{duration:.55,delay:.12});
}
function closeDetail() {
  const version = ++modalVersion;
  $('detail').getAnimations().forEach(a=>a.cancel());
  const finish=()=>{if(version===modalVersion){$('detail').close();opener?.focus({preventScroll:true});}};
  const animation = animate($('detail'),{opacity:[1,0],transform:['translateY(0) scale(1)','translateY(8px) scale(.98)']},{duration:.18});
  if (animation) animation.finished.then(finish);else finish();
}
$('close-detail').addEventListener('click',closeDetail);
$('detail').addEventListener('cancel',event=>{event.preventDefault();closeDetail();});
$('detail').addEventListener('keydown',event=>{
  if (event.key !== 'Tab') return;
  const controls=[...$('detail').querySelectorAll('button:not(:disabled),a[href],[tabindex="0"]')].filter(node=>node.getClientRects().length);
  const first=controls[0],last=controls.at(-1);
  if (event.shiftKey && document.activeElement===first) {
    event.preventDefault();last.focus();
  } else if (!event.shiftKey && document.activeElement===last) {
    event.preventDefault();first.focus();
  }
});
$('detail').addEventListener('click',event=>{if(event.target===$('detail')){const r=$('detail').getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeDetail();}});
for (const id of ['random','hero-random']) $(id).addEventListener('click',()=>openDetail(randomEntry(results)));
$('search').addEventListener('input',event=>{state.query=event.target.value;render();});
$('sort').addEventListener('change',event=>{state.sort=event.target.value;render();});
$('perfect').addEventListener('click',()=>{state.perfect=!state.perfect;render();});
$('all-mode').addEventListener('click',()=>{state.perfect=false;render();});
$('nav-perfect').addEventListener('click',()=>{if(data){state.perfect=true;state.brand='all';state.query='';$('search').value='';render();}});
for(const id of ['reset','empty-reset']) $(id).addEventListener('click',()=>{reset();if(id==='empty-reset')$('all-mode').focus({preventScroll:true});});
async function load() {
  $('load-error').hidden=true;$('loading').hidden=false;$('result-count').textContent='正在翻开茶饮手账…';
  let response;
  try {
    response = await fetch('./data.json');
    if (!response.ok) throw new Error(`Data request: HTTP ${response.status}`);
    data = await response.json();
  } catch (error) {
    $('loading').hidden=true;$('load-error').hidden=false;$('result-count').textContent='数据暂未载入';
    return;
  }
  $('stat-drinks').textContent=data.entries.length;$('stat-brands').textContent=data.brands.length;
  $('stat-average').textContent=(data.entries.reduce((sum,e)=>sum+e.score,0)/data.entries.length).toFixed(2);
  const perfect=data.entries.filter(e=>e.score===5).length;
  $('art-perfect').textContent=perfect;$('perfect-count').textContent=perfect;
  await loadImages(false);
  $('brands').replaceChildren(...[{id:'all',name:'全部品牌',count:data.entries.length},...data.brands].map(brand=>{
    const button=element('button','',brand.name);button.type='button';button.dataset.brand=brand.id;button.append(element('span','',String(brand.count)));
    button.setAttribute('aria-pressed',String(brand.id===state.brand));button.addEventListener('click',()=>{state.brand=brand.id;render();});return button;
  }));
  data.entries.forEach((entry,index)=>cards.set(entry.id,createCard(entry,index)));
  $('loading').hidden=true;$('search').disabled=false;$('sort').disabled=false;$('all-mode').disabled=false;$('perfect').disabled=false;render();
}
async function loadImages(refresh=true) {
  $('images-error').hidden=true;$('images-retry').disabled=true;
  try {
    const response=await fetch('./images.json');
    if(!response.ok)throw new Error(`Image manifest: HTTP ${response.status}`);
    const manifest=await response.json();
    imageEntries=new Map(manifest.entries.map(entry=>[entry.entryId,entry]));
  } catch(error) {
    $('images-error').hidden=false;
  } finally {$('images-retry').disabled=false;}
  if(refresh){data.entries.forEach((entry,index)=>cards.set(entry.id,createCard(entry,index)));render();}
}
$('images-retry').addEventListener('click',()=>loadImages());
$('retry').addEventListener('click',load);
load();
animate(document.querySelector('.hero-copy'),{opacity:[0,1],transform:['translateY(22px)','translateY(0px)']},{duration:.75});
animate(document.querySelector('.hero-art'),{opacity:[0,1],transform:['translateY(28px) scale(.97)','translateY(0px) scale(1)']},{duration:.8,delay:.1});
animate(document.querySelector('.tea-still-life'),{transform:['translateY(0px)','translateY(-7px)','translateY(0px)']},{duration:3.5,delay:.7});
