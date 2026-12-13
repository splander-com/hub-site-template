/** The fields a form can ask for: the ones Splander Hub's lead forms know. */
export type FormField = 'name' | 'email' | 'phone' | 'company' | 'message';

export type Lang = 'en' | 'he';
export type Kind = 'one_pager' | 'landing_page' | 'full_site';
export type FixedPage = 'home' | 'products' | 'services' | 'pricing' | 'compare' | 'about' | 'contact' | 'privacy';
/** A page of the site: a fixed one, or a campaign landing page by its slug ("landings" in site.config.json). */
export type PageId = FixedPage | (string & {});
/** The pages a full site can list in "pages". Privacy is added on its own. */
export type MenuPage = Exclude<FixedPage, 'privacy'>;
export type ActionKind = 'contact' | 'waitlist' | 'book' | 'open_app';

export interface SiteConfig {
  name: string;
  kind: Kind;
  languages: Lang[];
  /** Origin without a trailing slash. */
  site: string;
  /** '' at the root, '/repo' under a sub-path. Never ends with a slash. */
  base: string;
  noindex: boolean;
  pages: MenuPage[];
  palette: { primary: string; accent: string; secondary: string | null; background: string; text: string };
  fonts: { heading: string; body: string };
  logo: string | null;
  share_image: string | null;
  action: { kind: ActionKind; url: string | null };
  /** A second, quieter button next to the first, such as "Talk to sales" beside "Start free". */
  second_action: { kind: ActionKind; url: string | null } | null;
  /** The browser-tab icon: a picture under public/, or null for the first letter of the name. */
  favicon: string | null;
  /** Campaign landing pages: one page each at "/<slug>/", outside the menu, its text in "landings.<slug>". */
  landings: { slug: string; campaign: string | null }[];
  form: { endpoint: string; fields: FormField[] } | null;
  contact: {
    email?: string;
    phone?: string;
    address?: string;
    social: { platform: string; url: string }[];
  };
  privacy: boolean;
}

/** A campaign landing page's own text. What it leaves out comes from nowhere: the page shows only these sections. */
export interface Landing {
  meta: { title: string; description: string };
  hero: { promise: string; sub?: string; button: string; second_button?: string; image?: Image };
  what?: Content['what'];
  reasons?: Content['reasons'];
  proof?: Content['proof'];
  questions?: Content['questions'];
}

export interface Image {
  src: string;
  alt: string;
}

export interface Offer {
  id: string;
  kind: 'product' | 'service';
  name: string;
  description: string;
  price?: string;
  image?: Image;
}

export interface Content {
  /** The business name in this language. Left out: "name" from site.config.json. */
  name?: string;
  meta: {
    title: string;
    description: string;
    pages?: Partial<Record<PageId, { title?: string; description?: string }>>;
  };
  nav: Partial<
    Record<
      | 'home' | 'products' | 'services' | 'pricing' | 'compare' | 'about' | 'contact' | 'menu' | 'skip' | 'language'
      | 'what' | 'who' | 'offer' | 'proof' | 'questions',
      string
    >
  >;
  hero: { promise: string; sub?: string; button: string; second_button?: string; image?: Image };
  what?: { title: string; body: string[] };
  who?: { title: string; body?: string; needs?: string[] };
  reasons?: { title: string; items: { title: string; body: string }[] };
  offers?: { title: string; products_title?: string; services_title?: string; items: Offer[] };
  proof?: { title: string; items: { quote: string; by: string }[] };
  /** The pricing page: each plan as the owner priced it, and when the prices were last checked. */
  pricing?: {
    title: string;
    body?: string;
    plans: { name: string; price: string; description?: string; features?: string[]; highlight?: boolean }[];
    /** Such as "Prices checked on 12 December 2026", or what the prices include. */
    note?: string;
  };
  /** The comparison page: this product against one other, row by row, with the date and the sources of the facts. */
  compare?: {
    title: string;
    body?: string;
    /** The column names: this product's, and the other one's. */
    ours: string;
    theirs: string;
    rows: { label: string; ours: string; theirs: string }[];
    checked?: string;
    sources?: { label: string; url: string }[];
  };
  questions?: { title: string; items: { q: string; a: string }[] };
  about?: { title: string; body: string[]; images?: Image[] };
  gallery?: Image[];
  contact?: {
    title: string;
    body?: string;
    /** The address in this language. Left out: "contact.address" from site.config.json. */
    address?: string;
    form?: Partial<
      Record<'name' | 'email' | 'phone' | 'company' | 'message' | 'send' | 'sending' | 'sent' | 'failed' | 'consent', string>
    >;
  };
  footer?: { rights?: string; privacy?: string; links?: { label: string; url: string }[] };
  /** The text of each campaign landing page, by its slug. */
  landings?: Record<string, Landing>;
  privacy?: { title: string };
}
