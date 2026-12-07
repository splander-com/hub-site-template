// The one place that knows about the base path. Every internal link and every
// asset URL goes through here, so the site works at "/" and at "/<repo>".
import { mainLanguage, site } from './site';
import type { Lang, PageId } from './types';

const isExternal = (value: string) => /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(value);

/** A root-relative path ("/images/a.jpg", "/he/about/") with the base in front. Other links pass through. */
export function url(path: string): string {
  if (isExternal(path)) return path;
  return site.base + (path.startsWith('/') ? path : '/' + path);
}

/** The same, as a full address: for canonical links, hreflang, Open Graph and JSON-LD. */
export function absolute(path: string): string {
  return /^https?:\/\//i.test(path) ? path : site.site + url(path);
}

/** Where a page lives before the base is added: main language at "/", the second at "/<lang>/". */
export function pagePath(lang: Lang, page: PageId): string {
  const prefix = lang === mainLanguage ? '' : '/' + lang;
  return page === 'home' ? prefix + '/' : `${prefix}/${page}/`;
}

/** A link to a page, with an optional section id. */
export function pageUrl(lang: Lang, page: PageId, section?: string): string {
  return url(pagePath(lang, page)) + (section ? '#' + section : '');
}
