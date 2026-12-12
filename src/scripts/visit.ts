// Remembers the visit for this browser tab only (sessionStorage: no cookie, gone when the tab closes): the page the
// visitor landed on, the site that sent them, and the campaign tags of the link they came by. The form sends these,
// so a visitor who lands on one page with a campaign link and then opens Contact still arrives with that campaign
// and that landing page. Runs on every page (src/layouts/Base.astro).

export const TRACKING = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'] as const;
export type Visit = Partial<Record<(typeof TRACKING)[number] | 'page' | 'referrer', string>>;

const KEY = 'hub-site-visit';
const max = (key: keyof Visit) => (key === 'page' || key === 'referrer' ? 2000 : key === 'gclid' || key === 'fbclid' ? 500 : 200);

export function readVisit(): Visit {
  try {
    const stored = JSON.parse(sessionStorage.getItem(KEY) ?? '{}');
    return stored && typeof stored === 'object' ? stored : {};
  } catch {
    return {};
  }
}

/**
 * The visit as it stands after opening the current page. The first page of the tab starts it. A page opened from a
 * tagged link (any utm_* or click id) starts a new one: that link is what brought the visitor this time. Any other
 * page keeps the visit as it is.
 */
export function nextVisit(stored: Visit, location: { origin: string; pathname: string; search: string }, referrer: string): Visit {
  const query = new URLSearchParams(location.search);
  const tagged = TRACKING.some((key) => query.get(key)?.trim());
  if (stored.page && !tagged) return stored;
  const visit: Visit = {};
  const put = (key: keyof Visit, value: string | null | undefined) => {
    const text = (value ?? '').trim().slice(0, max(key));
    if (text) visit[key] = text;
  };
  put('page', location.origin + location.pathname);
  // A referrer on the site itself is a move between its pages, not where the visitor came from.
  if (referrer && !referrer.startsWith(location.origin + '/')) put('referrer', referrer);
  for (const key of TRACKING) put(key, query.get(key));
  return visit;
}

export function rememberVisit(): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(nextVisit(readVisit(), window.location, document.referrer)));
  } catch {
    // Storage is off: the form sends what the page it is on knows.
  }
}
