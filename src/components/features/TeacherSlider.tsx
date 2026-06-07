import { useEffect, useRef, useState, useCallback } from 'react';
import { ChevronLeft, ChevronRight, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Teacher } from '@/types';

interface TeacherSliderProps {
  teachers: Teacher[];
}

export default function TeacherSlider({ teachers }: TeacherSliderProps) {
  const { t } = useLanguage();
  const [current, setCurrent] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const autoPlayRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const touchStartX = useRef<number | null>(null);

  const count = teachers.length;

  // How many visible at once based on count
  const visibleCount = count >= 4 ? 4 : count >= 3 ? 3 : count >= 2 ? 2 : 1;

  const maxIndex = Math.max(0, count - visibleCount);

  const goTo = useCallback((index: number) => {
    if (isTransitioning || count === 0) return;
    setIsTransitioning(true);
    setCurrent(Math.min(Math.max(index, 0), maxIndex));
    setTimeout(() => setIsTransitioning(false), 400);
  }, [isTransitioning, count, maxIndex]);

  const next = useCallback(() => {
    const nextIdx = current >= maxIndex ? 0 : current + 1;
    goTo(nextIdx);
  }, [goTo, current, maxIndex]);

  const prev = useCallback(() => {
    const prevIdx = current <= 0 ? maxIndex : current - 1;
    goTo(prevIdx);
  }, [goTo, current, maxIndex]);

  useEffect(() => {
    if (count <= visibleCount) return;
    autoPlayRef.current = setInterval(next, 3500);
    return () => { if (autoPlayRef.current) clearInterval(autoPlayRef.current); };
  }, [next, count, visibleCount]);

  const resetAutoPlay = useCallback(() => {
    if (autoPlayRef.current) clearInterval(autoPlayRef.current);
    if (count > visibleCount) autoPlayRef.current = setInterval(next, 3500);
  }, [next, count, visibleCount]);

  const handlePrev = () => { prev(); resetAutoPlay(); };
  const handleNext = () => { next(); resetAutoPlay(); };

  const onTouchStart = (e: React.TouchEvent) => { touchStartX.current = e.touches[0].clientX; };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) { diff > 0 ? handleNext() : handlePrev(); }
    touchStartX.current = null;
  };

  if (count === 0) return null;

  // Calculate transform percent per card
  const cardWidthPct = 100 / visibleCount;
  const translateX = -(current * cardWidthPct);

  return (
    <div
      className="relative"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="overflow-hidden">
        <div
          className="flex transition-transform duration-500 ease-in-out"
          style={{ transform: `translateX(${translateX}%)` }}
        >
          {teachers.map(teacher => (
            <div
              key={teacher.id}
              className="shrink-0 px-2"
              style={{ width: `${cardWidthPct}%` }}
            >
              <Link
                to={`/teachers/${teacher.id}`}
                className="card-base p-5 flex flex-col items-center text-center group block hover:shadow-md transition-shadow duration-200"
              >
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden bg-accent mb-3 ring-4 ring-border group-hover:ring-primary transition-all duration-200 shrink-0">
                  {teacher.photo ? (
                    <img src={teacher.photo} alt={teacher.name_bn} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-secondary">
                      <User size={30} className="text-muted-foreground" />
                    </div>
                  )}
                </div>
                <h3 className="text-sm font-bold text-foreground leading-tight mb-1 line-clamp-2">
                  {t(teacher.name_bn, teacher.name_en)}
                </h3>
                {(teacher.designation_bn || teacher.designation_en) && (
                  <p className="text-xs font-semibold text-primary mb-0.5 line-clamp-1">
                    {t(teacher.designation_bn, teacher.designation_en)}
                  </p>
                )}
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {t(teacher.qualification_bn, teacher.qualification_en)}
                </p>
              </Link>
            </div>
          ))}
        </div>
      </div>

      {/* Arrows */}
      {count > visibleCount && (
        <>
          <button
            onClick={handlePrev}
            className="absolute -left-4 top-1/2 -translate-y-1/2 z-10 w-9 h-9 bg-white hover:bg-secondary border border-border rounded-full flex items-center justify-center shadow transition-all hover:scale-105"
            aria-label="Previous teacher"
          >
            <ChevronLeft size={18} className="text-foreground" />
          </button>
          <button
            onClick={handleNext}
            className="absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-9 h-9 bg-white hover:bg-secondary border border-border rounded-full flex items-center justify-center shadow transition-all hover:scale-105"
            aria-label="Next teacher"
          >
            <ChevronRight size={18} className="text-foreground" />
          </button>
        </>
      )}

      {/* Dots */}
      {count > visibleCount && (
        <div className="flex justify-center gap-1.5 mt-4">
          {Array.from({ length: maxIndex + 1 }).map((_, i) => (
            <button
              key={i}
              onClick={() => { goTo(i); resetAutoPlay(); }}
              className={`rounded-full transition-all duration-300 ${
                i === current ? 'bg-primary w-5 h-2' : 'bg-border hover:bg-primary/40 w-2 h-2'
              }`}
              aria-label={`Go to group ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
