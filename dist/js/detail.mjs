import { byId as $, element, productImage } from './dom.mjs';

const sourceKinds = {
  official: '品牌官方', 'official-partner': '官方合作渠道', media: '媒体', user: '用户分享'
};

export function createDetail({ motion, getPhotos }) {
  const dialog = $('detail');
  let entry;
  let opener;
  let modalVersion = 0;
  let activeImages = [];
  let photoIndex = 0;
  let photoVersion = 0;
  let swipeStart;

  function clearMotionStyles() {
    dialog.style.removeProperty('opacity');
    dialog.style.removeProperty('transform');
    $('score-fill').style.removeProperty('transform');
  }

  motion.onReduce(clearMotionStyles);

  function showPhoto(index) {
    photoIndex = index;
    const version = ++photoVersion;
    $('photo-stage').querySelector('img')?.remove();
    $('photo-retry').hidden = true;
    const status = $('photo-status');
    status.hidden = false;
    if (!activeImages.length) {
      status.textContent = getPhotos(entry.id).message;
      return;
    }
    const photo = activeImages[index];
    status.textContent = '商品图片加载中';
    $('photo-counter').textContent = `${index + 1} / ${activeImages.length}`;
    $('photo-source').href = photo.sourcePage;
    $('photo-source').textContent = photo.sourceTitle;
    $('photo-source-kind').textContent = sourceKinds[photo.sourceKind];
    for (const [i, button] of [...$('photo-thumbnails').children].entries()) {
      button.setAttribute('aria-pressed', String(i === index));
    }
    const image = productImage(photo);
    image.hidden = true;
    image.addEventListener('load', () => {
      if (version !== photoVersion) return;
      image.hidden = false;
      status.hidden = true;
    });
    image.addEventListener('error', () => {
      if (version !== photoVersion) return;
      status.textContent = '商品图片加载失败';
      $('photo-retry').hidden = false;
    });
    $('photo-stage').prepend(image);
  }

  function preparePhotos() {
    const photos = getPhotos(entry.id);
    activeImages = photos.images;
    $('photo-counter').hidden = !activeImages.length;
    $('photo-controls').hidden = activeImages.length < 2;
    $('photo-thumbnails').hidden = activeImages.length < 2;
    $('photo-attribution').hidden = !activeImages.length;
    $('photo-missing-reason').textContent = photos.missingReason;
    $('photo-thumbnails').replaceChildren(...activeImages.map((photo, index) => {
      const button = element('button', 'photo-thumbnail');
      button.type = 'button';
      button.setAttribute('aria-label', `查看第 ${index + 1} 张商品图片`);
      const image = productImage(photo, 'lazy');
      image.alt = '';
      image.addEventListener('error', () => {
        image.hidden = true;
        button.classList.add('thumbnail-failed');
      });
      button.append(image, element('span', '', String(index + 1)));
      button.addEventListener('click', () => showPhoto(index));
      return button;
    }));
    showPhoto(0);
  }

  function stepPhoto(delta) {
    if (activeImages.length > 1) {
      showPhoto((photoIndex + delta + activeImages.length) % activeImages.length);
    }
  }

  function close() {
    const version = ++modalVersion;
    photoVersion++;
    motion.cancelElement(dialog);
    motion.cancelElement($('score-fill'));
    const finish = () => {
      if (version !== modalVersion) return;
      dialog.close();
      clearMotionStyles();
      entry = undefined;
      opener?.focus({ preventScroll: true });
    };
    const animation = motion.animate(dialog, {
      opacity: [1, 0], transform: ['translateY(0) scale(1)', 'translateY(8px) scale(.98)']
    }, { duration: .18 });
    if (animation) animation.finished.then(finish);
    else finish();
  }

  $('photo-prev').addEventListener('click', () => stepPhoto(-1));
  $('photo-next').addEventListener('click', () => stepPhoto(1));
  $('photo-retry').addEventListener('click', () => {
    showPhoto(photoIndex);
    $('photo-gallery').focus({ preventScroll: true });
  });
  $('photo-gallery').addEventListener('keydown', event => {
    if (!activeImages.length) return;
    const keys = {
      ArrowLeft: () => stepPhoto(-1), ArrowRight: () => stepPhoto(1),
      Home: () => showPhoto(0), End: () => showPhoto(activeImages.length - 1)
    };
    if (keys[event.key]) {
      event.preventDefault();
      keys[event.key]();
    }
  });
  $('photo-stage').addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') swipeStart = { x: event.clientX, y: event.clientY };
  });
  $('photo-stage').addEventListener('pointerup', event => {
    if (!swipeStart) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = undefined;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) stepPhoto(dx < 0 ? 1 : -1);
  });
  $('photo-stage').addEventListener('pointercancel', () => { swipeStart = undefined; });
  $('close-detail').addEventListener('click', close);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const controls = [...dialog.querySelectorAll('button:not(:disabled),a[href],[tabindex="0"]')]
      .filter(node => node.getClientRects().length);
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
  });

  return {
    open(value, data) {
      modalVersion++;
      motion.cancelElement(dialog);
      motion.cancelElement($('score-fill'));
      clearMotionStyles();
      if (!dialog.open) opener = document.activeElement;
      entry = value;
      swipeStart = undefined;
      $('detail-brand').textContent = entry.brand;
      $('detail-name').textContent = entry.name;
      $('detail-score').textContent = String(entry.score);
      $('detail-meta').textContent = `腾讯文档 · ${entry.brand} · 第 ${entry.sourceRow} 行 · 快照 ${data.snapshot}`;
      $('detail-source').href = `${data.source}?tab=${entry.brandId}`;
      preparePhotos();
      $('score-fill').style.width = `${entry.score / 5 * 100}%`;
      $('score-visual').setAttribute('aria-label', `原始评分 ${entry.score} 分，满分 5 分`);
      if (!dialog.open) dialog.showModal();
      $('close-detail').focus({ preventScroll: true });
      motion.animate(dialog, {
        opacity: [0, 1], transform: ['translateY(16px) scale(.97)', 'translateY(0) scale(1)']
      }, { duration: .28 });
      motion.animate($('score-fill'), { transform: ['scaleX(0)', 'scaleX(1)'] }, { duration: .55, delay: .12 });
    },
    refreshImages() {
      if (entry && dialog.open) preparePhotos();
    }
  };
}
