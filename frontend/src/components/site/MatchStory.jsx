'use client';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Check } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);
const CHECKS = [['Model', 'Pro and Pro+ are kept apart.'], ['RAM', '8 GB never meets 12 GB.'], ['Storage', '128 GB never meets 256 GB.'], ['Colour or model number', 'If we are not certain, a person checks.']];

/** Explains matching: as the visitor scrolls, each check passes and the beam comes level. */
export function MatchStory() {
  const ref = useRef(null);
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const line = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: ref.current, start: 'top 78%', end: 'top 22%', scrub: 0.6 } });
      line.fromTo('[data-beam]', { rotate: -9 }, { rotate: 0, duration: 4, svgOrigin: '160 40' }, 0);
      gsap.utils.toArray('[data-check]').forEach((el, i) => line.fromTo(el, { scale: 0 }, { scale: 1, duration: 0.5 }, i + 0.4));
    }, ref);
    return () => media.revert();
  }, []);
  return (
    <section ref={ref} className="page mt-24">
      <div className="grid items-center gap-10 rounded-lg bg-mist p-6 sm:p-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 className="text-3xl sm:text-4xl">Same name is not the same phone</h2>
          <p className="mt-4 max-w-md text-lg text-muted">Two listings are only joined when four things agree. Otherwise you would be comparing prices for different products.</p>
          <svg viewBox="0 0 320 120" className="mt-8 w-full max-w-sm" aria-hidden>
            <path d="m160 44 34 70h-68z" className="fill-marigold" />
            <g data-beam><path d="M22 40h276" className="stroke-leaf" strokeWidth="8" strokeLinecap="round" /><rect x="22" y="2" width="44" height="34" rx="5" className="fill-leaf-deep" /><rect x="254" y="2" width="44" height="34" rx="5" className="fill-leaf-deep" /></g>
          </svg>
        </div>
        <ul className="divide-y divide-line border-y border-line">
          {CHECKS.map(([name, text]) => (
            <li key={name} className="flex items-center gap-4 py-4">
              <span data-check className="grid size-9 shrink-0 place-items-center rounded-full bg-leaf text-white"><Check className="size-5" strokeWidth={3} aria-hidden /></span>
              <span><b className="block text-lg font-semibold leading-snug">{name}</b><span className="text-muted">{text}</span></span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
