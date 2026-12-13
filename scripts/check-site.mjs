#!/usr/bin/env node
// Checks the built site in dist/ against site.config.json. Run it after `npm run build`.
// It prints every problem it finds and exits with 1 if there is at least one.
// No dependencies: a small tag scanner is enough for the HTML that Astro writes.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const MIN_CONTRAST = 4.5;

const problems = [];
const warnings = [];
const problem = (where, message) => problems.push(`${where}: ${message}`);

// ---------------------------------------------------------------- config

const config = JSON.parse(readFileSync(join(root, 'site.config.json'), 'utf8'));
const fonts = JSON.parse(readFileSync(join(root, 'src/lib/fonts.json'), 'utf8'));
const origin = String(config.site).replace(/\/+$/, '');
const baseSegment = String(config.base ?? '/').replace(/^\/+|\/+$/g, '');
const base = baseSegment ? '/' + baseSegment : ''; // '' or '/repo'
const languages = config.languages ?? [];
const [mainLanguage, secondLanguage] = languages;

if (!existsSync(dist)) {
  console.error('check:site: there is no dist/ folder. Run `npm run build` first.');
  process.exit(1);
}

// ---------------------------------------------------------------- reading HTML

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (text) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code) => {
    if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? whole;
    const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    return String.fromCodePoint(point);
  });

