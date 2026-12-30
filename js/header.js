// Language switcher and the small-screen navigation popover.

import { t, getLanguage, CHANGE_EVENT } from './i18n.js';

const DESKTOP = '(min-width: 1024px)';

export function initHeader({ onLanguage }) {
  const header = document.getElementById('site-header');
  const nav = header.querySelector('.site-nav');
  const toggle = header.querySelector('.menu-toggle');
  const languageButtons = header.querySelectorAll('[data-lang]');
  const supportsPopover = Object.hasOwn(HTMLElement.prototype, 'popover');
  // ':popover-open' is a syntax error where popovers are unknown.
  const isOpen = () => supportsPopover && nav.matches(':popover-open');
  const close = () => {
    if (isOpen()) nav.hidePopover();
  };

  const labelToggle = () => {
    const key = isOpen() ? 'a11y.closeMenu' : 'a11y.openMenu';
    toggle.dataset.i18nAttr = `aria-label:${key}`;
    toggle.setAttribute('aria-label', t(key));
  };

  for (const button of languageButtons) {
    button.addEventListener('click', () => onLanguage(button.dataset.lang));
  }

  document.addEventListener(CHANGE_EVENT, () => {
    for (const button of languageButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.lang === getLanguage()));
    }
    labelToggle();
  });

  // The header can wrap (narrow screens, large text): menu and anchor offsets follow its real height.
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      document.documentElement.style.setProperty('--header-height', `${header.offsetHeight}px`);
    }).observe(header);
  }

  // Browsers without popover support show the links in the header instead.
  if (!supportsPopover) {
    toggle.hidden = true;
    return;
  }

  nav.addEventListener('toggle', labelToggle);
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) close();
  });
  matchMedia(DESKTOP).addEventListener('change', close);
}
