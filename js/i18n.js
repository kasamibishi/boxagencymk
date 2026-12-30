// Translation state and DOM application.
// Markup contract: data-i18n="key" replaces textContent (put it on a text-only element);
// data-i18n-attr="aria-label:key;alt:key" sets attributes.

import { getTranslations } from './dataService.js';

export const LANGUAGES = Object.freeze(['sq', 'mk', 'en']);
export const DEFAULT_LANGUAGE = 'sq';
export const CHANGE_EVENT = 'i18n:change';

const STORAGE_KEY = 'studiobox.lang';
const ATTRIBUTES = new Set(['aria-label', 'alt', 'title', 'placeholder', 'content']);

let current = DEFAULT_LANGUAGE;
let dictionary = {};
let fallback = {};
let latestRequest = 0;

// Storage throws in some private modes; the preference is then simply not remembered.
function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStored(lang) {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* see above */
  }
}

// ?lang= outranks storage, so keep it in step or a reload would undo the visitor's choice.
function syncUrl(lang) {
  const url = new URL(location.href);
  if (!url.searchParams.has('lang')) return;
  url.searchParams.set('lang', lang);
  history.replaceState(history.state, '', url);
}

export function resolveLanguage() {
  const candidates = [new URLSearchParams(location.search).get('lang'), readStored()];
  return candidates.find((lang) => LANGUAGES.includes(lang)) ?? DEFAULT_LANGUAGE;
}

export function getLanguage() {
  return current;
}

export function hasTranslations() {
  return Object.keys(dictionary).length > 0;
}

function has(key) {
  return Object.hasOwn(dictionary, key) || Object.hasOwn(fallback, key);
}

export function t(key, params = {}) {
  if (!Object.hasOwn(dictionary, key)) console.warn(`i18n: "${key}" missing for "${current}"`);
  const template = dictionary[key] ?? fallback[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name) => params[name] ?? match);
}

function matching(root, selector) {
  const found = [...root.querySelectorAll(selector)];
  if (root instanceof Element && root.matches(selector)) found.unshift(root);
  return found;
}

export function translate(root = document) {
  for (const element of matching(root, '[data-i18n]')) {
    const key = element.dataset.i18n;
    if (has(key)) element.textContent = t(key); // unknown key keeps the HTML fallback
  }
  for (const element of matching(root, '[data-i18n-attr]')) {
    for (const pair of element.dataset.i18nAttr.split(';')) {
      const [attribute, key] = pair.split(':').map((part) => part.trim());
      if (ATTRIBUTES.has(attribute) && has(key)) element.setAttribute(attribute, t(key));
    }
  }
}

/** Rejects if translations cannot be loaded; the page then keeps its current text. */
export async function setLanguage(lang, { persist = true } = {}) {
  if (!LANGUAGES.includes(lang)) throw new RangeError(`Unsupported language: ${lang}`);
  const request = ++latestRequest;
  const [next, base] = await Promise.all([getTranslations(lang), getTranslations(DEFAULT_LANGUAGE)]);
  if (request !== latestRequest) return; // a newer choice won

  current = lang;
  dictionary = next;
  fallback = base;
  document.documentElement.lang = lang;
  translate();

  if (persist) {
    writeStored(lang);
    syncUrl(lang);
  }
  document.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { lang } }));
}

export function initI18n() {
  return setLanguage(resolveLanguage(), { persist: false });
}
