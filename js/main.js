// Entry point: boots modules and surfaces load failures.

import { resolveLanguage, setLanguage } from './i18n.js';
import { initHeader } from './header.js';
import { initFooter } from './footer.js';
import { initHeroSheet, initPortfolio } from './portfolio.js';
import { initServices } from './services.js';
import { initInquiry } from './inquiry.js';
import { initWhatsappLinks } from './whatsappBuilder.js';

const status = document.getElementById('data-status');
const retry = status.querySelector('button');
let wanted = resolveLanguage();

async function applyLanguage(lang, options) {
  wanted = lang;
  retry.disabled = true;
  try {
    await setLanguage(lang, options);
    status.hidden = true;
  } catch (error) {
    console.error(error);
    status.hidden = false;
  } finally {
    retry.disabled = false;
  }
}

retry.addEventListener('click', () => applyLanguage(wanted));

// Listeners first, so they receive the initial language event.
initHeader({ onLanguage: applyLanguage });
initWhatsappLinks();
initFooter(document.getElementById('contact'), document.querySelector('.action-bar'));

// Blocks show skeletons at once but render only after translations settle.
const translations = applyLanguage(wanted, { persist: false });
initServices(document.getElementById('services-list'), translations);
initPortfolio(document.getElementById('gallery'), document.getElementById('lightbox'), translations);
initInquiry(document.getElementById('inquiry'), translations);
await translations;
await initHeroSheet(document.getElementById('hero-sheet'));
