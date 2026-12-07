// Sends the contact form as JSON to the endpoint in site.config.json ("form.endpoint").
// No third-party code, no cookies.

export interface FormPayload {
  name: string;
  email: string;
  phone: string;
  message: string;
  language: string;
  page: string;
}

/**
 * THE REQUEST BODY IS BUILT HERE, AND ONLY HERE.
 * To rename a field or add one for the receiving endpoint, change this function.
 * `phone` and `message` are empty strings when the form has no such field (a waitlist).
 */
export function buildPayload(form: HTMLFormElement): FormPayload {
  const data = new FormData(form);
  const field = (name: string) => String(data.get(name) ?? '').trim();
  return {
    name: field('name'),
    email: field('email'),
    phone: field('phone'),
    message: field('message'),
    language: form.dataset.language ?? document.documentElement.lang,
    page: window.location.pathname,
  };
}

function connect(form: HTMLFormElement) {
  const status = form.querySelector<HTMLElement>('.form__status');
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const endpoint = form.dataset.endpoint;
  if (!status || !button || !endpoint) return;
  const label = button.textContent ?? '';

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
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(buildPayload(form)),
      });
      if (!response.ok) throw new Error(`The form endpoint answered ${response.status}`);
      form.reset();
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
