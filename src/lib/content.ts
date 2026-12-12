// Loads src/content/<lang>.json and answers "what is shown where".
import { site } from './site';
import { pageUrl } from './url';
import type { Content, Lang, Offer, PageId } from './types';

const files = import.meta.glob<Content>('../content/*.json', { eager: true, import: 'default' });

export function content(lang: Lang): Content {
  const found = files[`../content/${lang}.json`];
  if (!found) throw new Error(`src/content/${lang}.json is missing, but site.config.json lists "${lang}" in "languages".`);
  const missing = [
    !found.meta?.title && 'meta.title',
    !found.meta?.description && 'meta.description',
    !found.hero?.promise && 'hero.promise',
    !found.hero?.button && 'hero.button',
    // A listed pricing or comparison page needs what it shows.
    site.kind === 'full_site' && site.pages.includes('pricing') && !found.pricing?.plans?.length && 'pricing.plans',
    site.kind === 'full_site' && site.pages.includes('compare') && !found.compare?.rows?.length && 'compare.rows',
  ].filter(Boolean);
  if (missing.length > 0) throw new Error(`src/content/${lang}.json needs: ${missing.join(', ')}.`);
  return found;
}

/** The business name and address as this language writes them. */
export const displayName = (t: Content): string => t.name?.trim() || site.name;
/** site.config.json decides whether an address is shown; the content file may say how it reads in this language. */
export const displayAddress = (t: Content): string | undefined =>
  site.contact.address ? t.contact?.address?.trim() || site.contact.address : undefined;

/** Every page this site has, privacy included. */
export function sitePages(): PageId[] {
  const pages: PageId[] = site.kind === 'full_site' ? [...site.pages] : ['home'];
  if (site.privacy) pages.push('privacy');
  return pages;
}

export const hasItems = <T>(section?: { items?: T[] } | null): section is { items: T[] } & object =>
  Array.isArray(section?.items) && section.items.length > 0;

export function offersOfKind(t: Content, kind: Offer['kind']): Offer[] {
  return (t.offers?.items ?? []).filter((offer) => offer.kind === kind);
}

/** How many offers the full-site home page shows before "see all". */
export const TEASER_SIZE = 3;

/** The offers a visitor sees on a page. JSON-LD describes exactly these. */
export function visibleOffers(t: Content, page: PageId): Offer[] {
  const all = t.offers?.items ?? [];
  if (page === 'privacy') return [];
  if (site.kind !== 'full_site') return all;
  if (page === 'home') return all.slice(0, TEASER_SIZE);
  if (page === 'products') return offersOfKind(t, 'product');
  if (page === 'services') return offersOfKind(t, 'service');
  return [];
}

/** Where the site's own contact form or details sit. */
export function contactUrl(lang: Lang): string {
  return site.kind === 'full_site' && site.pages.includes('contact')
    ? pageUrl(lang, 'contact')
    : pageUrl(lang, 'home', 'contact');
}

/** The single action of the site: its own contact section, or a link out to book / open the app. */
export function action(lang: Lang): { href: string; external: boolean } {
  if ((site.action.kind === 'book' || site.action.kind === 'open_app') && site.action.url) {
    return { href: site.action.url, external: true };
  }
  return { href: contactUrl(lang), external: false };
}

/** The form is shown only when there is somewhere to send it. */
export const hasForm = () => site.form !== null;

export function pageTitle(t: Content, page: PageId): string {
  const custom = t.meta.pages?.[page]?.title;
  if (custom) return custom;
  if (page === 'home') return t.meta.title;
  const label = page === 'privacy' ? t.privacy?.title ?? t.footer?.privacy : t.nav[page];
  return label ? `${label} | ${displayName(t)}` : t.meta.title;
}

export function pageDescription(t: Content, page: PageId): string {
  const custom = t.meta.pages?.[page]?.description;
  if (custom) return custom;
  const names = (kind: Offer['kind']) => offersOfKind(t, kind).map((offer) => offer.name).join(', ');
  const derived: Partial<Record<PageId, string | undefined>> = {
    products: names('product') && `${t.offers?.products_title ?? t.nav.products ?? ''}: ${names('product')}`,
    services: names('service') && `${t.offers?.services_title ?? t.nav.services ?? ''}: ${names('service')}`,
    pricing: t.pricing?.body,
    compare: t.compare?.body,
    about: t.about?.body?.[0],
    contact: t.contact?.body,
  };
  return clip(derived[page] || t.meta.description);
}

function clip(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, clean.lastIndexOf(' ', max - 1)).replace(/[\s,.;:–-]+$/, '') + '…';
}
