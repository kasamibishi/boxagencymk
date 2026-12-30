// Mirrors opted-in Instagram posts into data/portfolio.json and assets/instagram/.
// Usage and setup: README.md beside this file. Runs server-side only: the access token is a secret.

import { readFile, writeFile, rename, mkdir, readdir, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const API = 'https://graph.instagram.com';
const FIELDS = 'id,media_type,media_url,thumbnail_url,caption,timestamp';
const CHILD_FIELDS = 'id,media_type,media_url,thumbnail_url';
const MEDIA_DIR = 'assets/instagram';
const MAX_SCAN = 10000; // the API's own ceiling
const MAX_BYTES = 200 * 1024 * 1024;
const REFRESH_AFTER_DAYS = 7; // tokens last 60 days and must be over 24h old to refresh

/* ---------- Instagram ---------- */

async function getJson(path, params, token, fetchImpl) {
  const url = new URL(`${API}/${path}`);
  for (const [key, value] of Object.entries({ ...params, access_token: token })) url.searchParams.set(key, value);

  let response;
  try {
    response = await fetchImpl(url, { signal: AbortSignal.timeout(30000) });
  } catch (error) {
    throw new Error(`Instagram request failed (${error.name})`); // the URL holds the token: never print it
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    const detail = body?.error?.message?.replaceAll(token, '***') ?? 'no detail';
    throw new Error(`Instagram API ${response.status}: ${detail}`);
  }
  return body;
}

export function createApiSource({ token, version, fetchImpl = fetch }) {
  const get = (path, params = {}) => getJson(path, params, token, fetchImpl);

  // The docs show these lists returning ids only, so fetch per id when fields are not expanded.
  const expand = async (items, fields) => {
    const full = [];
    for (const item of items) full.push(item.media_type ? item : await get(`${version}/${item.id}`, { fields }));
    return full;
  };

  return {
    async listPosts() {
      const me = await get(`${version}/me`, { fields: 'user_id,username' });
      if (!me.user_id) throw new Error('Instagram did not return an account id');

      const posts = [];
      const seen = new Set();
      let after;
      while (posts.length < MAX_SCAN) {
        const page = await get(`${version}/${me.user_id}/media`, { fields: FIELDS, ...(after && { after }) });
        if (!page.data?.length) break;
        posts.push(...(await expand(page.data, FIELDS)));
        after = page.paging?.cursors?.after;
        if (!after || seen.has(after)) break;
        seen.add(after);
      }
      return posts;
    },

    async children(id) {
      const page = await get(`${version}/${id}/children`, { fields: CHILD_FIELDS });
      return expand(page.data ?? [], CHILD_FIELDS);
    },

    async download(url) {
      if (new URL(url).protocol !== 'https:') throw new Error('refusing a non-https media link');
      const response = await fetchImpl(url, { signal: AbortSignal.timeout(120000) });
      if (!response.ok) throw new Error(`download failed with HTTP ${response.status}`);
      if (Number(response.headers.get('content-length')) > MAX_BYTES) throw new Error('file too large');
      return Buffer.from(await response.arrayBuffer());
    }
  };
}

/** Offline stand-in: posts.json plus media files referenced as "sample:<name>". */
export function createSampleSource(directory) {
  const load = async () => JSON.parse(await readFile(join(directory, 'posts.json'), 'utf8'));
  return {
    listPosts: async () => (await load()).posts,
    children: async (id) => (await load()).children[id] ?? [],
    async download(url) {
      const name = /^sample:([\w-]+\.(?:jpg|mp4))$/.exec(url)?.[1];
      if (!name) throw new Error(`not a sample link: ${url}`);
      return readFile(join(directory, name));
    }
  };
}

export async function refreshToken(token, fetchImpl = fetch) {
  const body = await getJson('refresh_access_token', { grant_type: 'ig_refresh_token' }, token, fetchImpl);
  if (!body.access_token) throw new Error('refresh returned no token');
  return body.access_token;
}

/* ---------- Selection ---------- */

/** A post is published only with the opt-in tag AND a tag naming its event type. */
export function classify(caption, config) {
  const tags = new Set((caption?.match(/#[\p{L}\p{M}\p{N}_]+/gu) ?? []).map((tag) => tag.slice(1).toLowerCase()));
  if (!tags.has(config.optInTag.toLowerCase())) return { optedIn: false };
  const category = Object.keys(config.categories).find((id) =>
    config.categories[id].some((tag) => tags.has(tag.toLowerCase()))
  );
  return { optedIn: true, category };
}

/* ---------- Files ---------- */

const isJpeg = (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
const isMp4 = (bytes) => bytes.toString('ascii', 4, 8) === 'ftyp';

/** Reads width and height from the JPEG start-of-frame marker. */
export function jpegSize(bytes) {
  for (let i = 2; i + 9 < bytes.length; ) {
    if (bytes[i] !== 0xff) return null;
    const marker = bytes[i + 1];
    if (marker === 0xff) {
      i += 1;
      continue;
    }
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: bytes.readUInt16BE(i + 5), width: bytes.readUInt16BE(i + 7) };
    }
    i += 2 + bytes.readUInt16BE(i + 2);
  }
  return null;
}

async function replaceFile(path, content) {
  await writeFile(`${path}.tmp`, content);
  await rename(`${path}.tmp`, path);
}

// A file already on disk is reused: Instagram media under one id does not change.
async function ensureFile(root, relative, url, isValid, source) {
  const path = join(root, relative);
  if (existsSync(path)) return readFile(path);
  const bytes = await source.download(url);
  if (!isValid(bytes)) throw new Error('not the expected file type');
  await replaceFile(path, bytes);
  return bytes;
}

// Same shape as the hand-written file: one entry per line.
function serialize(portfolio) {
  const line = (entry) => `    ${JSON.stringify(entry).replace(/":/g, '": ').replace(/,"/g, ', "').replace(/^\{/, '{ ').replace(/\}$/, ' }')}`;
  const blocks = Object.entries(portfolio).map(([key, list]) => `  "${key}": [\n${list.map(line).join(',\n')}\n  ]`);
  return `{\n${blocks.join(',\n')}\n}\n`;
}

/* ---------- Sync ---------- */

const formatDate = (timestamp) => {
  const [year, month, day] = String(timestamp).slice(0, 10).split('-');
  return `${day}.${month}.${year}`;
};

/** Everything the opted-in posts should show, newest first, before any download. */
async function collect(posts, source, config, warnings) {
  const wanted = [];
  const ordered = [...posts].sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
  for (const post of ordered) {
    const { optedIn, category } = classify(post.caption, config);
    if (!optedIn) continue;
    if (!category) {
      warnings.push(`post ${post.id} has #${config.optInTag} but no event tag: skipped`);
      continue;
    }
    const media = post.media_type === 'CAROUSEL_ALBUM' ? await source.children(post.id) : [post];
    for (const item of media.slice(0, config.maxPerPost)) {
      if (!/^\d+$/.test(item.id)) throw new Error(`unexpected media id: ${item.id}`); // ids become file names
      const video = item.media_type === 'VIDEO';
      if (!item.media_url || (video && !item.thumbnail_url)) {
        warnings.push(`media ${item.id}: Instagram gave no file (usual for licensed audio): skipped`);
        continue;
      }
      wanted.push({ item, video, category, date: formatDate(post.timestamp) });
    }
  }
  return wanted.slice(0, config.maxItems);
}

async function buildEntry(root, { item, video, category, date }, source, dryRun) {
  const src = `${MEDIA_DIR}/${item.id}.${video ? 'mp4' : 'jpg'}`;
  const poster = video ? `${MEDIA_DIR}/${item.id}-poster.jpg` : null;
  let ratio = video ? '9/16' : '4/5';

  if (!dryRun) {
    const image = await ensureFile(root, video ? poster : src, video ? item.thumbnail_url : item.media_url, isJpeg, source);
    if (video) await ensureFile(root, src, item.media_url, isMp4, source);
    const size = jpegSize(image);
    if (size) ratio = `${size.width}/${size.height}`;
  }

  return {
    id: `ig-${item.id}`,
    source: 'instagram',
    type: video ? 'video' : 'photo',
    category,
    ratio,
    src,
    ...(video && { poster }),
    date
  };
}

// Entries sharing category, type and date get a number so their labels differ.
function numberDuplicates(entries) {
  const key = (entry) => `${entry.category} ${entry.type} ${entry.date}`;
  const totals = new Map();
  for (const entry of entries) totals.set(key(entry), (totals.get(key(entry)) ?? 0) + 1);
  const used = new Map();
  for (const entry of entries) {
    delete entry.part;
    if (totals.get(key(entry)) < 2) continue;
    used.set(key(entry), (used.get(key(entry)) ?? 0) + 1);
    entry.part = used.get(key(entry));
  }
  return entries;
}

export async function sync({ root, source, config, dryRun = false, allowEmpty = false }) {
  const portfolioPath = join(root, 'data/portfolio.json');
  const original = await readFile(portfolioPath, 'utf8');
  const portfolio = JSON.parse(original);
  const { services } = JSON.parse(await readFile(join(root, 'data/services.json'), 'utf8'));

  for (const id of Object.keys(config.categories)) {
    if (!services.some((service) => service.id === id)) throw new Error(`config names an unknown category: ${id}`);
  }

  const previous = new Map(portfolio.items.filter((i) => i.source === 'instagram').map((i) => [i.id, i]));
  const posts = await source.listPosts();
  const warnings = [];

  // Guard against wiping the portfolio because of an API change or glitch.
  const noCaptions = posts.every((post) => !post.caption);
  if (previous.size && !allowEmpty && noCaptions) {
    throw new Error(
      posts.length
        ? 'No post came back with a caption, so tags cannot be read. Nothing changed. Use --allow-empty if the captions were really removed.'
        : 'Instagram returned no posts. Nothing changed. Use --allow-empty if the account really is empty.'
    );
  }
  if (posts.length && noCaptions) warnings.push('no post came back with a caption: check that the API returns captions');

  if (!dryRun) await mkdir(join(root, MEDIA_DIR), { recursive: true });

  const synced = [];
  for (const candidate of await collect(posts, source, config, warnings)) {
    try {
      synced.push(await buildEntry(root, candidate, source, dryRun));
    } catch (error) {
      const kept = previous.get(`ig-${candidate.item.id}`);
      if (kept) synced.push({ ...kept }); // a failed download must not remove a live item
      warnings.push(`media ${candidate.item.id}: ${error.message}${kept ? ' (kept the previous copy)' : ''}`);
    }
  }
  numberDuplicates(synced);

  const ids = new Set(synced.map((entry) => entry.id));
  const summary = {
    added: synced.filter((e) => !previous.has(e.id)).map((e) => e.id),
    updated: synced.filter((e) => previous.has(e.id) && JSON.stringify(previous.get(e.id)) !== JSON.stringify(e)).map((e) => e.id),
    removed: [...previous.keys()].filter((id) => !ids.has(id)),
    total: synced.length,
    posts: posts.length,
    warnings
  };
  if (dryRun) return summary;

  portfolio.items = [...synced, ...portfolio.items.filter((i) => i.source !== 'instagram')];
  const next = serialize(portfolio);
  if (next !== original.replace(/\r\n/g, '\n')) await replaceFile(portfolioPath, next);

  // Only after the list no longer points at them.
  const referenced = new Set(synced.flatMap((e) => [e.src, e.poster]).filter(Boolean));
  for (const name of await readdir(join(root, MEDIA_DIR))) {
    const ours = /^\d+(-poster)?\.(jpg|mp4)(\.tmp)?$/.test(name);
    if (ours && !referenced.has(`${MEDIA_DIR}/${name}`)) await rm(join(root, MEDIA_DIR, name));
  }
  return summary;
}

/* ---------- Command line ---------- */

async function loadToken() {
  if (process.env.IG_ACCESS_TOKEN) return process.env.IG_ACCESS_TOKEN.trim();

  // Outside the site folder, so a web server can never hand it out.
  const file = process.env.IG_TOKEN_FILE || join(homedir(), '.studio-box-instagram-token');
  if (!existsSync(file)) throw new Error(`No access token. Set IG_ACCESS_TOKEN or save one to ${file}`);
  const token = (await readFile(file, 'utf8')).trim();

  if (Date.now() - (await stat(file)).mtimeMs < REFRESH_AFTER_DAYS * 86400000) return token;
  try {
    const fresh = await refreshToken(token);
    await writeFile(file, fresh, { mode: 0o600 });
    return fresh;
  } catch (error) {
    console.warn(`warning: could not refresh the token: ${error.message}`);
    return token;
  }
}

async function main(args) {
  const here = dirname(fileURLToPath(import.meta.url));
  const flag = (name) => args.includes(name);
  const rootAt = args.indexOf('--root');
  const root = rootAt === -1 ? resolve(here, '../..') : resolve(args[rootAt + 1]);
  const config = JSON.parse(await readFile(join(here, 'config.json'), 'utf8'));
  const sample = flag('--sample');
  // Sample posts are invented: never write them into the real site.
  const dryRun = flag('--dry-run') || (sample && rootAt === -1);

  const source = sample
    ? createSampleSource(join(here, 'sample'))
    : createApiSource({ token: await loadToken(), version: config.apiVersion });

  const summary = await sync({ root, source, config, dryRun, allowEmpty: flag('--allow-empty') });

  console.log(`${dryRun ? 'DRY RUN, nothing written. ' : ''}${summary.posts} posts read, ${summary.total} items published`);
  for (const key of ['added', 'updated', 'removed']) console.log(`  ${key}: ${summary[key].length}`);
  for (const warning of summary.warnings) console.warn(`  warning: ${warning}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`sync failed: ${error.message}`);
    process.exitCode = 1;
  });
}
