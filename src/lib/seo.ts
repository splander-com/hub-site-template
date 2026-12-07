// Structured data (JSON-LD). Only facts a visitor can see on the page go in.
import { displayAddress, displayName, visibleOffers } from './content';
import { site } from './site';
import { absolute, pagePath } from './url';
import type { Content, Lang, PageId } from './types';

export function jsonLd(lang: Lang, page: PageId, t: Content): string {
  const home = absolute(pagePath(lang, 'home'));
  const orgId = `${home}#organization`;
  const { email, phone, social } = site.contact;
  const address = displayAddress(t);
  const name = displayName(t);

  const organization = {
    '@type': 'Organization',
    '@id': orgId,
    name,
    url: home,
    ...(site.logo ? { logo: absolute(site.logo) } : {}),
    ...(email ? { email } : {}),
    ...(phone ? { telephone: phone } : {}),
    ...(address ? { address } : {}),
    ...(social.length > 0 ? { sameAs: social.map((entry) => entry.url) } : {}),
  };

  const website = {
    '@type': 'WebSite',
    '@id': `${home}#website`,
    name,
    url: home,
    inLanguage: lang,
    publisher: { '@id': orgId },
  };

  // Name and description only. A price is free text ("from ₪180"), so it stays out.
  const offers = visibleOffers(t, page).map((offer) => ({
    '@type': offer.kind === 'product' ? 'Product' : 'Service',
    name: offer.name,
    description: offer.description,
    ...(offer.image ? { image: absolute(offer.image.src) } : {}),
    ...(offer.kind === 'service' ? { provider: { '@id': orgId } } : {}),
  }));

  const graph = { '@context': 'https://schema.org', '@graph': [organization, website, ...offers] };
  // "<" is escaped so no text can close the <script> element early.
  return JSON.stringify(graph).replace(/</g, '\\u003c');
}
