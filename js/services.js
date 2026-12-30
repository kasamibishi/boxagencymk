// Services grid: one frame per event type with a pre-selected WhatsApp trigger.

import { getServices, getPortfolio } from './dataService.js';
import { t, translate, hasTranslations, CHANGE_EVENT } from './i18n.js';
import { createFrame } from './frame.js';
import { createStateView } from './stateView.js';
import { buildUrl } from './whatsappBuilder.js';

const SKELETON_COUNT = 8;
// Rendered cover widths, for choosing a file from srcset. The first two entries are the large ones.
const LARGE_SIZES = '(min-width: 768px) 560px, 100vw';
const SMALL_SIZES = '(min-width: 768px) 370px, 50vw';

export async function initServices(root, translationsReady) {
  const list = root.querySelector('.services__grid');
  const entryTemplate = root.querySelector('[data-template="entry"]');
  const skeletonTemplate = root.querySelector('[data-template="skeleton"]');
  const setState = createStateView(root, { emptyKey: 'services.empty', onRetry: load });
  let data = null;
  let built = false;

  function createEntry(service, index) {
    const entry = entryTemplate.content.firstElementChild.cloneNode(true);
    const cover = data.covers.find((item) => item.id === service.coverId);
    const ask = entry.querySelector('.service__ask');

    if (cover) {
      entry.prepend(createFrame(cover, { decorative: true, sizes: index < 2 ? LARGE_SIZES : SMALL_SIZES }));
    }
    entry.querySelector('h3').dataset.i18n = service.nameKey;
    entry.querySelector('.service__description').dataset.i18n = service.descriptionKey;
    ask.querySelector('span').dataset.i18n = 'cta.ask';
    ask.dataset.wa = service.id;
    ask.dataset.nameKey = service.nameKey;
    return entry;
  }

  // Built once; a language change only rewrites text, so images and focus stay.
  // Without translations the skeleton stays; the page-level error offers the retry.
  function render() {
    if (!data || !hasTranslations()) return;
    if (!built) {
      list.replaceChildren(...data.services.map(createEntry));
      translate(list);
      built = true;
    }
    for (const ask of list.querySelectorAll('.service__ask')) {
      ask.setAttribute('aria-label', `${t('cta.askWhatsapp')}: ${t(ask.dataset.nameKey)}`);
      ask.href = buildUrl(data.whatsappUrl, { category: ask.dataset.wa });
    }
    setState(data.services.length ? 'ready' : 'empty');
  }

  async function load() {
    setState('loading');
    built = false;
    list.replaceChildren(
      ...Array.from({ length: SKELETON_COUNT }, () => skeletonTemplate.content.firstElementChild.cloneNode(true))
    );
    try {
      await translationsReady;
      const [{ services, studio }, { covers }] = await Promise.all([getServices(), getPortfolio()]);
      data = { services, covers, whatsappUrl: studio.whatsappUrl };
      render();
    } catch (error) {
      console.error(error);
      list.replaceChildren();
      setState('error');
    }
  }

  document.addEventListener(CHANGE_EVENT, render);
  await load();
}
