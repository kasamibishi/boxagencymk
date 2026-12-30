// Hero contact sheet and the filterable portfolio.

import { getPortfolio, getServices } from './dataService.js';
import { createFrame, mediaTitle } from './frame.js';
import { t, translate, hasTranslations, CHANGE_EVENT } from './i18n.js';
import { createLightbox } from './lightbox.js';
import { createStateView } from './stateView.js';

// Rendered widths of the hero frames, for choosing a file from srcset.
const HERO_SIZES = {
  '4/5': '(min-width: 1024px) 282px, 36vw',
  '3/2': '(min-width: 1024px) 528px, 68vw'
};

const THUMB_SIZES = '(min-width: 1024px) 280px, (min-width: 768px) 33vw, 50vw';

const SKELETON_RATIOS = ['4/5', '16/9', '3/2', '3/2', '4/5', '16/9', '3/2', '4/5'];

export function initHeroSheet(sheet) {
  const rows = sheet.querySelectorAll('.sheet__row');
  const setState = createStateView(sheet, { emptyKey: 'portfolio.mediaUnavailable', onRetry: load });
  let frames = null;

  function render() {
    if (!frames?.length) return;
    const half = Math.ceil(frames.length / 2);
    rows.forEach((row, index) => {
      const slice = frames.slice(index * half, (index + 1) * half);
      row.replaceChildren(
        ...slice.map((media, i) =>
          createFrame(media, { eager: true, priority: index + i === 0, sizes: HERO_SIZES[media.ratio] })
        )
      );
    });
  }

  async function load() {
    setState('loading');
    try {
      ({ hero: frames } = await getPortfolio());
      render();
      setState(frames.length ? 'ready' : 'empty');
    } catch (error) {
      console.error(error);
      setState('error');
    }
  }

  return load(); // alt text follows the language through data-i18n-attr
}

export async function initPortfolio(root, dialog, translationsReady) {
  const list = root.querySelector('.gallery');
  const template = root.querySelector('[data-template="shot"]');
  const filters = root.querySelectorAll('.filters button');
  const showAll = root.querySelector('[data-show-all]');
  const contact = root.querySelector('.state-message a');
  const openLightbox = createLightbox(dialog);
  const setState = createStateView(root, {
    emptyKey: 'portfolio.empty',
    errorKey: 'portfolio.error',
    onRetry: load
  });
  let data = null;
  let cards = null; // built once per load, so images survive filtering and language changes
  let filter = 'all';

  const matches = (media) => filter === 'all' || media.type === filter;

  const enableFilters = (enabled) => {
    for (const button of filters) button.disabled = !enabled;
  };

  function createShot(media) {
    const item = template.content.firstElementChild.cloneNode(true);
    const button = item.querySelector('button');
    button.prepend(createFrame(media, { decorative: true, tag: 'span', sizes: THUMB_SIZES }));
    button.querySelector('.shot__name').dataset.i18n = `service.${media.category}.name`;
    button.querySelector('.shot__play').toggleAttribute('hidden', media.type !== 'video');
    button.addEventListener('click', () => {
      const shown = data.items.filter(matches);
      openLightbox(shown, shown.indexOf(media), button, data.whatsappUrl);
    });
    return { media, item, button };
  }

  function render() {
    if (!data || !hasTranslations()) return;
    if (!cards) {
      cards = data.items.map(createShot);
      list.replaceChildren(...cards.map((card) => card.item));
      translate(list);
    }
    for (const { media, item, button } of cards) {
      item.hidden = !matches(media);
      button.setAttribute('aria-label', t('portfolio.open', { title: mediaTitle(media) }));
    }
    const shown = data.items.filter(matches);
    list.dataset.filter = filter;
    enableFilters(data.items.length > 0);
    setState(shown.length ? 'ready' : 'empty');
    // With nothing at all, "show all" leads nowhere: offer WhatsApp instead.
    showAll.hidden = data.items.length === 0;
    contact.hidden = data.items.length > 0;
  }

  function select(value) {
    filter = value;
    for (const button of filters) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
    }
    render();
  }

  function createSkeleton(ratio) {
    const item = document.createElement('li');
    item.setAttribute('aria-hidden', 'true');
    const frame = document.createElement('div');
    frame.className = 'frame frame--skeleton';
    frame.style.aspectRatio = ratio;
    item.append(frame);
    return item;
  }

  async function load() {
    setState('loading');
    enableFilters(false);
    cards = null;
    list.replaceChildren(...SKELETON_RATIOS.map(createSkeleton));
    try {
      await translationsReady;
      const [{ items }, { studio }] = await Promise.all([getPortfolio(), getServices()]);
      data = { items, whatsappUrl: studio.whatsappUrl };
      render();
    } catch (error) {
      console.error(error);
      list.replaceChildren();
      setState('error');
    }
  }

  for (const button of filters) {
    button.addEventListener('click', () => select(button.dataset.filter));
  }
  showAll.addEventListener('click', () => {
    select('all');
    filters[0].focus(); // the button just pressed is now hidden
  });
  document.addEventListener(CHANGE_EVENT, render);
  await load();
}
