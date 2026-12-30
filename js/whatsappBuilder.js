// Builds pre-filled WhatsApp messages and keeps [data-wa] links in the active language.

import { getServices } from './dataService.js';
import { t, CHANGE_EVENT } from './i18n.js';

export function buildMessage({ category, packageId, addons = [], date, city } = {}) {
  const lines = [t('wa.greeting'), t('wa.intro')];
  if (category) lines.push(t('wa.category', { category: t(`service.${category}.name`) }));
  if (packageId) lines.push(t('wa.package', { package: t(`package.${packageId}.name`) }));
  if (addons.length) {
    lines.push(t('wa.addons', { addons: addons.map((id) => t(`addon.${id}.name`)).join(', ') }));
  }
  if (date) lines.push(t('wa.date', { date }));
  if (city) lines.push(t('wa.city', { city }));
  lines.push(t('wa.closing'));
  return lines.join('\n');
}

export function buildUrl(baseUrl, selection) {
  return `${baseUrl}?text=${encodeURIComponent(buildMessage(selection))}`;
}

// data-wa holds an optional category id. On failure the plain wa.me href in the markup stays.
async function refreshLinks() {
  try {
    const { studio } = await getServices();
    for (const link of document.querySelectorAll('[data-wa]')) {
      link.href = buildUrl(studio.whatsappUrl, { category: link.dataset.wa || undefined });
    }
  } catch (error) {
    console.error(error);
  }
}

export function initWhatsappLinks() {
  document.addEventListener(CHANGE_EVENT, refreshLinks);
}
