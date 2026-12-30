// The inquiry builder: event, package, add-ons, date and city become a live WhatsApp message.

import { getServices } from './dataService.js';
import { t, translate, hasTranslations, CHANGE_EVENT } from './i18n.js';
import { createStateView } from './stateView.js';
import { buildMessage, buildUrl } from './whatsappBuilder.js';

const CITY_MAX = 60;

// Same format in every language; both currencies always.
function formatPrice({ eur, mkd }) {
  return `${eur}€ / ${mkd.toLocaleString('en-US')} MKD`;
}

// Local calendar date as YYYY-MM-DD, the format of <input type="date">.
function today() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export async function initInquiry(root, translationsReady) {
  const form = root.querySelector('form');
  const { category, date, city } = form.elements;
  const preview = root.querySelector('[data-preview]');
  const send = root.querySelector('[data-send]');
  const template = root.querySelector('[data-template="choice"]');
  const setState = createStateView(root, { emptyKey: 'services.empty', onRetry: load });
  const errors = new Map(); // field name -> translation key
  let data = null;
  let built = false;

  const cityValue = () => city.value.trim().replace(/\s+/g, ' ');
  const cityError = () => (cityValue().length > CITY_MAX ? 'builder.error.cityLong' : null);
  const dateError = () => {
    if (date.validity.badInput) return 'builder.error.dateInvalid';
    return date.value && date.value < today() ? 'builder.error.datePast' : null;
  };

  function setError(field, key) {
    const message = root.querySelector(`[data-error="${field}"]`);
    if (key) errors.set(field, key);
    else errors.delete(field);
    form.elements[field].setAttribute('aria-invalid', String(Boolean(key)));
    message.hidden = !key;
    const text = key ? t(key, { max: CITY_MAX }) : '';
    // Rewriting the same text would make a screen reader announce it on every keystroke.
    if (message.textContent !== text) message.textContent = text;
  }

  // Invalid values are left out of the message rather than sent.
  function selection() {
    const checked = [...form.querySelectorAll('input:checked')];
    return {
      category: category.value || undefined,
      packageId: checked.find((input) => input.name === 'package')?.value || undefined,
      addons: checked.filter((input) => input.name === 'addon').map((input) => input.value),
      date: !dateError() && date.value ? date.value.split('-').reverse().join('.') : undefined,
      city: (!cityError() && cityValue()) || undefined
    };
  }

  function update() {
    if (!data || !hasTranslations()) return;
    const current = selection();
    preview.textContent = buildMessage(current);
    send.href = buildUrl(data.whatsappUrl, current);
  }

  function createChoice({ type, name, value, nameKey, detailKey, price }) {
    const choice = template.content.firstElementChild.cloneNode(true);
    const input = choice.querySelector('input');
    const detail = choice.querySelector('.choice__detail');
    const cost = choice.querySelector('.choice__price');

    Object.assign(input, { type, name, value });
    choice.querySelector('.choice__name').dataset.i18n = nameKey;
    if (detailKey) detail.dataset.i18n = detailKey;
    else detail.remove();

    if (price) cost.textContent = formatPrice(price);
    else if (price === null) cost.dataset.i18n = 'cta.requestOffer';
    else cost.remove(); // the "no package" option has no price
    return choice;
  }

  function fill(group, choices) {
    root.querySelector(`[data-group="${group}"]`).hidden = choices.length === 0;
    root.querySelector(`[data-list="${group}"]`).replaceChildren(...choices.map(createChoice));
  }

  // Built once; later language changes only retranslate, so selections survive.
  function build() {
    category.length = 1; // keep the placeholder
    for (const service of data.services) {
      const option = new Option('', service.id);
      option.dataset.i18n = service.nameKey;
      category.add(option);
    }

    const packages = data.packages.map((item) => ({
      type: 'radio',
      name: 'package',
      value: item.id,
      nameKey: item.nameKey,
      detailKey: item.contentsKey,
      price: item.price
    }));
    if (packages.length) {
      packages.unshift({ type: 'radio', name: 'package', value: '', nameKey: 'builder.packageNone' });
    }
    fill('packages', packages);
    const none = form.querySelector('input[name="package"][value=""]');
    if (none) none.checked = true;

    fill('addons', data.addons.map((item) => ({
      type: 'checkbox',
      name: 'addon',
      value: item.id,
      nameKey: item.nameKey,
      price: item.price
    })));
    built = true;
  }

  // Without translations the skeleton stays; the page-level error offers the retry.
  function render() {
    if (!data || !hasTranslations()) return;
    if (!built) build();
    translate(root);
    for (const [field, key] of errors) setError(field, key);
    update();
    setState(data.services.length ? 'ready' : 'empty');
  }

  async function load() {
    setState('loading');
    try {
      await translationsReady;
      const { services, packages, addons, studio } = await getServices();
      data = { services, packages, addons, whatsappUrl: studio.whatsappUrl };
      built = false;
      render();
    } catch (error) {
      console.error(error);
      setState('error');
    }
  }

  // Last check on the way out. A valid link opens natively.
  function guard(event) {
    if (event.type === 'auxclick' && event.button !== 1) return;
    const checks = [
      ['category', category.value ? null : 'builder.error.category'],
      ['date', dateError()],
      ['city', cityError()]
    ];
    for (const [field, key] of checks) setError(field, key);
    const invalid = checks.find(([, key]) => key);
    if (!invalid) return update();
    event.preventDefault();
    form.elements[invalid[0]].focus();
  }

  // A sticky panel taller than the window would hide its own button.
  const panel = root.querySelector('.inquiry__preview');
  const fitPanel = () => {
    const header = document.getElementById('site-header').offsetHeight;
    const room = window.innerHeight - header - 2 * parseFloat(getComputedStyle(panel).paddingTop);
    panel.classList.toggle('is-tall', panel.offsetHeight > room);
  };
  if ('ResizeObserver' in window) new ResizeObserver(fitPanel).observe(panel);
  window.addEventListener('resize', fitPanel);

  send.addEventListener('click', guard);
  send.addEventListener('auxclick', guard);
  form.addEventListener('submit', (event) => event.preventDefault());

  form.addEventListener('input', () => {
    // Clear errors as soon as they are fixed; a half-typed date is judged on change.
    if (errors.has('category') && category.value) setError('category', null);
    if (errors.has('date') && !dateError()) setError('date', null);
    setError('city', cityError());
    update();
  });
  form.addEventListener('change', (event) => {
    if (event.target === date) setError('date', dateError());
    update();
  });

  date.min = today();
  date.addEventListener('focus', () => {
    date.min = today();
  });

  document.addEventListener(CHANGE_EVENT, render);
  await load();
}
