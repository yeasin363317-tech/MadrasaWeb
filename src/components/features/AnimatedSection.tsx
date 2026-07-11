/**
 * AnimatedSection — scroll-triggered fade-up animation.
 * Clears willChange after animation completes to free GPU compositor layer.
 */
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { memo, type ReactNode, type CSSProperties } from 'react';

interface AnimatedSectionProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  delay?: number;
  as?: keyof JSX.IntrinsicElements;
}

const AnimatedSection = memo(function AnimatedSection({
  children,
  className = '',
  style,
  delay = 0,
  as: Tag = 'div',
}: AnimatedSectionProps) {
  const { ref, visible } = useScrollReveal();

  return (
    <Tag
      ref={ref}
      className={className}
      style={{
        ...style,
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(22px)',
        transition: `opacity 380ms ease ${delay}ms, transform 380ms ease ${delay}ms`,
        // willChange only active before animation; cleared after to release GPU layer
        willChange: visible ? 'auto' : 'opacity, transform',
      }}
    >
      {children}
    </Tag>
  );
});

export default AnimatedSection;
