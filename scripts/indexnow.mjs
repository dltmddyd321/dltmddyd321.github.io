// Tells IndexNow engines (Bing, Naver, Yandex…) which pages changed.
//
//   node scripts/indexnow.mjs <base-ref>   pages whose content changed since <base-ref>
//   node scripts/indexnow.mjs --all        every page in the sitemap
//
// One request reaches every participating engine. Google does not take part.
import { execFileSync } from 'node:child_process';

const SITE = 'https://dltmddyd321.github.io';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
// Public by design: engines check it against /<key>.txt on the site.
const KEY = '8c3ed5aaf3c794cc492d7ef3c6997ddd';

async function sitemapUrls() {
  const response = await fetch(`${SITE}/sitemap-0.xml`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`sitemap: HTTP ${response.status}`);
  const xml = await response.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
}

function changedUrls(base) {
  const files = execFileSync(
    'git',
    ['diff', '--name-only', '-z', base, 'HEAD', '--', 'src/content'],
    { encoding: 'utf-8' },
  );
  return files
    .split('\0')
    .filter(Boolean)
    .map((file) => file.replace(/^src\/content/, '').replace(/\.\w+$/, '/'))
    .map((path) => new URL(path, SITE).href);
}

const base = process.argv[2];
if (!base) throw new Error('Pass a base ref or --all');

// Drafts and noindex pages are absent from the sitemap, so they never go out.
const indexable = await sitemapUrls();
const changed = base === '--all' ? indexable : changedUrls(base);
const urlList = indexable.filter((url) => changed.includes(url));

if (urlList.length === 0) {
  console.log('IndexNow: nothing changed');
} else {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(SITE).host, key: KEY, urlList }),
  });
  if (!response.ok) throw new Error(`IndexNow: HTTP ${response.status} ${await response.text()}`);
  console.log(`IndexNow: HTTP ${response.status}, ${urlList.length} pages`);
}
