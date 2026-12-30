// The only module that reads data. Replacing local JSON with an API changes this file alone.

const DATA_URL = new URL('../data/', import.meta.url);
const TIMEOUT_MS = 8000;
const cache = new Map();

function loadJson(file) {
  if (!cache.has(file)) {
    const request = fetch(new URL(file, DATA_URL), { signal: AbortSignal.timeout(TIMEOUT_MS) })
      .then((response) => {
        if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
        return response.json();
      })
      .catch((error) => {
        cache.delete(file); // a failed request must be retryable
        throw error;
      });
    cache.set(file, request);
  }
  // Copies, so a caller cannot mutate the cached data.
  return cache.get(file).then((data) => structuredClone(data));
}

export async function getTranslations(lang) {
  const all = await loadJson('i18n.json');
  if (!Object.hasOwn(all, lang)) throw new Error(`No translations for "${lang}"`);
  return all[lang];
}

export async function getServices() {
  return loadJson('services.json');
}

export async function getPortfolio() {
  return loadJson('portfolio.json');
}
