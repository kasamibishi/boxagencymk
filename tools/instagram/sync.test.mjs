// node --test tools/instagram/sync.test.mjs
// Works in a temporary copy of the data files; the real site is never touched.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sync, classify, jpegSize, createApiSource, createSampleSource, refreshToken } from './sync.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(await readFile(join(here, 'config.json'), 'utf8'));
const sample = createSampleSource(join(here, 'sample'));
const posts = await sample.listPosts();
const MANUAL = { id: 'manual-1', type: 'photo', category: 'baby', ratio: '4/5', src: null, slot: '[REPLACE_ASSET: x.jpg]' };

async function site(t) {
  const root = await mkdtemp(join(tmpdir(), 'ig-sync-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'data'));
  await cp(join(here, '../../data/services.json'), join(root, 'data/services.json'));
  const portfolio = { hero: [{ id: 'hero-1' }], covers: [{ id: 'cover-1' }], items: [MANUAL] };
  await writeFile(join(root, 'data/portfolio.json'), JSON.stringify(portfolio));
  return root;
}

const read = async (root) => JSON.parse(await readFile(join(root, 'data/portfolio.json'), 'utf8'));
const files = async (root) => (await readdir(join(root, 'assets/instagram'))).sort();
const sourceWith = (list, overrides = {}) => ({ ...sample, listPosts: async () => list, ...overrides });
const run = (root, source = sample, extra = {}) => sync({ root, source, config, ...extra });

test('tags: needs opt-in and an event tag, ignoring case, in all scripts', () => {
  assert.deepEqual(classify('#dasma', config), { optedIn: false });
  assert.deepEqual(classify(undefined, config), { optedIn: false });
  assert.equal(classify('#web', config).category, undefined);
  assert.equal(classify('x #WEB y #Dasma.', config).category, 'dasma');
  assert.equal(classify('#web #свршувачка', config).category, 'fejesa');
  assert.equal(classify('#webdesign #dasma', config).optedIn, false);
});

test('first run adds only opted-in media and leaves hand-made entries', async (t) => {
  const root = await site(t);
  const summary = await run(root);
  const { items, hero, covers } = await read(root);

  assert.deepEqual(items.map((i) => i.id), [
    'ig-17900000000000001', 'ig-17900000000000021', 'ig-17900000000000022', 'ig-17900000000000003', 'manual-1'
  ]);
  assert.equal(summary.added.length, 4);
  assert.equal(summary.warnings.length, 2); // licensed reel, missing event tag
  assert.deepEqual(hero, [{ id: 'hero-1' }]);
  assert.deepEqual(covers, [{ id: 'cover-1' }]);
  assert.equal(items[0].ratio, '1080/1350');
  assert.deepEqual([items[3].type, items[3].ratio, items[3].poster], ['video', '720/1280', 'assets/instagram/17900000000000003-poster.jpg']);
  assert.deepEqual([items[1].part, items[2].part, items[0].part], [1, 2, undefined]);
  assert.equal(items[0].date, '10.01.2027');
  assert.ok(!JSON.stringify(items).includes('Invented'), 'captions must not be published');
  assert.equal((await files(root)).length, 5);
});

test('a second run changes nothing and downloads nothing', async (t) => {
  const root = await site(t);
  await run(root);
  const before = await readFile(join(root, 'data/portfolio.json'), 'utf8');
  const summary = await run(root, sourceWith(posts, { download: async () => assert.fail('downloaded again') }));
  assert.deepEqual([summary.added, summary.updated, summary.removed], [[], [], []]);
  assert.equal(await readFile(join(root, 'data/portfolio.json'), 'utf8'), before);
});

test('retagging updates an entry; deleting a post removes it and its files', async (t) => {
  const root = await site(t);
  await run(root);
  const changed = posts
    .filter((p) => p.id !== '17900000000000003')
    .map((p) => (p.id === '17900000000000001' ? { ...p, caption: '#web #dasma' } : p));
  const summary = await run(root, sourceWith(changed));

  assert.deepEqual(summary.removed, ['ig-17900000000000003']);
  assert.ok(summary.updated.includes('ig-17900000000000001'));
  assert.equal((await read(root)).items[0].category, 'dasma');
  assert.deepEqual(await files(root), ['17900000000000001.jpg', '17900000000000021.jpg', '17900000000000022.jpg']);
});

test('refuses to empty the portfolio when posts or captions are missing', async (t) => {
  const root = await site(t);
  await run(root);
  const before = await readFile(join(root, 'data/portfolio.json'), 'utf8');

  await assert.rejects(run(root, sourceWith([])), /returned no posts/);
  await assert.rejects(run(root, sourceWith(posts.map(({ caption, ...p }) => p))), /caption/);
  assert.equal(await readFile(join(root, 'data/portfolio.json'), 'utf8'), before);
  assert.equal((await files(root)).length, 5);

  const forced = await run(root, sourceWith([]), { allowEmpty: true });
  assert.equal(forced.removed.length, 4);
  assert.deepEqual((await read(root)).items, [MANUAL]);
  assert.deepEqual(await files(root), []);
});

test('a failed or wrong download never removes a live item', async (t) => {
  const root = await site(t);
  await run(root);
  await rm(join(root, 'assets/instagram/17900000000000001.jpg'));
  const summary = await run(root, sourceWith(posts, { download: async () => Buffer.from('<html>expired</html>') }));
  assert.deepEqual(summary.removed, []);
  assert.ok(summary.warnings.some((w) => w.includes('kept the previous copy')));
});

test('dry run writes nothing', async (t) => {
  const root = await site(t);
  const before = await readFile(join(root, 'data/portfolio.json'), 'utf8');
  const summary = await run(root, sample, { dryRun: true });
  assert.equal(summary.added.length, 4);
  assert.equal(await readFile(join(root, 'data/portfolio.json'), 'utf8'), before);
  await assert.rejects(readdir(join(root, 'assets')), /ENOENT/);
});

test('an unknown category in the config stops the run', async (t) => {
  const root = await site(t);
  await assert.rejects(sync({ root, source: sample, config: { ...config, categories: { dsama: ['x'] } } }), /unknown category/);
});

test('ids that could escape the folder are rejected', async (t) => {
  const root = await site(t);
  const evil = { id: '../../x', media_type: 'IMAGE', caption: '#web #dasma', media_url: 'sample:photo.jpg' };
  await assert.rejects(run(root, sourceWith([evil])), /unexpected media id/);
});

test('reads JPEG dimensions', async () => {
  assert.deepEqual(jpegSize(await readFile(join(here, 'sample/slide.jpg'))), { width: 1080, height: 1080 });
});

const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

test('API: pages through posts and fetches per id when a list returns ids only', async () => {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url.pathname);
    const after = url.searchParams.get('after');
    if (url.pathname.endsWith('/me')) return reply({ user_id: '42' });
    if (url.pathname.endsWith('/42/media')) {
      if (!after) return reply({ data: [{ id: '1' }], paging: { cursors: { after: 'a' } } });
      if (after === 'a') return reply({ data: [{ id: '2', media_type: 'IMAGE' }], paging: { cursors: { after: 'b' } } });
      return reply({ data: [] });
    }
    return reply({ id: '1', media_type: 'IMAGE', caption: 'hi' });
  };
  const found = await createApiSource({ token: 'SECRET', version: 'v1', fetchImpl }).listPosts();
  assert.deepEqual(found.map((p) => p.id), ['1', '2']);
  assert.ok(calls.includes('/v1/1'));
});

test('API: errors never contain the token', async () => {
  const failing = async () => reply({ error: { message: 'bad token SECRET' } }, 400);
  const broken = async (url) => {
    throw new TypeError(`cannot reach ${url}`);
  };
  for (const fetchImpl of [failing, broken]) {
    await assert.rejects(createApiSource({ token: 'SECRET', version: 'v1', fetchImpl }).listPosts(), (error) => {
      assert.ok(!error.message.includes('SECRET'), error.message);
      return true;
    });
  }
});

test('API: refreshes the token and refuses non-https media', async () => {
  const fetchImpl = async (url) => {
    assert.equal(url.pathname, '/refresh_access_token');
    assert.equal(url.searchParams.get('grant_type'), 'ig_refresh_token');
    return reply({ access_token: 'NEW' });
  };
  assert.equal(await refreshToken('OLD', fetchImpl), 'NEW');
  await assert.rejects(createApiSource({ token: 'x', version: 'v1' }).download('file:///etc/passwd'), /https/);
});
