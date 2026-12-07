// Palette and fonts from site.config.json, as CSS custom properties.
import { mix, readableOn } from './color';
import fonts from './fonts.json';
import { site } from './site';

type Family = keyof typeof fonts;

const FALLBACK = {
  'sans-serif': 'system-ui, -apple-system, "Segoe UI", Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
} as const;

const stack = (family: Family) => `"${family}", ${FALLBACK[fonts[family].generic as keyof typeof FALLBACK]}`;

export function themeCss(): string {
  const { primary, accent, secondary, background, text } = site.palette;
  const heading = site.fonts.heading as Family;
  const body = site.fonts.body as Family;
  const vars: Record<string, string | number> = {
    '--color-primary': primary,
    '--color-on-primary': readableOn(primary),
    '--color-accent': accent,
    '--color-on-accent': readableOn(accent),
    '--color-background': background,
    '--color-text': text,
    // No secondary colour given: a light tint of the primary on the background.
    '--color-surface': secondary ?? mix(primary, background, 0.07),
    '--font-heading': stack(heading),
    '--font-body': stack(body),
    '--weight-heading': fonts[heading].heading,
    '--weight-bold': fonts[body].bold,
  };
  return `:root{${Object.entries(vars).map(([name, value]) => `${name}:${value}`).join(';')}}`;
}
