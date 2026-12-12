// Sends the contact form as JSON to the endpoint in site.config.json ("form.endpoint").
// No third-party code, no cookies.

/** What Splander Hub's form endpoint accepts. A field it doesn't know is refused, so nothing else may be sent. */
export type FormPayload = Partial<Record<
  | 'name' | 'email' | 'phone' | 'company' | 'message'
  | 'utm_source' | 'utm_medium' | 'utm_campaign' | 'utm_term' | 'utm_content' | 'gclid' | 'fbclid'
  | 'page' | 'referrer' | 'submission_id',
  string
>>;

import { nextVisit, readVisit, TRACKING } from './visit';

/**
 * THE REQUEST BODY IS BUILT HERE, AND ONLY HERE.
 * It carries the form's filled fields, the visit (src/scripts/visit.ts): the page the visitor landed on as `page`,
 * the site that sent them as `referrer` and the campaign tags of the link they came by, and an id that lets the
 * endpoint ignore a repeat of the same submission. Empty values are left out.
 */
export function buildPayload(form: HTMLFormElement, submissionId: string): FormPayload {
  const data = new FormData(form);
  // The remembered visit, or, when storage is off, the one this page alone would start.
  const visit = nextVisit(readVisit(), window.location, document.referrer);
  const payload: FormPayload = {};
  const put = (key: keyof FormPayload, value: string | null | undefined, max = 2000) => {
    const text = (value ?? '').trim().slice(0, max);
    if (text) payload[key] = text;
  };
  for (const name of ['name', 'email', 'phone', 'company', 'message'] as const) put(name, String(data.get(name) ?? ''), 5000);
  for (const key of TRACKING) put(key, visit[key], key === 'gclid' || key === 'fbclid' ? 500 : 200);
  put('page', visit.page);
  put('referrer', visit.referrer);
  payload.submission_id = submissionId;
  return payload;
}

const newId = () => (typeof crypto.randomUUID === 'function'
  ? crypto.randomUUID()
  : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
    (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0]! & (15 >> (Number(c) / 4)))).toString(16)));

function connect(form: HTMLFormElement) {
  const status = form.querySelector<HTMLElement>('.form__status');
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const endpoint = form.dataset.endpoint;
  if (!status || !button || !endpoint) return;
  const label = button.textContent ?? '';
  // One id per filled form: pressing Send twice, or trying again after a failure, is one submission.
  let submissionId = newId();
  // The form needs this script, so it is shown only once the script runs (ContactForm.astro hides it).
  form.hidden = false;

  const say = (state: 'sent' | 'failed' | '', text = '') => {
    status.textContent = text;
    status.dataset.state = state;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = form.dataset.sending ?? label;
    say('');
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload(form, submissionId)),
      });
      if (!response.ok) throw new Error(`The form endpoint answered ${response.status}`);
      form.reset();
      submissionId = newId();
      say('sent', form.dataset.sent);
    } catch {
      say('failed', form.dataset.failed);
    } finally {
      button.disabled = false;
      button.textContent = label;
      status.focus();
    }
  });
}

document.querySelectorAll<HTMLFormElement>('form[data-contact-form]').forEach(connect);
