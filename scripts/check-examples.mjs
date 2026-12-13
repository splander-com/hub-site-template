#!/usr/bin/env node
// Builds and checks the template with each config in examples/, then puts the
// original site.config.json back. A last case adds a generated picture to prove
// that images resolve under a base path, and that check:site notices a missing one.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const at = (...parts) => join(root, ...parts);
const read = (path) => readFileSync(at(path), 'utf8');

// Every file a case may change, saved up front and written back at the end, whatever happens.
const touched = ['site.config.json', 'src/content/en.json', 'src/content/he.json'];
const originals = new Map(touched.map((path) => [path, read(path)]));
const picture = 'public/images/check-example.png';

function restore() {
  for (const [path, text] of originals) writeFileSync(at(path), text);
  rmSync(at(picture), { force: true });
}
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    restore();
    process.exit(130);
  });
}

function run(script) {
  const result = spawnSync('npm', ['run', '--silent', script], { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' });
  return { ok: result.status === 0, output: `${result.stdout ?? ''}${result.stderr ?? ''}`.trim() };
}

/** A tiny one-colour PNG, written by hand so the template needs no image library. */
function png(width, height, [r, g, b]) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8 bits, RGB
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(width * 3).fill(Buffer.from([r, g, b]))]);
  const pixels = Buffer.concat(Array.from({ length: height }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const results = [];
const record = (name, ok, detail) => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `\n      ${detail.split('\n').join('\n      ')}` : ''}`);
};

function buildAndCheck(name) {
  const build = run('build');
  if (!build.ok) {
    record(name, false, `the build failed:\n${build.output.split('\n').slice(-25).join('\n')}`);
    return false;
  }
  const check = run('check:site');
  record(name, check.ok, check.output);
  return check.ok;
}

try {
  // 1. The example configs, with the sample content as it is.
  const examples = readdirSync(at('examples')).filter((file) => file.endsWith('.site.config.json')).sort();
  for (const file of examples) {
    writeFileSync(at('site.config.json'), read(join('examples', file)));
    buildAndCheck(`examples/${file}`);
  }

  // 2. Pictures under a base path: a full site at "/maya-yoga" with a logo, a share
  //    image, a hero picture, an offer picture, a team picture and a gallery.
  const config = JSON.parse(read('examples/full-site.github-pages.site.config.json'));
  const src = '/' + picture.replace(/^public\//, '');
  config.logo = src;
  config.share_image = src;
  writeFileSync(at('site.config.json'), JSON.stringify(config, null, 2));
  for (const lang of config.languages) {
    const content = JSON.parse(originals.get(`src/content/${lang}.json`));
    const image = { src, alt: 'A plain test picture' };
    content.hero.image = image;
    content.offers.items[0].image = image;
    content.about.images = [image];
    content.gallery = [image, image];
    writeFileSync(at(`src/content/${lang}.json`), JSON.stringify(content, null, 2));
  }
  mkdirSync(at('public/images'), { recursive: true });
  writeFileSync(at(picture), png(40, 30, [47, 93, 80]));

  const name = `pictures under the base path "${config.base}"`;
  if (buildAndCheck(name)) {
    const based = config.base + src;
    const home = read('dist/index.html');
    const about = read('dist/he/about/index.html');
    const expectations = [
      [existsSync(at('dist', src)), `dist${src} exists`],
      [home.includes(`src="${based}"`), `the home page uses src="${based}"`],
      [/<img[^>]*width="40"[^>]*height="30"/.test(home), 'images carry width="40" height="30", read from the file'],
      [home.includes(`property="og:image" content="${config.site}${based}"`), `og:image is ${config.site}${based}`],
      [/<img[^>]*loading="eager"/.test(home) && /<img[^>]*loading="lazy"/.test(home), 'the hero picture is eager, the others are lazy'],
      [about.includes(`src="${based}"`), `the Hebrew About page uses src="${based}"`],
    ];
    for (const [ok, what] of expectations) record(`  ${what}`, Boolean(ok));

    // 3. The checker itself: take the picture out of dist/ and it must complain.
    rmSync(at('dist', src));
    const broken = run('check:site');
    record('  check:site fails when the picture is missing from dist/', !broken.ok && broken.output.includes(based));
  }

  // 4. A second button, the site's own favicon, footer links and a campaign landing page, under the base path.
  const more = JSON.parse(read('examples/full-site.github-pages.site.config.json'));
  more.second_action = { kind: 'contact', url: null };
  more.favicon = src;
  more.landings = [{ slug: 'spring-retreat', campaign: 'spring' }];
  writeFileSync(at('site.config.json'), JSON.stringify(more, null, 2));
  for (const lang of more.languages) {
    const content = JSON.parse(originals.get(`src/content/${lang}.json`));
    content.hero.second_button = lang === 'he' ? 'דברו איתנו' : 'Talk to us';
    content.footer = { ...content.footer, links: [{ label: 'Terms', url: 'https://example.com/terms' }] };
    content.landings = {
      'spring-retreat': {
        meta: { title: 'Spring retreat', description: 'Three days of yoga in the hills.' },
        hero: { promise: 'Three quiet days in spring.', button: 'Book a place', second_button: lang === 'he' ? 'שאלות' : 'Ask a question' },
        reasons: { title: 'Why come', items: [{ title: 'Small group', body: 'Twelve people at most.' }] },
      },
    };
    writeFileSync(at(`src/content/${lang}.json`), JSON.stringify(content, null, 2));
  }
  writeFileSync(at(picture), png(40, 30, [47, 93, 80]));
  if (buildAndCheck('a second button, a favicon, footer links and a campaign landing page')) {
    const home = read('dist/index.html');
    const landing = read('dist/spring-retreat/index.html');
    const expectations = [
      [home.includes('button--secondary') && home.includes('Talk to us'), 'the home page has the second button'],
      [home.includes(`rel="icon" href="${more.base}${src}"`), `the favicon is ${more.base}${src}`],
      [home.includes('href="https://example.com/terms"'), 'the footer links to the terms'],
      [!home.includes('spring-retreat'), 'the landing page is not in the menu'],
      [landing.includes('Three quiet days in spring.') && !landing.includes('<nav'), 'the landing page has its promise and no menu'],
      [landing.includes('href="#contact"') && landing.includes('id="contact"'), 'its contact button stays on the page'],
      [existsSync(at('dist/he/spring-retreat/index.html')), 'the Hebrew landing page is built'],
      [read('dist/sitemap-0.xml').includes('/spring-retreat/'), 'the sitemap lists it'],
    ];
    for (const [ok, what] of expectations) record(`  ${what}`, Boolean(ok));
  }
} finally {
  restore();
}

const failed = results.filter((result) => !result.ok);
console.log(
  failed.length === 0
    ? `\ncheck:examples passed: ${results.length} checks. site.config.json and src/content were put back; run \`npm run build\` to rebuild dist/ from them.`
    : `\ncheck:examples failed: ${failed.length} of ${results.length} checks.`,
);
process.exit(failed.length === 0 ? 0 : 1);
