export const byId = id => document.getElementById(id);

export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', `#${name}`);
  svg.append(use);
  return svg;
}

export function productImage(photo, loading = 'eager') {
  const image = document.createElement('img');
  image.loading = loading;
  image.alt = photo.alt;
  image.width = photo.width;
  image.height = photo.height;
  image.decoding = 'async';
  image.src = photo.localPath;
  return image;
}