/** Every start tag of a document, with its attributes. `text` is filled for <title>. */
function readTags(html) {
  const tags = [];
  const lower = html.toLowerCase();
  let i = 0;
  while ((i = html.indexOf('<', i)) !== -1) {
    if (html.startsWith('<!--', i)) {
      const end = html.indexOf('-->', i);
      i = end === -1 ? html.length : end + 3;
      continue;
    }
    const start = /^<([a-zA-Z][a-zA-Z0-9-]*)/.exec(html.slice(i, i + 64));
    if (!start) {
      i += 1;
      continue;
    }
    const name = start[1].toLowerCase();
    const attrs = {};
    let j = i + start[0].length;
    while (j < html.length) {
      while (/\s|\//.test(html[j] ?? '')) j += 1;
      if (j >= html.length || html[j] === '>') break;
      let k = j;
      while (k < html.length && !/[\s=>/]/.test(html[k])) k += 1;
      const attr = html.slice(j, k).toLowerCase();
      j = k;
      while (/\s/.test(html[j] ?? '')) j += 1;
      let value = '';
      if (html[j] === '=') {
        j += 1;
        while (/\s/.test(html[j] ?? '')) j += 1;
        const quote = html[j];
        if (quote === '"' || quote === "'") {
          const end = html.indexOf(quote, j + 1);
          value = html.slice(j + 1, end === -1 ? html.length : end);
          j = end === -1 ? html.length : end + 1;
        } else {
          k = j;
          while (k < html.length && !/[\s>]/.test(html[k])) k += 1;
          value = html.slice(j, k);
          j = k;
        }
      }
      if (attr && !(attr in attrs)) attrs[attr] = decode(value);
    }
    j += 1; // past '>'
    const tag = { name, attrs };
    if (name === 'script' || name === 'style' || name === 'title') {
      // Raw text: nothing inside is a tag.
      const close = lower.indexOf(`</${name}`, j);
      const end = close === -1 ? html.length : close;
      tag.text = name === 'title' ? decode(html.slice(j, end)).trim() : html.slice(j, end);
      j = end;
    }
    tags.push(tag);
    i = j;
  }
  return tags;
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

const isFile = (path) => existsSync(path) && statSync(path).isFile();

/** "/about/" → dist/about/index.html, "/images/a.png" → dist/images/a.png. Undefined when nothing is there. */
function fileFor(sitePath) {
  let decoded;
  try {
    decoded = decodeURIComponent(sitePath);
  } catch {
    return undefined;
  }
  const target = join(dist, ...decoded.split('/'));
  if (!target.startsWith(dist)) return undefined;
  if (decoded.endsWith('/')) return isFile(join(target, 'index.html')) ? join(target, 'index.html') : undefined;
  if (isFile(target)) return target;
  if (isFile(join(target, 'index.html'))) return join(target, 'index.html');
  if (isFile(target + '.html')) return target + '.html';
  return undefined;
}

// ---------------------------------------------------------------- pages

const pages = new Map(); // file → page
for (const file of walk(dist).filter((f) => f.endsWith('.html'))) {
  const rel = relative(dist, file).split(sep).join('/');
  const path = '/' + rel.replace(/(^|\/)index\.html$/, '$1'); // path inside the site, before the base
  const tags = readTags(readFileSync(file, 'utf8'));
  const first = rel.split('/')[0];
  pages.set(file, {
    file,
    label: 'dist/' + rel,
    path,
    url: origin + base + path,
    tags,
    ids: new Set(tags.map((tag) => tag.attrs.id).filter(Boolean)),
    expectedLanguage: secondLanguage && first === secondLanguage ? secondLanguage : mainLanguage,
  });
}

if (pages.size === 0) problem('dist/', 'no HTML pages were built.');

// The campaign landing pages, in every language, and the links away a landing page may have.
const landingSlugs = (config.landings ?? []).map((l) => l.slug);
const landingPaths = new Set(
  languages.flatMap((lang) => landingSlugs.map((slug) => (lang === mainLanguage ? '' : '/' + lang) + `/${slug}/`)),
);
const allowedAway = new Set([config.action?.url, config.second_action?.url].filter(Boolean));
for (const lang of languages) {
  const file = join(root, 'src/content', `${lang}.json`);
  if (!existsSync(file)) continue;
  for (const link of JSON.parse(readFileSync(file, 'utf8')).footer?.links ?? []) allowedAway.add(link.url);
}
for (const path of landingPaths) {
  if (![...pages.values()].some((p) => p.path === path)) problem('dist/', `the landing page ${path} listed in "landings" was not built.`);
}

/**
 * Where a link points inside dist/, respecting the base path.
 * Returns { external: true } for other sites, or { file, hash, problem }.
 */
function resolveLink(href, page) {
  const value = href.trim();
  if (value === '' || /^(mailto:|tel:|sms:|data:|javascript:|blob:)/i.test(value)) return { external: true };

  let sitePath; // the path on this host, base included
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith('//')) {
    let parsed;
    try {
      parsed = new URL(value, origin);
    } catch {
      return { problem: 'is not a valid address' };
    }
    if (parsed.origin !== new URL(origin).origin) return { external: true };
    sitePath = parsed.pathname + parsed.hash;
  } else if (value.startsWith('#')) {
    return value.length > 1 && !page.ids.has(decodeURIComponent(value.slice(1)))
      ? { problem: 'points to a section id that is not on this page' }
      : { file: page.file };
  } else {
    const parsed = new URL(value, 'http://site.invalid' + base + page.path);
    sitePath = parsed.pathname + parsed.hash;
  }

  const [pathname, hash = ''] = sitePath.split('#');
  if (base && pathname !== base && !pathname.startsWith(base + '/')) {
    return { problem: `ignores the base path "${base}"` };
  }
  const file = fileFor(pathname.slice(base.length) || '/');
  if (!file) return { problem: 'does not lead to a file in dist/' };
  if (hash && file.endsWith('.html')) {
    const target = pages.get(file);
    if (target && !target.ids.has(decodeURIComponent(hash))) return { problem: `points to "#${hash}", which is not on that page` };
  }
  return { file };
}

const srcsetUrls = (srcset) =>
  srcset
    .split(',')
    .map((part) => part.trim().split(/\s+/)[0])
    .filter(Boolean);

for (const page of pages.values()) {
  const { tags, label } = page;
  const find = (name, test = () => true) => tags.filter((tag) => tag.name === name && test(tag.attrs));
  const meta = (key) => find('meta', (a) => a.name === key || a.property === key)[0]?.attrs.content;

  // 1. Links, images and other files resolve inside dist/, with the base path.
  const references = [];
  for (const tag of tags) {
    const a = tag.attrs;
    if (tag.name === 'a' || tag.name === 'link' || tag.name === 'area') if (a.href !== undefined) references.push([`<${tag.name} href="${a.href}">`, a.href]);
    if (['img', 'script', 'source', 'video', 'audio', 'iframe'].includes(tag.name) && a.src !== undefined) {
      references.push([`<${tag.name} src="${a.src}">`, a.src]);
    }
    if ((tag.name === 'img' || tag.name === 'source') && a.srcset) {
      for (const candidate of srcsetUrls(a.srcset)) references.push([`<${tag.name} srcset="${candidate}">`, candidate]);
    }
    if (tag.name === 'video' && a.poster) references.push([`<video poster="${a.poster}">`, a.poster]);
    if (tag.name === 'meta' && ['og:image', 'og:url', 'twitter:image'].includes(a.property ?? a.name) && a.content) {
      references.push([`<meta ${a.property ?? a.name}="${a.content}">`, a.content]);
    }
  }
  for (const [what, href] of references) {
    const result = resolveLink(href, page);
    if (result.problem) problem(label, `${what} ${result.problem}.`);
  }

  // 2. Images have alt text.
  for (const img of find('img')) {
    const a = img.attrs;
    if (a.alt === undefined) problem(label, `<img src="${a.src}"> has no alt attribute.`);
    // Only a decorative graphic of the template itself may have alt="", and it says so.
    else if (a.alt.trim() === '' && !('data-decorative' in a)) problem(label, `<img src="${a.src}"> has empty alt text.`);
  }

  // 3. Language and direction.
  const html = find('html')[0]?.attrs ?? {};
  if (!html.lang) problem(label, '<html> has no lang attribute.');
  else if (html.lang !== page.expectedLanguage) problem(label, `<html lang="${html.lang}"> should be "${page.expectedLanguage}".`);
  if (html.lang === 'he' && html.dir !== 'rtl') problem(label, 'a Hebrew page must have <html dir="rtl">.');
  if (html.lang && html.lang !== 'he' && html.dir === 'rtl') problem(label, `<html lang="${html.lang}"> must not be dir="rtl".`);

  // 5. Title and description.
  if (!find('title')[0]?.text) problem(label, 'the page has no <title>.');
  if (!meta('description')?.trim()) problem(label, 'the page has no meta description.');

  // Canonical: every page names its own address.
  const canonical = find('link', (a) => a.rel === 'canonical')[0]?.attrs.href;
  if (!canonical) problem(label, 'the page has no canonical link.');
  else if (canonical !== page.url) problem(label, `the canonical link is "${canonical}" but the page lives at "${page.url}".`);

  // 6. Two languages: hreflang both ways, and x-default on the main language.
  if (languages.length > 1) {
    const alternates = Object.fromEntries(find('link', (a) => a.rel === 'alternate' && a.hreflang).map((tag) => [tag.attrs.hreflang, tag.attrs.href]));
    for (const lang of languages) {
      if (!alternates[lang]) {
        problem(label, `there is no hreflang="${lang}" link.`);
        continue;
      }
      const target = pages.get(resolveLink(alternates[lang], page).file);
      if (!target) continue; // already reported as a broken link
      const targetLang = target.tags.find((tag) => tag.name === 'html')?.attrs.lang;
      if (targetLang !== lang) problem(label, `hreflang="${lang}" leads to a page whose language is "${targetLang}".`);
      const back = target.tags.find((tag) => tag.name === 'link' && tag.attrs.rel === 'alternate' && tag.attrs.hreflang === html.lang);
      if (back?.attrs.href !== page.url) problem(label, `the "${lang}" version (${target.label}) does not link back with hreflang="${html.lang}".`);
    }
    if (alternates[html.lang] && alternates[html.lang] !== page.url) problem(label, `hreflang="${html.lang}" should be the page itself.`);
    if (!alternates['x-default']) problem(label, 'there is no hreflang="x-default" link.');
    else if (alternates['x-default'] !== alternates[mainLanguage]) problem(label, 'hreflang="x-default" should be the main-language page.');
  }

  // 7. noindex in the config and on the page agree.
  const robots = (meta('robots') ?? '').toLowerCase();
  if (config.noindex && !robots.includes('noindex')) problem(label, '"noindex" is true in site.config.json but the page has no <meta name="robots" content="noindex">.');
  if (!config.noindex && robots.includes('noindex')) problem(label, '"noindex" is false in site.config.json but the page says noindex.');

  // A landing page (the kind, or a campaign's) has no menu and no links to other sites, except its buttons and the
  // footer links the owner added.
  if (config.kind === 'landing_page' || landingPaths.has(page.path)) {
    if (find('nav').length > 0) problem(label, 'a landing page must not have a menu (<nav>).');
    for (const link of find('a')) {
      const href = link.attrs.href ?? '';
      if (resolveLink(href, page).external && /^https?:|^\/\//i.test(href) && !allowedAway.has(href)) {
        problem(label, `a landing page must not link away: <a href="${href}">.`);
      }
    }
  }
}

// ---------------------------------------------------------------- robots.txt and sitemap

const robotsFile = join(dist, 'robots.txt');
if (!existsSync(robotsFile)) {
  problem('dist/robots.txt', 'is missing.');
} else {
  const robots = readFileSync(robotsFile, 'utf8');
  const shut = /^Disallow:\s*\/\s*$/im.test(robots);
  if (config.noindex && !shut) problem('dist/robots.txt', '"noindex" is true in site.config.json but robots.txt has no "Disallow: /".');
  if (!config.noindex && shut) problem('dist/robots.txt', '"noindex" is false in site.config.json but robots.txt says "Disallow: /".');
  const sitemap = /^Sitemap:\s*(\S+)/im.exec(robots)?.[1];
  if (!sitemap) problem('dist/robots.txt', 'does not name the sitemap.');
  else if (resolveLink(sitemap, { ids: new Set(), path: '/' }).file === undefined) problem('dist/robots.txt', `names a sitemap that is not in dist/: ${sitemap}.`);
}

// ---------------------------------------------------------------- 4. colour contrast

function luminance(hex) {
  let h = String(hex).trim().replace(/^#/, '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const palette = config.palette ?? {};
const pairs = [['text', 'background']];
if (palette.secondary) pairs.push(['text', 'secondary']); // tinted sections put the text on the secondary colour
for (const [front, back] of pairs) {
  const ratio = contrast(palette[front], palette[back]);
  if (!(ratio >= MIN_CONTRAST)) {
    problem('site.config.json', `palette.${front} (${palette[front]}) on palette.${back} (${palette[back]}) has a contrast of ${ratio.toFixed(2)}; it needs at least ${MIN_CONTRAST}.`);
  }
}

// ---------------------------------------------------------------- warnings (do not fail the check)

if (languages.includes('he')) {
  for (const role of ['heading', 'body']) {
    const family = config.fonts?.[role];
    if (fonts[family] && !fonts[family].hebrew) warnings.push(`site.config.json: fonts.${role} "${family}" has no Hebrew letters; Hebrew text falls back to a system font.`);
  }
}
if (base && config.noindex === false) {
  warnings.push(`robots.txt is served at ${base}/robots.txt. Search engines read it only at the root of a host, so under a base path it has no effect.`);
}

// ---------------------------------------------------------------- report

for (const warning of warnings) console.warn(`warning: ${warning}`);
if (problems.length > 0) {
  console.error(`check:site found ${problems.length} problem${problems.length === 1 ? '' : 's'}:`);
  for (const line of problems) console.error(`  - ${line}`);
  process.exit(1);
}
console.log(`check:site passed: ${pages.size} pages, kind "${config.kind}", languages ${languages.join(' + ')}, base "${base || '/'}", noindex ${config.noindex}.`);
