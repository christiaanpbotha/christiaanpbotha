import type { ImageMetadata } from 'astro';

/**
 * Optional real photos. A file dropped into src/assets/photos/ with the right name is used automatically
 * (see the README in that folder); while it is missing, `photo()` returns null and the slot is not rendered.
 */
const files = import.meta.glob<{ default: ImageMetadata }>('../assets/photos/*.{jpg,jpeg,png,webp,avif}', { eager: true });

export type PhotoName = 'henk-botha' | 'office';

const alt: Record<PhotoName, string> = {
  'henk-botha': 'Henk Botha, director of The Financial Manager',
  office: 'The Financial Manager office at 44 Nelson Mandela Avenue, Randhart, Alberton',
};

export function photo(name: PhotoName): { src: ImageMetadata; alt: string } | null {
  const key = Object.keys(files).find((k) => k.split('/').pop()!.replace(/\.[^.]+$/, '') === name);
  return key ? { src: files[key].default, alt: alt[name] } : null;
}
