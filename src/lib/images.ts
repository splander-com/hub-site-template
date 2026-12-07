// Width and height for images in public/, read at build time so pages don't jump while loading.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { imageMetadata } from 'astro/assets/utils';
import { url } from './url';
import type { Image } from './types';

export interface ResolvedImage {
  src: string;
  alt: string;
  width?: number;
  height?: number;
}

const sizes = new Map<string, Promise<{ width?: number; height?: number }>>();

async function measure(src: string): Promise<{ width?: number; height?: number }> {
  let data: Buffer;
  try {
    data = await readFile(join(process.cwd(), 'public', decodeURIComponent(src)));
  } catch {
    throw new Error(`The image "${src}" is not in public/. Put the file at public${src}, or remove it from the content.`);
  }
  try {
    const { width, height } = await imageMetadata(new Uint8Array(data), src);
    return { width, height };
  } catch {
    return {}; // An unusual format: still shown, just without a known size.
  }
}

export async function resolveImage(image: Image, where: string): Promise<ResolvedImage> {
  if (!image?.src) throw new Error(`An image in ${where} has no "src".`);
  if (typeof image.alt !== 'string' || image.alt.trim() === '') {
    throw new Error(`The image "${image.src}" in ${where} needs alt text: a few words on what it shows.`);
  }
  if (!image.src.startsWith('/')) return { src: image.src, alt: image.alt };
  if (!sizes.has(image.src)) sizes.set(image.src, measure(image.src));
  return { src: url(image.src), alt: image.alt, ...(await sizes.get(image.src)!) };
}
