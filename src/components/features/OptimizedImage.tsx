/**
 * OptimizedImage — production-grade responsive image component.
 *
 * Features:
 * - Supabase Storage WebP transform via getOptimizedSrc()
 * - Native lazy loading (loading="lazy") for all non-hero images
 * - Aspect-ratio placeholder to prevent CLS
 * - Skeleton shimmer while loading
 * - Fade-in on load (opacity transition, GPU-friendly)
 * - decoding="async" to avoid main-thread decode blocking
 * - Clears willChange after animation to free GPU layer
 */
import { useState, useCallback, memo } from 'react';
import { getOptimizedSrc, type ImagePreset } from '@/lib/imageUtils';

interface OptimizedImageProps {
  src: string;
  alt: string;
  preset?: ImagePreset;
  /** When true: loading="eager" fetchpriority="high" (hero only) */
  priority?: boolean;
  className?: string;
  /** Aspect ratio for placeholder — e.g. "16/9" or "1/1" */
  aspectRatio?: string;
  /** Extra inline style on the wrapper */
  wrapperStyle?: React.CSSProperties;
  wrapperClassName?: string;
  onLoad?: () => void;
}

const OptimizedImage = memo(function OptimizedImage({
  src,
  alt,
  preset = 'original',
  priority = false,
  className = '',
  aspectRatio,
  wrapperStyle,
  wrapperClassName = '',
  onLoad,
}: OptimizedImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  const optimized = getOptimizedSrc(src, preset);

  const handleLoad = useCallback(() => {
    setLoaded(true);
    onLoad?.();
  }, [onLoad]);

  const handleError = useCallback(() => {
    setError(true);
    setLoaded(true);
  }, []);

  if (!src || error) {
    // Render nothing / broken state — caller handles fallback UI
    return null;
  }

  const wrapStyle: React.CSSProperties = {
    ...wrapperStyle,
    ...(aspectRatio ? { aspectRatio, overflow: 'hidden', position: 'relative' } : {}),
  };

  return (
    <div className={`relative ${wrapperClassName}`} style={wrapStyle}>
      {/* Skeleton shimmer — shown until image loads */}
      {!loaded && (
        <div
          className="absolute inset-0 bg-secondary animate-pulse rounded-inherit"
          aria-hidden="true"
        />
      )}

      <img
        src={optimized.src}
        srcSet={optimized.srcSet || undefined}
        sizes={optimized.sizes || undefined}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        // @ts-expect-error fetchpriority valid HTML attr
        fetchpriority={priority ? 'high' : undefined}
        onLoad={handleLoad}
        onError={handleError}
        className={className}
        style={{
          opacity: loaded ? 1 : 0,
          transition: loaded ? 'opacity 280ms ease' : 'none',
          // Release GPU layer after animation
          willChange: loaded ? 'auto' : 'opacity',
          ...(aspectRatio
            ? { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }
            : {}),
        }}
      />
    </div>
  );
});

export default OptimizedImage;
