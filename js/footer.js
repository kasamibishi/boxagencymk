// Footer contact data, copyright year and the small-screen WhatsApp bar.

import { getServices } from './dataService.js';

// The markup already holds working values, so a failed load changes nothing.
async function fillContacts(footer) {
  try {
    const { studio } = await getServices();
    const contacts = {
      phone: [`tel:${studio.phoneE164}`, studio.phoneDisplay],
      instagram: [studio.instagramUrl, studio.instagramHandle],
      website: [studio.websiteUrl, new URL(studio.websiteUrl).host],
      map: [studio.mapUrl]
    };
    for (const link of footer.querySelectorAll('[data-contact]')) {
      const [href, label] = contacts[link.dataset.contact];
      link.href = href;
      if (label) link.querySelector('[data-value]').textContent = label;
    }
  } catch (error) {
    console.error(error);
  }
}

// Hidden while a section with its own WhatsApp action is on screen (the header icon aside).
function initActionBar(bar) {
  if (!('IntersectionObserver' in window)) return; // stays hidden
  // The bar grows with large text; focus scrolling must keep clear of its real height.
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      document.documentElement.style.setProperty('--bar-height', `${bar.offsetHeight}px`);
    }).observe(bar);
  }
  const headerHeight = document.getElementById('site-header').offsetHeight;
  const inView = new Set();

  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) inView.add(target);
        else inView.delete(target);
      }
      bar.classList.toggle('is-shown', inView.size === 0);
    },
    { rootMargin: `-${headerHeight}px 0px 0px 0px` }
  );
  for (const element of document.querySelectorAll('[data-hides-bar]')) observer.observe(element);
}

export function initFooter(footer, bar) {
  footer.querySelector('[data-year]').textContent = new Date().getFullYear();
  initActionBar(bar);
  return fillContacts(footer);
}
