// Loading, ready, empty and error states shared by data-driven blocks.
// Expects a .state-message child holding a <p>, a [data-retry] button and [data-empty-action] controls.

import { t, hasTranslations } from './i18n.js';

export function createStateView(root, { emptyKey, errorKey = 'common.error', onRetry }) {
  const message = root.querySelector('.state-message');
  const text = message.querySelector('p');
  const retry = message.querySelector('[data-retry]');
  const actions = message.querySelectorAll('[data-empty-action]');

  retry.addEventListener('click', onRetry);

  return function setState(state) {
    root.dataset.state = state;
    root.setAttribute('aria-busy', String(state === 'loading'));
    message.hidden = state !== 'error' && state !== 'empty';
    retry.hidden = state !== 'error';
    for (const action of actions) action.hidden = state !== 'empty';
    if (message.hidden) return;

    const key = state === 'empty' ? emptyKey : errorKey;
    text.dataset.i18n = key;
    if (hasTranslations()) text.textContent = t(key);
  };
}
