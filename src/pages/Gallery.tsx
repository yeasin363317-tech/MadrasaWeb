import { useState, useEffect, useCallback, memo } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Image as ImageIcon, Video, X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { GalleryItem } from '@/types';

type Filter = 'all' | 'photo' | 'video';

const GalleryCard = memo(function GalleryCard({ item, onClick }: { item: GalleryItem; onClick: () => void }) {
  const { t } = useLanguage();
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      className="rounded-xl overflow-hidden bg-secondary aspect-square group cursor-pointer relative select-none"
      style={{ transition: 'transform 240ms ease, box-shadow 240ms ease' }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-4px) scale(1.02)';
        (e.currentTarget as HTMLDivElement).style.boxShadow = '0 10px 30px rgba(0,0,0,0.14)';
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLDivElement).style.transform = '';
        (e.currentTarget as HTMLDivElement).style.boxShadow = '';
      }}
      onClick={onClick}
    >
      {item.type === 'photo' ? (
        <>
          <img
            src={item.thumbnail || item.url}
            alt={t(item.title_bn, item.title_en)}
            onLoad={() => setLoaded(true)}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-400"
            style={{ opacity: loaded ? 1 : 0, transition: 'opacity 320ms ease, transform 400ms ease' }}
          />
          {!loaded && <div className="absolute inset-0 bg-secondary animate-pulse" />}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 flex items-end">
            <p className="p-3 text-xs font-medium text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200 w-full bg-gradient-to-t from-black/60 to-transparent">
              {t(item.title_bn, item.title_en)}
            </p>
          </div>
        </>
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gray-900 relative overflow-hidden">
          {item.thumbnail ? (
            <img
              src={item.thumbnail}
              alt={t(item.title_bn, item.title_en)}
              onLoad={() => setLoaded(true)}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-400"
              style={{ opacity: loaded ? 1 : 0, transition: 'opacity 320ms ease, transform 400ms ease' }}
            />
          ) : (
            <div className="w-full h-full bg-primary/10 flex items-center justify-center">
              <Video size={32} className="text-primary/40" />
            </div>
          )}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-black/50 group-hover:bg-black/70 flex items-center justify-center transition-all duration-200 group-hover:scale-110">
              <span className="text-white text-xl ml-1">▶</span>
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3">
            <p className="text-xs font-medium text-white truncate">{t(item.title_bn, item.title_en)}</p>
          </div>
        </div>
      )}
    </div>
  );
});

