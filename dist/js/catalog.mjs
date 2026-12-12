import { defaultFilters, selectEntries, randomEntry } from '../data.mjs';
import { byId as $, element, icon, productImage } from './dom.mjs';

const themes = [
  ['#efe3cf', '#bf9568', '#6e472e', '#fff5dc', '#b8a084', '#735b43'],
  ['#e3e8db', '#9caa80', '#4e6750', '#f3f0dd', '#a7b29b', '#53634b'],
  ['#f1deda', '#d5a18e', '#945343', '#fff0dd', '#c4a49b', '#825c51'],
  ['#e4dfea', '#b4a0c0', '#6b5879', '#f7f0e4', '#b5a4bc', '#6f5b78'],
  ['#eee6d8', '#d4b67e', '#a17648', '#fffae5', '#beab8a', '#7d6644'],
  ['#e0e7e3', '#9bb7ac', '#4c6d60', '#f5f2df', '#9fb4a9', '#516a5b']
];

function themeStyle(index) {
  const values = themes[index % themes.length];
  return ['--card-bg', '--tea', '--straw', '--lid', '--circle', '--visual-ink']
    .map((key, i) => `${key}:${values[i]}`).join(';');
}

export function createCatalog({ motion, getPhotos, onOpen }) {
  const filters = defaultFilters();
  const cards = new Map();
  const cardAnimations = new Set();
  const ghosts = new Set();
  let data;
  let results = [];

  function cancelCards() {
    motion.cancel(cardAnimations);
    for (const ghost of ghosts) ghost.remove();
    ghosts.clear();
  }

  motion.onReduce(() => {
    cancelCards();
    for (const { card } of cards.values()) card.style.transform = '';
  });

  function updateCardImages(entry, { card, visual }) {
    const { images, message } = getPhotos(entry.id);
    visual.replaceChildren();
    if (images.length) {
      const image = productImage(images[0], 'lazy');
      image.className = 'card-photo';
      const status = element('span', 'photo-missing', '商品图片加载中');
      image.addEventListener('load', () => { status.hidden = true; });
      image.addEventListener('error', () => {
        image.hidden = true;
        status.textContent = '商品图片加载失败';
        status.hidden = false;
      });
      visual.append(image, status, element('span', 'image-count', `${images.length} 张图片`));
    } else {
      visual.append(element('span', 'photo-missing', message));
    }
    card.setAttribute('aria-label', `${entry.brand}，${entry.name}，评分 ${entry.score} / 5，${images.length ? `${images.length} 张商品图片` : message}，查看详情`);
    if (entry.score === 5) {
      const badge = element('span', 'perfect-badge');
      badge.append(icon('icon-star'), document.createTextNode('满分偏爱'));
      visual.append(badge);
    }
  }

  function createCard(entry) {
    const card = element('button', 'drink-card');
    card.type = 'button';
    card.dataset.id = entry.id;
    card.dataset.score = entry.score;
    card.style.cssText = themeStyle(data.brands.findIndex(brand => brand.id === entry.brandId));
    const visual = element('div', 'card-visual');
    visual.setAttribute('aria-hidden', 'true');
    const copy = element('div', 'card-copy');
    copy.append(element('p', 'card-brand', entry.brand), element('h3', 'card-name', entry.name));
    const bottom = element('div', 'card-bottom');
    const rating = element('span', 'card-rating');
    rating.append(icon('icon-star'), element('strong', '', String(entry.score)), element('small', '', '/ 5'));
    bottom.append(rating, element('span', 'card-detail', '详情'));
    copy.append(bottom);
    card.append(visual, copy);
    card.addEventListener('click', () => onOpen(entry, data));
    card.addEventListener('pointermove', event => {
      if (motion.reduced || !motion.finePointer || cardAnimations.size) return;
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      card.style.transform = `perspective(800px) rotateX(${-y * 3}deg) rotateY(${x * 3}deg) translateY(-3px)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    const view = { card, visual };
    updateCardImages(entry, view);
    return view;
  }

  function renderGrid() {
    cancelCards();
    const previous = new Map([...$('grid').children].map(node => [node.dataset.id, node.getBoundingClientRect()]));
    const ids = new Set(results.map(entry => entry.id));
    if (!motion.reduced) {
      for (const [id, rect] of previous) {
        if (ids.has(id) || rect.bottom <= 0 || rect.top >= innerHeight) continue;
        const ghost = cards.get(id).card.cloneNode(true);
        ghost.classList.remove('drink-card');
        ghost.classList.add('card-ghost');
        ghost.setAttribute('aria-hidden', 'true');
        ghost.tabIndex = -1;
        ghost.style.cssText += `;position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;pointer-events:none;z-index:3;border:1px solid #e7ded2;border-radius:13px;background:#fffdf9;overflow:hidden;text-align:left;padding:0;`;
        document.body.append(ghost);
        ghosts.add(ghost);
        motion.animate(ghost, { opacity: [1, 0], transform: ['scale(1)', 'scale(.95)'] }, { duration: .16 }, cardAnimations)
          .finished.then(() => { ghost.remove(); ghosts.delete(ghost); });
      }
    }
    $('grid').replaceChildren(...results.map(entry => cards.get(entry.id).card));
    // Batch geometry reads before Motion writes: one layout, not one per card.
    for (const entry of results) cards.get(entry.id).card.style.transform = '';
    const positions = new Map(results.map(entry => [entry.id, cards.get(entry.id).card.getBoundingClientRect()]));
    let stagger = 0;
    for (const entry of results) {
      const card = cards.get(entry.id).card;
      const rect = positions.get(entry.id);
      if (rect.bottom < 0 || rect.top > innerHeight + 100) continue;
      const old = previous.get(entry.id);
      if (old) {
        const dx = old.left - rect.left;
        const dy = old.top - rect.top;
        if (dx || dy) {
          motion.animate(card, { transform: [`translate(${dx}px,${dy}px)`, 'translate(0px,0px)'] }, { duration: .34 }, cardAnimations);
        }
      } else {
        motion.animate(card, { opacity: [0, 1], transform: ['translateY(16px)', 'translateY(0px)'] }, {
          duration: .4, delay: Math.min(stagger++ * .035, .21)
        }, cardAnimations);
      }
    }
  }

  function render() {
    results = selectEntries(data.entries, filters);
    renderGrid();
    for (const button of $('brands').children) {
      button.setAttribute('aria-pressed', String(button.dataset.brand === filters.brand));
    }
    $('perfect').setAttribute('aria-pressed', String(filters.perfect));
    $('all-mode').setAttribute('aria-pressed', String(!filters.perfect));
    const brand = data.brands.find(item => item.id === filters.brand);
    $('result-count').replaceChildren(
      document.createTextNode(brand ? `${brand.name} · ` : filters.perfect ? '满分偏爱 · ' : '全部收藏 · '),
      element('strong', '', String(results.length)), document.createTextNode(' 杯心动记录')
    );
    $('reset').hidden = !filters.query && filters.brand === 'all' && !filters.perfect && filters.sort === 'desc';
    $('empty').hidden = results.length > 0;
    const emptyBrand = brand?.count === 0;
    $('empty-title').textContent = emptyBrand ? `${brand.name}，留一页给未来。` : '还没遇见这一杯。';
    $('empty-description').textContent = emptyBrand
      ? '原始手账已收录这个品牌，目前还没有评分记录。'
      : '试试其他名字或品牌，也许下一杯心动就在转角。';
    $('random').disabled = !results.length;
    $('hero-random').disabled = !results.length;
  }

  function change(patch) {
    if (!data) return;
    Object.assign(filters, patch);
    $('search').value = filters.query;
    $('sort').value = filters.sort;
    render();
  }

  $('search').addEventListener('input', event => change({ query: event.target.value }));
  $('sort').addEventListener('change', event => change({ sort: event.target.value }));
  $('perfect').addEventListener('click', () => change({ perfect: !filters.perfect }));
  $('all-mode').addEventListener('click', () => change({ perfect: false }));
  $('nav-perfect').addEventListener('click', () => change({ perfect: true, brand: 'all', query: '' }));
  for (const id of ['reset', 'empty-reset']) {
    $(id).addEventListener('click', () => {
      change(defaultFilters());
      if (id === 'empty-reset') $('all-mode').focus({ preventScroll: true });
    });
  }
  for (const id of ['random', 'hero-random']) {
    $(id).addEventListener('click', () => {
      const entry = randomEntry(results);
      if (entry) onOpen(entry, data);
    });
  }

  return {
    setData(value) {
      data = value;
      $('stat-drinks').textContent = data.entries.length;
      $('stat-brands').textContent = data.brands.length;
      document.querySelector('.snapshot small').textContent = `腾讯文档快照 · ${data.snapshot.replaceAll('-', '.')}`;
      $('stat-average').textContent = data.entries.length
        ? (data.entries.reduce((sum, entry) => sum + entry.score, 0) / data.entries.length).toFixed(2) : '—';
      const perfect = data.entries.filter(entry => entry.score === 5).length;
      $('art-perfect').textContent = perfect;
      $('perfect-count').textContent = perfect;
      $('brands').replaceChildren(...[{ id: 'all', name: '全部品牌', count: data.entries.length }, ...data.brands].map(brand => {
        const button = element('button', '', brand.name);
        button.type = 'button';
        button.dataset.brand = brand.id;
        button.append(element('span', '', String(brand.count)));
        button.addEventListener('click', () => change({ brand: brand.id }));
        return button;
      }));
      data.entries.forEach(entry => cards.set(entry.id, createCard(entry)));
      for (const id of ['search', 'sort', 'all-mode', 'perfect']) $(id).disabled = false;
      render();
    },
    refreshImages() {
      if (!data) return;
      for (const entry of data.entries) updateCardImages(entry, cards.get(entry.id));
    }
  };
}
