// A media frame: the real image when there is one, otherwise a labelled asset slot.

import { t, hasTranslations } from './i18n.js';

export function mediaTitle(media) {
  if (media.altKey) return t(media.altKey);
  const kind = media.type === 'video' ? 'video' : 'photo';
  const title = t(`portfolio.alt.${kind}`, { category: t(`service.${media.category}.name`) });
  // Synced posts have no written description; the date, and a number within it, tell them apart.
  if (!media.date) return title;
  return media.part ? `${title}, ${media.date} (${media.part})` : `${title}, ${media.date}`;
}

export function showSlot(element, text) {
  element.classList.add('frame--slot');
  element.textContent = text;
}

export function createFrame(media, { priority = false, eager = false, sizes, decorative = false, tag = 'div' } = {}) {
  const frame = document.createElement(tag); // 'span' inside buttons
  frame.className = 'frame';
  frame.style.aspectRatio = media.ratio;

  const source = media.type === 'video' ? media.poster : media.src;
  if (!source) {
    showSlot(frame, media.slot);
    return frame;
  }

  const image = document.createElement('img');
  // Decorative when text beside it already names the content.
  image.alt = decorative || !hasTranslations() ? '' : mediaTitle(media);
  if (media.altKey && !decorative) image.dataset.i18nAttr = `alt:${media.altKey}`;
  image.decoding = 'async';
  image.loading = priority || eager ? 'eager' : 'lazy';
  if (priority) image.fetchPriority = 'high';
  if (media.focus) image.style.objectPosition = media.focus;
  image.addEventListener('error', () => {
    frame.dataset.i18n = 'portfolio.mediaUnavailable';
    showSlot(frame, t('portfolio.mediaUnavailable'));
  });
  // Sources last, so loading hints and candidates apply to the first request.
  if (media.srcset && sizes) {
    image.sizes = sizes;
    image.srcset = media.srcset;
  }
  image.src = source;
  frame.append(image);
  return frame;
}
