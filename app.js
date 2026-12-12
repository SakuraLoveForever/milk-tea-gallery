import { indexImages, selectPhotos } from './data.mjs';
import { byId as $ } from './js/dom.mjs';
import { readJSON, validateRatings, validateManifest } from './js/resources.mjs';
import { createMotion } from './js/motion.mjs';
import { createCatalog } from './js/catalog.mjs';
import { createDetail } from './js/detail.mjs';

const motion = createMotion();
let imageResource = { status: 'idle' };
let ratingsStatus = 'idle';
const getPhotos = entryId => selectPhotos(imageResource, entryId);
const detail = createDetail({ motion, getPhotos });
const catalog = createCatalog({ motion, getPhotos, onOpen: detail.open });

function renderResourceStatus() {
  $('retry').disabled = ratingsStatus === 'loading';
  $('loading').hidden = ratingsStatus !== 'loading';
  $('load-error').hidden = ratingsStatus !== 'error';
  $('images-error').hidden = ratingsStatus !== 'ready' || imageResource.status !== 'error';
  $('images-retry').disabled = imageResource.status === 'loading';
  if (ratingsStatus === 'loading') $('result-count').textContent = '正在翻开茶饮手账…';
  else if (ratingsStatus === 'error') $('result-count').textContent = '数据暂未载入';
}

async function loadRatings() {
  if (ratingsStatus === 'loading') return;
  ratingsStatus = 'loading';
  renderResourceStatus();
  let data;
  try {
    data = await readJSON('./data.json', validateRatings);
  } catch {
    ratingsStatus = 'error';
    renderResourceStatus();
    return;
  }
  ratingsStatus = 'ready';
  renderResourceStatus();
  catalog.setData(data);
}

function refreshImages() {
  catalog.refreshImages();
  detail.refreshImages();
}

async function loadImages() {
  if (imageResource.status === 'loading') return;
  imageResource = { status: 'loading' };
  renderResourceStatus();
  refreshImages();
  try {
    const manifest = await readJSON('./images.json', validateManifest);
    imageResource = { status: 'ready', entries: indexImages(manifest) };
  } catch {
    imageResource = { status: 'error' };
  }
  renderResourceStatus();
  refreshImages();
}

$('retry').addEventListener('click', loadRatings);
$('images-retry').addEventListener('click', loadImages);
// Ratings are useful independently of photo metadata; neither request waits for the other.
loadRatings();
loadImages();
motion.animate(document.querySelector('.hero-copy'), {
  opacity: [0, 1], transform: ['translateY(22px)', 'translateY(0px)']
}, { duration: .75 });
motion.animate(document.querySelector('.hero-art'), {
  opacity: [0, 1], transform: ['translateY(28px) scale(.97)', 'translateY(0px) scale(1)']
}, { duration: .8, delay: .1 });
motion.animate(document.querySelector('.tea-still-life'), {
  transform: ['translateY(0px)', 'translateY(-7px)', 'translateY(0px)']
}, { duration: 3.5, delay: .7 });
