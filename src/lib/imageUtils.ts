/**
 * Central image optimization utility for Supabase Storage images.
 * All image transforms go through here to enforce size budgets:
 *  - Hero banner  : 1200w max, WebP, q=80
 *  - Gallery      : 800w max,  WebP, q=75
 *  - Teacher photo: 400w max,  WebP, q=75
 *  - Thumbnail    : 400w max,  WebP, q=70
 */

const SUPABASE_STORAGE_RE = /\/storage\/v1\/object\/public\//;

/** Returns true if the URL is a Supabase Storage URL we can transform */
export function isSupabaseUrl(url: string): boolean {
  return Boolean(url && SUPABASE_STORAGE_RE.test(url));
}

export type ImagePreset = 'hero' | 'gallery' | 'teacher' | 'thumb' | 'original';

interface PresetConfig {
  widths: number[];
  defaultWidth: number;
  quality: number;
  sizes: string;
}

const PRESETS: Record<ImagePreset, PresetConfig> = {
  hero: {
    widths: [480, 768, 1200, 1920],
    defaultWidth: 1200,
    quality: 80,
    sizes: '100vw',
  },
  gallery: {
    widths: [320, 640, 800],
    defaultWidth: 640,
    quality: 75,
    sizes: '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw',
  },
  teacher: {
    widths: [96, 192, 384],
    defaultWidth: 192,
    quality: 75,
    sizes: '(max-width: 640px) 96px, 192px',
  },
  thumb: {
    widths: [200, 400],
    defaultWidth: 400,
    quality: 70,
    sizes: '(max-width: 640px) 50vw, 33vw',
  },
  original: {
    widths: [],
    defaultWidth: 0,
    quality: 90,
    sizes: '100vw',
  },
};

function buildUrl(base: string, width: number, quality: number): string {
  // Strip any existing transform params before appending
  const clean = base.split('?')[0];
  return `${clean}?width=${width}&format=webp&quality=${quality}`;
}

export interface OptimizedSrc {
  src: string;
  srcSet: string;
  sizes: string;
  isOptimized: boolean;
}

/**
 * Build optimized src + srcset for an image URL using a named preset.
 * Falls back gracefully for non-Supabase URLs.
 */
export function getOptimizedSrc(url: string, preset: ImagePreset = 'original'): OptimizedSrc {
  if (!url) return { src: '', srcSet: '', sizes: '', isOptimized: false };

  if (!isSupabaseUrl(url)) {
    // Static public images (e.g. /hero-banner.jpg) — no transform possible
    return { src: url, srcSet: '', sizes: '', isOptimized: false };
  }

  const cfg = PRESETS[preset];

  if (preset === 'original' || cfg.widths.length === 0) {
    return { src: url, srcSet: '', sizes: cfg.sizes, isOptimized: false };
  }

  const srcSet = cfg.widths
    .map(w => `${buildUrl(url, w, cfg.quality)} ${w}w`)
    .join(', ');

  return {
    src: buildUrl(url, cfg.defaultWidth, cfg.quality),
    srcSet,
    sizes: cfg.sizes,
    isOptimized: true,
  };
}

/** For hero banner specifically — returns all variants for <link rel=preload> */
export function getHeroPreloadSrcSet(url: string): string {
  if (!isSupabaseUrl(url)) return '';
  const cfg = PRESETS.hero;
  return cfg.widths.map(w => `${buildUrl(url, w, cfg.quality)} ${w}w`).join(', ');
}
