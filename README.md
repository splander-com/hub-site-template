# hub-site-template

A static site template built with [Astro](https://astro.build). One business, one site, made from two kinds of
files:

- `site.config.json`: what the site is (kind, languages, colours, fonts, contact details, where the form goes).
- `src/content/<lang>.json`: every word a visitor reads, one file per language.

There is no customer-specific code. Change those files, put pictures in `public/images/`, build, publish.

- Astro 7, static output, TypeScript, plain CSS. No UI framework, no Tailwind.
- English and Hebrew, with right-to-left layout for Hebrew.
- No third-party scripts, no analytics, no cookies.
- Node 22 or newer.

## Commands

| Command | What it does |
| --- | --- |
| `npm ci` | Installs the exact dependencies from `package-lock.json`. |
| `npm run dev` | Local preview with live reload. |
| `npm run build` | Builds the site into `dist/`. Fails with a clear message when the config or content is wrong. |
| `npm run check:site` | Checks the built `dist/` (links, images, alt text, language, contrast, SEO tags). Run it after every build. |
| `npm run check:examples` | Builds and checks the template with each config in `examples/`, then puts your config back. For work on the template itself. |
| `npm run preview` | Serves the built `dist/`. |

## For the Website agent

Do these steps in order. Only touch `site.config.json`, `src/**`, `public/**` and `astro.config.*`; a site
needs nothing else, and normally only the first three lines below.

1. Write `site.config.json` (the shape is under [site.config.json](#siteconfigjson)).
2. Write `src/content/<lang>.json` for every language in `languages` (the shape is under
   [Content files](#content-files)). Delete the sample file of a language you do not use, or leave it: an unlisted
   language is not built.
3. Put images in `public/images/` and refer to them as `/images/<file>`. Every image needs alt text.
4. GitHub Pages only: copy `hosts/github-pages.yml` to `.github/workflows/pages.yml`, and set `"base": "/<repo>"`.
5. `npm ci`
6. `npm run build`
7. `npm run check:site`. Fix everything it lists and build again. Publish only when it passes.

A later text change is a small diff in one `src/content/<lang>.json`.

## site.config.json

```jsonc
{
  "name": "Business name",
  "kind": "one_pager",                  // one_pager | landing_page | full_site
  "languages": ["en", "he"],            // one or two of en, he; the FIRST is the main language
  "site": "https://example.vercel.app", // the origin, no trailing slash
  "base": "/",                          // "/" on Vercel; "/<repo>" on GitHub Pages
  "noindex": true,                      // true until the owner presses Go live
  "pages": ["home", "products", "services", "pricing", "compare", "about", "contact"], // full_site only; home always; others optional, menu order fixed
  "palette": {
    "primary": "#1d4ed8",
    "accent": "#f59e0b",
    "secondary": "#e0e7ff",             // optional
    "background": "#ffffff",
    "text": "#111827"
  },
  "fonts": { "heading": "Heebo", "body": "Heebo" },
  "logo": "/images/logo.png",           // or null: then the name is shown as text
  "share_image": "/images/hero.jpg",    // or null
  "action": { "kind": "contact", "url": null }, // contact | waitlist | book | open_app
  "second_action": null,                // or { "kind": "book", "url": "https://…" }: a quieter second button
  "favicon": null,                      // or "/images/icon.png": else the first letter of the name
  "landings": [],                       // or [{ "slug": "switch-from-x", "campaign": "spring-launch" }]
  "form": { "endpoint": "https://hub.example.com/api/forms/abc123", "fields": ["name", "email", "message"] }, // or null
  "contact": {                          // every field optional
    "email": "a@b.co",
    "phone": "+972...",
    "address": "…",
    "social": [{ "platform": "instagram", "url": "https://…" }]
  },
  "privacy": true
}
```

The file itself is plain JSON: no comments.

| Field | Rules |
| --- | --- |
| `name` | The business name. Shown in the header when there is no logo, in the footer, in page titles and in the privacy page. |
| `kind` | See [The three kinds](#the-three-kinds). |
| `languages` | One or two of `en`, `he`. The first is the main language and is served at `/`. |
| `site` | The origin only. A trailing slash is removed. Used for canonical links, `hreflang`, Open Graph, the sitemap and `robots.txt`. |
| `base` | `/` or `/<repo>`. Every link and asset address gets it. |
| `noindex` | `true`: every page has `<meta name="robots" content="noindex, nofollow">` and `robots.txt` says `Disallow: /`. `false`: neither. |
| `pages` | Read only when `kind` is `full_site`. `home` always exists. The menu order is fixed: home, products, services, about, contact. An unknown page name fails the build. |
| `palette` | Hex colours (`#rgb` or `#rrggbb`). `text` on `background` must have a contrast of 4.5 or more, and so must `text` on `secondary` when it is given; `check:site` fails otherwise. Without `secondary`, tinted sections use a light mix of `primary` into `background`. The button label is black or white, whichever has the higher contrast on `primary`; this is worked out at build time. |
| `fonts` | One of: Heebo, Rubik, Assistant, Frank Ruhl Libre, Secular One, Inter, Playfair Display. Inter and Playfair Display have no Hebrew letters: on a Hebrew page the text falls back to a system font, and `check:site` prints a warning. |
| `logo` | A path under `public/` (`/images/logo.png`) or `null`. |
| `share_image` | The picture for link previews (Open Graph and Twitter), or `null`. |
| `action` | The one thing the site asks a visitor to do. `contact` and `waitlist` lead to the site's own contact section or page. `book` and `open_app` need a full `url` and link out to it. |
| `second_action` | Optional. A second, quieter button next to the first, wherever the first appears (hero, closing band), such as "Talk to sales" beside "Start free". Same kinds as `action`; it must lead somewhere else: at most one of the two is `contact` or `waitlist`, and two links out need two different `url`s. Its words are `hero.second_button`. |
| `favicon` | Optional. The browser-tab icon: a picture under `public/` (`/images/icon.png`, square, 64 px or more; PNG, SVG or ICO). Left out or `null`: the first letter of `name` on `primary`. |
| `landings` | Optional, up to 10. A campaign landing page each, at `/<slug>/` (and `/<lang>/<slug>/`): one goal, no menu, its own text in `landings.<slug>` of each content file. `slug` is lowercase letters, digits and hyphens, and can't be a page name, a language or `images`. `campaign` is the campaign it serves (Splander Hub's campaign key), or `null`. The pages are in the sitemap but not in the menu. |
| `form` | `{ "endpoint": "https://…", "fields": [...] }` or `null`. With `null` no form is rendered, only the contact details. `fields` are the ones the form shows, from `name`, `email`, `phone`, `company`, `message`, and must include `email`. They must be exactly the fields of the lead form behind the endpoint: Splander Hub refuses a field its form doesn't have. Left out, they are `name`, `email`, `message`, or `name`, `email` for a waitlist. Name, email and message are required in the form; phone and company are optional. |
| `contact` | Shown in the contact section and the footer. Only filled-in fields appear. `social[].platform` is shown as the link text with a capital first letter (`instagram` → Instagram). |
| `privacy` | `true` builds a privacy page and links it in the footer. It must be `true` when `form` is set, and it needs `contact.email`. |

The build stops with a list of what is wrong when the file breaks one of these rules.

## Content files

`src/content/<lang>.json`, one per language. All visible text lives here.

```jsonc
{
  "meta": { "title": "…", "description": "…" },
  "nav": { "home": "Home", "products": "Products", "services": "Services", "about": "About", "contact": "Contact",
           "menu": "Menu", "skip": "Skip to content", "language": "עברית" },
  "hero": { "promise": "…", "sub": "…", "button": "Get in touch", "image": { "src": "/images/hero.jpg", "alt": "…" } }, // image optional
  "what": { "title": "…", "body": ["paragraph", "paragraph"] },
  "who": { "title": "…", "body": "…", "needs": ["…"] },
  "reasons": { "title": "…", "items": [{ "title": "…", "body": "…" }] },    // 3–5
  "offers": { "title": "…", "products_title": "…", "services_title": "…",
              "items": [{ "id": "x", "kind": "product", "name": "…", "description": "…", "price": "…",
                          "image": { "src": "…", "alt": "…" } }] },          // price, image optional; kind: product | service
  "proof": { "title": "…", "items": [{ "quote": "…", "by": "…" }] },         // optional: omit the key or leave items empty
  "pricing": { "title": "…", "body": "…", "plans": [{ "name": "…", "price": "…", "description": "…", "features": ["…"], "highlight": true }], "note": "Prices checked on …" }, // needed when "pages" lists pricing
  "compare": { "title": "…", "body": "…", "ours": "…", "theirs": "…", "rows": [{ "label": "…", "ours": "…", "theirs": "…" }], "checked": "Last checked on …", "sources": [{ "label": "…", "url": "https://…" }] }, // needed when "pages" lists compare
  "questions": { "title": "…", "items": [{ "q": "…", "a": "…" }] },          // optional, same rule
  "about": { "title": "…", "body": ["…"], "images": [{ "src": "…", "alt": "…" }] }, // images optional (team)
  "gallery": [{ "src": "…", "alt": "…" }],                                   // optional
  "contact": { "title": "…", "body": "…",
               "form": { "name": "Name", "email": "Email", "phone": "Phone", "message": "Message", "send": "Send",
                         "sending": "Sending…", "sent": "Thank you. We'll be in touch.",
                         "failed": "That didn't send. Try again, or write to us directly.", "consent": "…" } },
  "footer": { "rights": "…", "privacy": "Privacy", "links": [{ "label": "Terms", "url": "https://…" }] }, // links optional
  "privacy": { "title": "Privacy" },
  "landings": {                                                              // one per slug in "landings"
    "switch-from-x": {
      "meta": { "title": "…", "description": "…" },
      "hero": { "promise": "…", "sub": "…", "button": "…", "second_button": "…", "image": { "src": "…", "alt": "…" } },
      "what": { "title": "…", "body": ["…"] },                               // what, reasons, proof, questions optional
      "reasons": { "title": "…", "items": [{ "title": "…", "body": "…" }] },
      "proof": { "title": "…", "items": [{ "quote": "…", "by": "…" }] },
      "questions": { "title": "…", "items": [{ "q": "…", "a": "…" }] }
    }
  }
}
```

Rules:

- `meta.title`, `meta.description`, `hero.promise` and `hero.button` are required. Every other section is rendered
  when it is present and has something in it, and skipped when it is not.
- `nav.language` is the name of the *other* language, as its link reads: `"עברית"` in `en.json`, `"English"` in
  `he.json`.
- When `form` is set in the config, `contact.form` needs a label for each of its `fields`, and `send`, `sending`,
  `sent` and `failed`. `consent` is optional.
- Images: `src` is a path under `public/` (`/images/…`) or a full `https://` address. `alt` is required and must
  say what the picture shows; the build fails on an empty one. A picture that is named but is not in `public/`
  fails the build too.
- `offers.items[].id` must be unique; it becomes the element id `offer-<id>`.
- With `second_action` in the config, `hero.second_button` is required, and so is `second_button` in each landing
  page's `hero`.
- `footer.links`: each has a `label` and a `url` that is a full link or a path such as `/terms/` (which must be a page
  of the site). They sit next to the privacy link, on every page, landing pages included.
- Each slug in the config's `landings` needs `landings.<slug>` with `meta.title`, `meta.description`, `hero.promise`
  and `hero.button`. The page shows only its own sections (no offers, no menu); it ends with the contact section when
  either button leads there, and with the buttons again otherwise. Its contact buttons stay on the page (`#contact`).

### Optional fields this template adds

None of these is needed. They exist because the contract above left a gap.

| Field | Why |
| --- | --- |
| `name` | The business name in this language (for example `"מאיה יוגה"` in `he.json` when the config says `"Maya Yoga"`). Left out: the config's `name`. |
| `contact.address` | The address in this language. Used only when the config has `contact.address`. |
| `nav.what`, `nav.who`, `nav.offer`, `nav.proof`, `nav.questions` | Short menu labels for the sections of a one-pager. Left out: the section's own title is used. |
| `meta.pages.<page>.title` / `.description` | Title and description of one page of a full site (`products`, `services`, `about`, `contact`, `privacy`). Left out: the title is `<nav label> | <name>`, and the description comes from that page's own text (the first About paragraph, the contact text, the offer names), or from `meta.description`. |
| `{year}` inside `footer.rights` | Replaced with the year of the build. |

## The three kinds

| Section | `one_pager` | `landing_page` | `full_site` |
| --- | --- | --- | --- |
| hero (promise + button) | yes | yes | Home |
| what | yes, `#what` | yes | Home |
| who | yes, `#who` | no | About |
| reasons | no | yes | Home |
| offers | all, grouped into services and products when both exist, `#offer` | all, as a compact list without pictures | Home: the first three, with links on; Products and Services: all of that kind |
| gallery | after the offers | no | About |
| proof | yes, `#proof` | yes | Home |
| questions | yes, `#questions` | no | Contact |
| pricing (plans and a note) | no | no | Pricing |
| compare (a table: this product against one other, with the date and the sources) | no | no | Compare |
| about | no | no | About |
| contact (details + form) | yes, `#contact` | at the end, `#contact`, when the action is `contact` or `waitlist` | Contact |
| closing band with the button | no | at the end, when the action is `book` or `open_app` | at the end of Home, Products, Services, Pricing, Compare and About |

- **one_pager**: one scrolling page. A sticky menu jumps between the sections that are really there.
- **landing_page**: one page, one goal. No menu. The logo is not a link. The footer has only the rights line and
  the privacy link; social links are left out. The button appears in the hero, and the page ends with the form
  (action `contact` or `waitlist`) or with the same button again (action `book` or `open_app`).
- **full_site**: the pages listed in `pages`, at `/`, `/products/`, `/services/`, `/pricing/`, `/compare/`, `/about/`,
  `/contact/`. Prices are only the ones the owner gave, with the date they were checked in `pricing.note`. A comparison
  names its date in `compare.checked` and the page each fact comes from in `compare.sources`. When
  `contact` is not listed and the action is `contact` or `waitlist`, the contact section sits at the end of Home
  instead of the closing band.

The privacy page is at `/privacy/` in every kind.

A `waitlist` form asks only for a name and an email.

## Languages and direction

- The main language is at `/`, the second at `/<lang>/` (for example `/he/`, `/he/about/`).
- `<html lang dir>` is set per page; Hebrew is `dir="rtl"`. The CSS uses logical properties only (`inline`,
  `block`, `start`, `end`), so right-to-left needs no second stylesheet.
- With two languages every page has a link to itself in the other language, `hreflang` links both ways, and
  `x-default` pointing at the main language. Every page has a canonical link.
- Email addresses and phone numbers stay left-to-right inside Hebrew text.

## The two hosts and the base path

- **Vercel**: needs nothing. Vercel detects Astro and runs `npm run build`. Keep `"base": "/"`.
- **GitHub Pages**: copy `hosts/github-pages.yml` to `.github/workflows/pages.yml`, choose "GitHub Actions" as the
  Pages source in the repo settings, and set `"base": "/<repo>"` and `"site": "https://<owner>.github.io"`. The
  workflow builds with Node 22, runs `check:site`, and deploys `dist/`. With a custom domain, or a repo named
  `<owner>.github.io`, the base stays `/`.

Every internal link and asset address goes through one helper, `src/lib/url.ts`, which adds the base.
`check:site` fails when a link ignores it.

Under a base path `robots.txt` is served at `/<repo>/robots.txt`, where search engines do not read it. The
`noindex` meta tag on every page still works there.

## What is built in

- **SEO**: a title and description per page, a canonical link, Open Graph and Twitter card tags (with
  `share_image`), `sitemap-index.xml` from `@astrojs/sitemap`, and a generated `robots.txt` that names the sitemap.
- **Structured data** (JSON-LD) on every page: `Organization` (name, url, logo, email, telephone, address,
  `sameAs` from the social links) and `WebSite`, plus a `Product` or `Service` entry for each offer shown on that
  page, with its name and description (and picture when it has one). Prices are free text, so they are left out.
- **Colours**: the palette becomes CSS custom properties (`src/lib/theme.ts`).
- **Fonts**: `src/lib/fonts.json` maps each family to its `@fontsource` package and weights. `astro.config.mjs`
  turns the two families in the config into a small virtual module (`virtual:site-fonts`), so only their font
  files reach `dist/`.
- **The form** (`src/components/ContactForm.astro`, `src/scripts/form.ts`): labelled fields, a live status line,
  and a JSON `POST` with `fetch` to `form.endpoint`:

  ```json
  { "name": "…", "email": "…", "message": "…",
    "page": "https://example.com/he/pricing/", "referrer": "…", "utm_source": "…", "submission_id": "<uuid>" }
  ```

  This is the shape Splander Hub's form endpoint accepts, and it refuses a field it doesn't know, so send nothing
  else: only the config's `fields` are in the form. Empty values are left out. `page`, `referrer` and the `utm_*`,
  `gclid` and `fbclid` values describe the visit, not the page the form is on: `page` is the page the visitor
  landed on, `referrer` the site that sent them there, and the tags those of the link they came by. Each page of a
  site with a form remembers them for the browser tab (`src/scripts/visit.ts`, in `sessionStorage`: no cookie, gone
  when the tab closes); a page opened from a new tagged link starts a new visit. Splander Hub keeps `page` as the
  lead's landing page. `submission_id` lets the endpoint ignore a repeat.
  The body is built in one function, `buildPayload` in `src/scripts/form.ts`. Any 2xx answer shows
  `contact.form.sent`; anything else shows `contact.form.failed`. The endpoint has to allow cross-origin JSON
  posts (CORS) from the site's address. The endpoint takes JSON only, so the form is hidden until its script runs;
  without JavaScript a visitor sees the contact details.
- **Privacy page**: a fixed text in English and Hebrew (`src/lib/privacy.ts`) with the business name and
  `contact.email` filled in: what the form collects, why, and who to write to for removal. Only its title comes
  from the content file.
- **Accessibility**: a skip link, visible focus, landmarks, one `h1` per page, a mobile menu that also works
  without JavaScript, `prefers-reduced-motion` respected, images with `width` and `height` (read from the files at
  build time), lazy loading below the hero.
- **Icon**: `/favicon.svg` is generated: the first letter of the name on the primary colour.

Images in `public/` are served as they are; the template does not resize or convert them. Save them at a
sensible size (about 1600 px wide for the hero, 800 px for cards).

## What check:site checks

It reads `dist/` and `site.config.json`, prints every problem, and exits with 1 when there is one:

- a link, image, script, stylesheet, `srcset` entry, canonical, `hreflang`, `og:image` or `og:url` that does not
  lead to a file in `dist/`, or that ignores the base path; a `#section` link whose id is not on the target page
- an `<img>` without an `alt` attribute, or with empty alt text
- an `<html>` without `lang` or with the wrong language; a Hebrew page that is not `dir="rtl"`
- `text` on `background` (and on `secondary`) under a contrast of 4.5
- a page without a title, a description or a correct canonical link
- with two languages: a missing `hreflang`, one that leads to the wrong language, one that is not answered from
  the other side, or a missing or wrong `x-default`
- `noindex` in the config disagreeing with the pages or with `robots.txt`; a `robots.txt` that does not name an
  existing sitemap
- on a landing page (the kind, or one in `landings`): a `<nav>`, or a link to another site that is not a button's `url` or one of `footer.links`; and a page in `landings` that was not built

It warns, without failing, about a font with no Hebrew letters on a Hebrew site, and about `robots.txt` under a
base path.

## Layout of the repo

```
site.config.json            the site's settings
src/content/<lang>.json     the site's text
public/images/              the site's pictures
astro.config.mjs            reads site.config.json: site, base, sitemap, fonts
src/pages/[...path].astro   the one page route: every page of every language
src/pages/robots.txt.ts     robots.txt
src/pages/favicon.svg.ts    the icon
src/layouts/Base.astro      <head>, header, footer
src/views/                  one file per page type
src/components/             the sections
src/lib/                    config, content, links (url.ts), colours, fonts, SEO, privacy text
src/scripts/form.ts         the form: the request body is built here
src/styles/                 base.css, layout.css, sections.css
hosts/github-pages.yml      the GitHub Pages workflow, to copy when needed
examples/                   three configs used by check:examples
scripts/                    check-site.mjs, check-examples.mjs
```

The sample content is a fictional yoga teacher, Maya Yoga, in English and Hebrew, with no pictures.

## Licence

MIT. See `LICENSE`.
