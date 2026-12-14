import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const base = process.argv[2] ?? 'http://127.0.0.1:3100';
const get = async path => { const response = await fetch(base + path); assert.equal(response.status, 200, path); return response.text(); };
for (const locale of ['bg', 'en']) {
  const path = `/${locale}/gallery`;
  const html = await get(path);
  assert.equal((html.match(/<h1(?:\s|>)/g) ?? []).length, 1);
  assert.ok(html.includes(`rel="canonical" href="https://bg-greenyard.com${path}"`));
  for (const lang of ['bg', 'en']) assert.ok(html.includes(`hrefLang="${lang}" href="https://bg-greenyard.com/${lang}/gallery"`));
  assert.ok(html.includes(`property="og:url" content="https://bg-greenyard.com${path}"`));
  assert.ok(html.includes(`href="/${locale}/contact"`));
  assert.equal((html.match(/aria-pressed="(?:true|false)"/g) ?? []).length, 6);
  assert.equal((html.match(/data-pswp-width=/g) ?? []).length, 6);
  assert.ok(html.includes(locale === 'bg' ? 'Зареди още снимки' : 'Load more photos'));
  assert.ok(html.includes(locale === 'bg' ? 'Искате и Вашата градина да изглежда така?' : 'Would you like your garden to look like this?'));
  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  const gallery = schemas.find(schema => schema['@type'] === 'ImageGallery');
  assert.equal(gallery.inLanguage, locale);
  assert.equal(gallery.image.length, 8);
  for (const photo of gallery.image) {
    const asset = new URL(photo.contentUrl).pathname;
    const meta = await sharp(await readFile('public' + asset)).metadata();
    assert.equal(meta.width, photo.width, asset);
    assert.equal(meta.height, photo.height, asset);
    assert.equal((await fetch(base + asset, { method: 'HEAD' })).status, 200);
    assert.ok(!asset.includes('19-10-38') && !asset.includes('19-10-42') && !asset.includes('garden-lighting'), 'Exclude known illustrative lighting stock');
  }
  assert.ok(html.includes('preload="none"'));
  const home = await get(`/${locale}`);
  assert.equal((home.match(/data-pswp-width=/g) ?? []).length, 6);
  if (locale === 'en') assert.ok(home.includes('alt="Landscaped garden in Sofia"'));
}
console.log('Gallery: BG/EN metadata, categories, initial batch, CTA, original dimensions, stock exclusion, video deferral, homepage lightbox links passed.');