export default function Gallery() {
  const { t } = useLanguage();
  const { data } = useData();
  const [filter, setFilter] = useState<Filter>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filtered = data.gallery.filter(item =>
    filter === 'all' ? true : item.type === filter
  );

  const lightbox = lightboxIndex !== null ? filtered[lightboxIndex] : null;

  const openLightbox = useCallback((idx: number) => {
    setLightboxIndex(idx);
    // Push a history state so browser back closes the lightbox instead of navigating away
    window.history.pushState({ galleryLightbox: true }, '');
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
  }, []);

  const goPrev = useCallback(() => {
    setLightboxIndex(i => i !== null ? (i - 1 + filtered.length) % filtered.length : null);
  }, [filtered.length]);

  const goNext = useCallback(() => {
    setLightboxIndex(i => i !== null ? (i + 1) % filtered.length : null);
  }, [filtered.length]);

  // Browser back button → close lightbox, don't navigate away
  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      if (lightboxIndex !== null) {
        e.preventDefault?.();
        setLightboxIndex(null);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [lightboxIndex]);

  // Keyboard navigation
  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setLightboxIndex(null); window.history.back(); }
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, goPrev, goNext]);

  // Lock body scroll when lightbox open
  useEffect(() => {
    document.body.style.overflow = lightboxIndex !== null ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [lightboxIndex]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="bg-primary pattern-bg py-14 px-4 text-center">
        <h1 className="text-2xl md:text-3xl font-bold text-primary-foreground mb-2">
          {t('গ্যালারি', 'Gallery')}
        </h1>
        <p className="text-white/75 text-sm">
          {t('ছবি ও ভিডিও সংগ্রহ', 'Photo and video collection')}
        </p>
      </div>

      <div className="section-padding">
        <div className="container-max">
          {/* Filter Tabs */}
          <div className="flex items-center gap-2 mb-8 flex-wrap">
            {(['all', 'photo', 'video'] as Filter[]).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all duration-200 ${
                  filter === f
                    ? 'bg-primary text-primary-foreground shadow-sm scale-105'
                    : 'bg-secondary text-foreground hover:bg-accent hover:-translate-y-0.5'
                }`}
              >
                {f === 'photo' && <ImageIcon size={15} />}
                {f === 'video' && <Video size={15} />}
                {f === 'all' && t('সব', 'All')}
                {f === 'photo' && t('ছবি', 'Photos')}
                {f === 'video' && t('ভিডিও', 'Videos')}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-16 bg-secondary rounded-2xl">
              <ImageIcon size={48} className="text-muted-foreground mx-auto mb-4" />
              <p className="text-lg font-semibold text-foreground">
                {t('কোনো গ্যালারি আইটেম নেই', 'No gallery items')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filtered.map((item, idx) => (
                <div
                  key={item.id}
                  style={{ opacity: 0, animation: `page-fade-in 350ms ease ${Math.min(idx, 8) * 50}ms both` }}
                >
                  <GalleryCard item={item} onClick={() => openLightbox(idx)} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox — rendered via portal so position:fixed always works */}
      {lightbox && createPortal(
        <div
          className="fixed inset-0 bg-black/92 z-[9999] flex items-center justify-center p-4"
          style={{ animation: 'page-fade-in 200ms ease both' }}
          onClick={() => { setLightboxIndex(null); window.history.back(); }}
        >
          {/* Close */}
          <button
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/35 transition-all duration-200 hover:scale-110 z-10"
            onClick={e => { e.stopPropagation(); setLightboxIndex(null); window.history.back(); }}
          >
            <X size={20} />
          </button>

          {/* Counter */}
          {filtered.length > 1 && (
            <div className="absolute top-4 left-4 text-xs text-white/70 bg-black/40 px-3 py-1 rounded-full z-10">
              {(lightboxIndex ?? 0) + 1} / {filtered.length}
            </div>
          )}

          {/* Prev / Next */}
          {filtered.length > 1 && (
            <>
              <button
                className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/35 transition-all z-10"
                onClick={e => { e.stopPropagation(); goPrev(); }}
              >
                <ChevronLeft size={22} />
              </button>
              <button
                className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/35 transition-all z-10"
                onClick={e => { e.stopPropagation(); goNext(); }}
              >
                <ChevronRight size={22} />
              </button>
            </>
          )}

          <div
            onClick={e => e.stopPropagation()}
            className="flex flex-col items-center"
            style={{ maxWidth: 'min(56rem, 95vw)', maxHeight: '90dvh' }}
          >
            {lightbox.type === 'photo' ? (
              <img
                key={lightbox.id}
                src={lightbox.url}
                alt={t(lightbox.title_bn, lightbox.title_en)}
                className="rounded-xl object-contain"
                style={{ maxHeight: '80dvh', maxWidth: '100%', animation: 'page-fade-in 250ms ease both' }}
              />
            ) : (
              <div className="w-full rounded-xl overflow-hidden bg-black" style={{ aspectRatio: '16/9', minWidth: 'min(52rem, 90vw)' }}>
                <video
                  key={lightbox.id}
                  src={lightbox.url}
                  className="w-full h-full"
                  controls
                  autoPlay
                  preload="metadata"
                  playsInline
                />
              </div>
            )}
            <p
              className="text-white text-center mt-4 font-medium text-sm md:text-base"
              style={{ animation: 'page-fade-in 300ms ease 80ms both' }}
            >
              {t(lightbox.title_bn, lightbox.title_en)}
            </p>
          </div>
        </div>,
        document.body
      )}

      <Footer />
    </div>
  );
}
