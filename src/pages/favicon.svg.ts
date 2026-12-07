// The browser-tab icon: the first letter of the business name on the primary colour.
import type { APIRoute } from 'astro';
import { readableOn } from '../lib/color';
import { site } from '../lib/site';

const escape = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const GET: APIRoute = () => {
  const letter = escape([...site.name][0]?.toUpperCase() ?? '');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
    `<rect width="64" height="64" rx="14" fill="${site.palette.primary}"/>` +
    `<text x="32" y="33" font-family="system-ui, Arial, sans-serif" font-size="38" font-weight="700" ` +
    `text-anchor="middle" dominant-baseline="central" fill="${readableOn(site.palette.primary)}">${letter}</text>` +
    `</svg>`;
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } });
};
