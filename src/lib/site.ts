// Reads and checks site.config.json once. Every other file takes the config from here.
import raw from '../../site.config.json';
import fonts from './fonts.json';
import type { ActionKind, FormField, Kind, Lang, MenuPage, SiteConfig } from './types';

const KINDS: Kind[] = ['one_pager', 'landing_page', 'full_site'];
const LANGS: Lang[] = ['en', 'he'];
const ACTIONS: ActionKind[] = ['contact', 'waitlist', 'book', 'open_app'];
/** The pages a full site can have, in menu order. */
export const FULL_SITE_PAGES: MenuPage[] = ['home', 'products', 'services', 'pricing', 'compare', 'about', 'contact'];
/** Addresses a landing page can't take: the fixed pages, the languages and the build's own folders. */
const RESERVED_SLUGS = ['home', 'products', 'services', 'pricing', 'compare', 'about', 'contact', 'privacy', 'en', 'he', 'images', 'fonts', '_astro'];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const MAX_LANDINGS = 10;
/** The fields a form can ask for, in the order the form shows them. */
export const FORM_FIELDS: FormField[] = ['name', 'email', 'phone', 'company', 'message'];

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const isHttp = (value: unknown): value is string => typeof value === 'string' && /^https?:\/\/[^\s]+$/i.test(value);
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const isImagePath = (value: unknown): value is string => isText(value) && (value.startsWith('/') || isHttp(value));

