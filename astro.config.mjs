// Everything here is read from site.config.json. Do not hard-code a customer's values.
import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const config = read('./site.config.json');
const fonts = read('./src/lib/fonts.json');

const site = String(config.site ?? '').replace(/\/+$/, '');
const base = '/' + String(config.base ?? '/').replace(/^\/+|\/+$/g, '');
const languages = Array.isArray(config.languages) ? config.languages : ['en'];

/**
 * `virtual:site-fonts` imports the @fontsource CSS of the two families named in
 * site.config.json, and nothing else, so only those font files reach dist/.
 */
function siteFonts() {
  const id = 'virtual:site-fonts';
  const resolved = '\0' + id;
  const wanted = new Map();
  const add = (family, weights) => {
    const font = fonts[family];
    if (!font) return; // src/lib/site.ts reports the unknown family with a clear message
    const set = wanted.get(font.package) ?? new Set();
    for (const weight of weights(font)) set.add(weight);
    wanted.set(font.package, set);
  };
  add(config.fonts?.heading, (font) => [font.heading]);
  add(config.fonts?.body, (font) => [font.regular, font.bold]);
  const code = [...wanted]
    .flatMap(([pkg, weights]) => [...weights].sort().map((weight) => `import '${pkg}/${weight}.css';`))
    .join('\n');
  return {
    name: 'site-fonts',
    resolveId: (source) => (source === id ? resolved : undefined),
    load: (loaded) => (loaded === resolved ? code : undefined),
  };
}

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [
    sitemap(
      languages.length > 1
        ? { i18n: { defaultLocale: languages[0], locales: Object.fromEntries(languages.map((l) => [l, l])) } }
        : {},
    ),
  ],
  vite: { plugins: [siteFonts()] },
});
