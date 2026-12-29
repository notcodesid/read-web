// Build step for Vercel: the site is plain files in site/, so "building" is
// checking them. Fails the deploy on a broken internal link, a missing image,
// bad JSON-LD, a page without exactly one <h1>, or a sitemap entry with no page.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../site/', import.meta.url).pathname;
const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url)));
const redirects = new Set(vercel.redirects.map((r) => r.source));
const errors = [];

const fileFor = (path) => {
  const clean = path.split('#')[0].split('?')[0];
  if (clean === '/' || clean === '') return 'index.html';
  const rel = clean.replace(/^\//, '');
  if (existsSync(join(root, rel)) && !rel.endsWith('/')) return rel;
  if (existsSync(join(root, rel + '.html'))) return rel + '.html';
  return null;
};

const pages = readdirSync(root).filter((f) => f.endsWith('.html') && !f.startsWith('google'));
for (const page of pages) {
  const html = readFileSync(join(root, page), 'utf8');
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) errors.push(`${page}: ${h1} <h1> elements`);
  if (!/<title>[^<]+<\/title>/.test(html)) errors.push(`${page}: no <title>`);
  if (!/<meta name="description" content="[^"]+">/.test(html)) errors.push(`${page}: no meta description`);
  if (page !== '404.html' && !/<link rel="canonical" href="https:\/\/www\.budread\.site[^"]*">/.test(html)) errors.push(`${page}: no canonical`);
  for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    if (redirects.has(url)) continue;
    if (!fileFor(url)) errors.push(`${page}: broken link ${url}`);
  }
  for (const [, set] of html.matchAll(/srcset="([^"]+)"/g)) {
    for (const url of set.split(',').map((s) => s.trim().split(/\s+/)[0])) {
      if (!fileFor(url)) errors.push(`${page}: missing srcset image ${url}`);
    }
  }
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) {
    if (!html.includes(`id="${id}"`)) errors.push(`${page}: missing anchor #${id}`);
  }
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const data = JSON.parse(json);
      if (data['@context'] !== 'https://schema.org' || !data['@type']) errors.push(`${page}: JSON-LD without @context/@type`);
      if (data['@type'] === 'FAQPage') {
        for (const q of data.mainEntity) {
          const answer = q.acceptedAnswer.text.replace(/'/g, "'");
          if (!html.includes(q.name) || !html.includes(answer.replace(/&/g, '&amp;'))) errors.push(`${page}: FAQ JSON-LD not shown on page: ${q.name}`);
        }
      }
    } catch (e) {
      errors.push(`${page}: invalid JSON-LD (${e.message})`);
    }
  }
}

const sitemap = readFileSync(join(root, 'sitemap.xml'), 'utf8');
for (const [, loc] of sitemap.matchAll(/<loc>https:\/\/www\.budread\.site([^<]*)<\/loc>/g)) {
  if (!fileFor(loc || '/')) errors.push(`sitemap.xml: no page for ${loc}`);
}
for (const f of ['robots.txt', 'llms.txt', 'og.png', 'favicon.ico']) {
  if (!existsSync(join(root, f))) errors.push(`missing ${f}`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`site/ ok: ${pages.length} pages checked`);