function load(input: any): SiteConfig {
  const errors: string[] = [];
  const fail = (message: string) => void errors.push(message);

  if (!isText(input.name)) fail('"name" must be the business name.');
  if (!KINDS.includes(input.kind)) fail(`"kind" must be one of: ${KINDS.join(', ')}.`);

  const languages: Lang[] = Array.isArray(input.languages) ? input.languages : [];
  if (
    languages.length < 1 ||
    languages.length > 2 ||
    languages.some((l) => !LANGS.includes(l)) ||
    new Set(languages).size !== languages.length
  ) {
    fail('"languages" must list one or two of "en", "he", the main language first.');
  }

  if (!isHttp(input.site)) fail('"site" must be the origin, such as "https://example.vercel.app".');
  if (typeof input.base !== 'string' || !input.base.startsWith('/')) fail('"base" must be "/" or "/<repo>".');
  if (typeof input.noindex !== 'boolean') fail('"noindex" must be true or false.');

  const listed: unknown[] = Array.isArray(input.pages) ? input.pages : [];
  for (const page of listed) {
    if (!FULL_SITE_PAGES.includes(page as MenuPage)) fail(`"pages" has an unknown page: ${JSON.stringify(page)}.`);
  }
  // Home always exists; the rest keep the fixed menu order.
  const pages = FULL_SITE_PAGES.filter((page) => page === 'home' || listed.includes(page));

  const palette = input.palette ?? {};
  for (const key of ['primary', 'accent', 'background', 'text']) {
    if (!HEX.test(palette[key] ?? '')) fail(`"palette.${key}" must be a hex colour such as "#1d4ed8".`);
  }
  if (palette.secondary != null && !HEX.test(palette.secondary)) fail('"palette.secondary" must be a hex colour or left out.');

  const families = Object.keys(fonts);
  for (const key of ['heading', 'body']) {
    if (!families.includes(input.fonts?.[key])) fail(`"fonts.${key}" must be one of: ${families.join(', ')}.`);
  }

  for (const key of ['logo', 'share_image', 'favicon']) {
    if (input[key] != null && !isImagePath(input[key])) fail(`"${key}" must be null or a path such as "/images/${key}.png".`);
  }

  const action = input.action ?? {};
  if (!ACTIONS.includes(action.kind)) fail(`"action.kind" must be one of: ${ACTIONS.join(', ')}.`);
  if ((action.kind === 'book' || action.kind === 'open_app') && !isHttp(action.url)) {
    fail(`"action.url" must be a full link when "action.kind" is "${action.kind}".`);
  }

  // A second button, quieter than the first. It must lead somewhere else: at most one of the two is the site's own
  // contact section (contact or waitlist).
  const second = input.second_action ?? null;
  if (second !== null) {
    const internal = (kind: unknown) => kind === 'contact' || kind === 'waitlist';
    if (!ACTIONS.includes(second.kind)) fail(`"second_action.kind" must be one of: ${ACTIONS.join(', ')}.`);
    else if (internal(second.kind) && internal(action.kind)) fail('"second_action" must lead somewhere other than "action": only one of them can be contact or waitlist.');
    else if (!internal(second.kind) && !isHttp(second.url)) fail(`"second_action.url" must be a full link when "second_action.kind" is "${second.kind}".`);
    else if (!internal(second.kind) && second.url === action.url) fail('"second_action.url" must differ from "action.url".');
  }

  const landingsIn: any[] = input.landings == null ? [] : Array.isArray(input.landings) ? input.landings : [null];
  if (landingsIn.length > MAX_LANDINGS) fail(`"landings" can list at most ${MAX_LANDINGS} pages.`);
  const slugs = new Set<string>();
  for (const entry of landingsIn) {
    const slug = entry?.slug;
    if (typeof slug !== 'string' || !SLUG.test(slug) || slug.length > 60) {
      fail(`Each "landings" entry needs a "slug" of lowercase letters, digits and hyphens: ${JSON.stringify(slug)}.`);
    } else if (RESERVED_SLUGS.includes(slug)) {
      fail(`"landings" slug "${slug}" is taken by a page or folder of the site.`);
    } else if (slugs.has(slug)) {
      fail(`"landings" lists "${slug}" twice.`);
    } else slugs.add(slug);
    if (entry?.campaign != null && !isText(entry.campaign)) fail(`"landings" "${slug}": "campaign" must be text or null.`);
  }

  if (input.form != null && !isHttp(input.form.endpoint)) fail('"form" must be null or { "endpoint": "https://…" }.');
  // The fields the form shows. The endpoint refuses a field it doesn't know, so they are exactly the lead form's.
  // Left out: name and email for a waitlist, name, email and message otherwise.
  const askedFields: unknown = input.form?.fields;
  if (askedFields != null) {
    if (!Array.isArray(askedFields) || askedFields.some((f) => !FORM_FIELDS.includes(f as FormField)) || new Set(askedFields).size !== askedFields.length) {
      fail(`"form.fields" must list fields from: ${FORM_FIELDS.join(', ')}, each once.`);
    } else if (!askedFields.includes('email')) {
      fail('"form.fields" must include "email".');
    }
  }
  const formFields: FormField[] = Array.isArray(askedFields)
    ? FORM_FIELDS.filter((f) => askedFields.includes(f))
    : action.kind === 'waitlist' ? ['name', 'email'] : ['name', 'email', 'message'];

  const contact = input.contact ?? {};
  const social = Array.isArray(contact.social) ? contact.social : [];
  for (const entry of social) {
    if (!isText(entry?.platform) || !isHttp(entry?.url)) fail('Each "contact.social" entry needs a "platform" and a full "url".');
  }

  if (typeof input.privacy !== 'boolean') fail('"privacy" must be true or false.');
  if (input.form != null && input.privacy !== true) fail('"privacy" must be true when "form" is set.');
  if (input.privacy === true && !isText(contact.email)) fail('"contact.email" is needed when "privacy" is true: the privacy page names it.');

  if (errors.length > 0) {
    throw new Error(`site.config.json is not valid:\n  - ${errors.join('\n  - ')}`);
  }

  return {
    name: input.name.trim(),
    kind: input.kind,
    languages,
    site: input.site.replace(/\/+$/, ''),
    base: input.base.replace(/^\/+|\/+$/g, '') ? '/' + input.base.replace(/^\/+|\/+$/g, '') : '',
    noindex: input.noindex,
    pages,
    palette: {
      primary: palette.primary,
      accent: palette.accent,
      secondary: palette.secondary ?? null,
      background: palette.background,
      text: palette.text,
    },
    fonts: { heading: input.fonts.heading, body: input.fonts.body },
    logo: input.logo ?? null,
    share_image: input.share_image ?? null,
    action: { kind: action.kind, url: action.url ?? null },
    second_action: second ? { kind: second.kind, url: second.url ?? null } : null,
    favicon: input.favicon ?? null,
    landings: landingsIn.map((entry) => ({ slug: entry.slug, campaign: isText(entry.campaign) ? entry.campaign.trim() : null })),
    form: input.form ? { endpoint: input.form.endpoint, fields: formFields } : null,
    contact: {
      email: isText(contact.email) ? contact.email.trim() : undefined,
      phone: isText(contact.phone) ? contact.phone.trim() : undefined,
      address: isText(contact.address) ? contact.address.trim() : undefined,
      social,
    },
    privacy: input.privacy,
  };
}

export const site = load(raw);
export const mainLanguage = site.languages[0];
export const otherLanguage = (lang: Lang): Lang | undefined => site.languages.find((l) => l !== lang);
export const direction = (lang: Lang): 'rtl' | 'ltr' => (lang === 'he' ? 'rtl' : 'ltr');
