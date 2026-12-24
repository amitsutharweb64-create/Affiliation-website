'use client';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Staggers a grid's items as they scroll in. Items are visible in the page's HTML and are only hidden
 * by script when they are still below the screen, so search engines and slow devices always see them.
 */
export function Reveal({ children, className = '', as: Tag = 'div' }) {
  const ref = useRef(null);
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const items = [...ref.current.children].filter((el) => el.getBoundingClientRect().top > window.innerHeight);
      if (!items.length) return;
      gsap.set(items, { opacity: 0, y: 26 });
      ScrollTrigger.batch(items, { start: 'top 94%', once: true, onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out', stagger: 0.06, clearProps: 'transform,opacity' }) });
    }, ref);
    return () => media.revert();
  }, []);
  return <Tag ref={ref} className={className}>{children}</Tag>;
}
