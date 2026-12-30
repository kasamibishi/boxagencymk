// Modal viewer on native <dialog>: focus trap and Esc come from the platform.

import { mediaTitle, showSlot } from './frame.js';
import { t } from './i18n.js';
import { buildUrl } from './whatsappBuilder.js';

export function createLightbox(dialog) {
  const stage = dialog.querySelector('.lightbox__stage');
  const title = dialog.querySelector('[data-title]');
  const counter = dialog.querySelector('[data-counter]');
  const ask = dialog.querySelector('[data-wa]');
  const previous = dialog.querySelector('[data-previous]');
  const next = dialog.querySelector('[data-next]');
  let items = [];
  let index = 0;
  let opener = null;
  let whatsappUrl = '';

  function createMedia(media) {
    if (!media.src) {
      const slot = document.createElement('div');
      slot.className = 'frame';
      showSlot(slot, media.slot);
      return slot;
    }

    const isVideo = media.type === 'video';
    const element = document.createElement(isVideo ? 'video' : 'img');
    element.addEventListener('error', () => {
      const slot = document.createElement('div');
      slot.className = 'frame';
      showSlot(slot, t('portfolio.mediaUnavailable'));
      slot.style.setProperty('--ratio', media.ratio);
      element.replaceWith(slot);
    });
    if (isVideo) {
      // Never autoplays: the visitor presses play.
      element.controls = true;
      element.playsInline = true;
      element.preload = 'metadata';
      if (media.poster) element.poster = media.poster;
      element.setAttribute('aria-label', mediaTitle(media));
    } else {
      element.alt = mediaTitle(media);
    }
    element.classList.add('frame--skeleton');
    element.addEventListener(isVideo ? 'loadedmetadata' : 'load', () => element.classList.remove('frame--skeleton'));
    element.src = media.src;
    return element;
  }

  function show() {
    const media = items[index];
    const element = createMedia(media);
    element.style.setProperty('--ratio', media.ratio);
    stage.replaceChildren(element); // removing a video also stops it

    title.textContent = t(`service.${media.category}.name`);
    counter.textContent = t('lightbox.counter', { current: index + 1, total: items.length });
    ask.dataset.wa = media.category;
    ask.href = buildUrl(whatsappUrl, { category: media.category });
    previous.hidden = next.hidden = items.length < 2;
  }

  function step(offset) {
    index = (index + offset + items.length) % items.length;
    show();
  }

  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());

  dialog.addEventListener('keydown', (event) => {
    if (event.target.tagName === 'VIDEO' || items.length < 2) return; // arrows seek a video
    if (event.key === 'ArrowLeft') step(-1);
    else if (event.key === 'ArrowRight') step(1);
    else return;
    event.preventDefault();
  });

  // The panel fills the dialog, so a click on the dialog itself is a backdrop click.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener('close', () => {
    if (dialog.open) return; // the event is queued: a reopen may have happened first
    stage.replaceChildren();
    if (opener?.isConnected) opener.focus();
  });

  return function open(list, start, from, url) {
    items = list;
    index = start;
    opener = from;
    whatsappUrl = url;
    show();
    dialog.showModal();
  };
}
