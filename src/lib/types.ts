/** The fields a form can ask for: the ones Splander Hub's lead forms know. */
export type FormField = 'name' | 'email' | 'phone' | 'company' | 'message';

export type Lang = 'en' | 'he';
export type Kind = 'one_pager' | 'landing_page' | 'full_site';
export type PageId = 'home' | 'products' | 'services' | 'about' | 'contact' | 'privacy';
/** The pages a full site can list in "pages". Privacy is added on its own. */
export type MenuPage = Exclude<PageId, 'privacy'>;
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
  form: { endpoint: string; fields: FormField[] } | null;
  contact: {
    email?: string;
    phone?: string;
    address?: string;
    social: { platform: string; url: string }[];
  };
  privacy: boolean;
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
      | 'home' | 'products' | 'services' | 'about' | 'contact' | 'menu' | 'skip' | 'language'
      | 'what' | 'who' | 'offer' | 'proof' | 'questions',
      string
    >
  >;
  hero: { promise: string; sub?: string; button: string; image?: Image };
  what?: { title: string; body: string[] };
  who?: { title: string; body?: string; needs?: string[] };
  reasons?: { title: string; items: { title: string; body: string }[] };
  offers?: { title: string; products_title?: string; services_title?: string; items: Offer[] };
  proof?: { title: string; items: { quote: string; by: string }[] };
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
  footer?: { rights?: string; privacy?: string };
  privacy?: { title: string };
}
