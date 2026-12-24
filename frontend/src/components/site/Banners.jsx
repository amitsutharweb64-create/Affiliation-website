'use client';
import Image from 'next/image';
import { A11y, Autoplay, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { useReducedMotion } from 'framer-motion';
import { Button } from '../ui/Button';
import 'swiper/css';
import 'swiper/css/pagination';

export function Banners({ banners }) {
  const still = useReducedMotion();
  return (
    <section aria-label="Announcements" className="page mt-10">
      <Swiper modules={[Pagination, A11y, Autoplay]} spaceBetween={16} loop={banners.length > 1} pagination={{ clickable: true }} autoplay={still || banners.length < 2 ? false : { delay: 6500, pauseOnMouseEnter: true }} className="rounded-lg [--swiper-pagination-color:var(--color-leaf)]">
        {banners.map((b) => (
          <SwiperSlide key={b._id} className="!h-auto">
            <div className="grid h-full items-center gap-6 bg-marigold-soft p-6 pb-10 sm:grid-cols-[1.2fr_1fr] sm:p-10">
              <div><h2 className="text-2xl sm:text-3xl">{b.title}</h2>{b.text && <p className="mt-2 max-w-md text-lg">{b.text}</p>}<Button href={b.linkUrl} className="mt-5">{b.linkLabel}</Button></div>
              {b.image && <div className="relative aspect-[2/1] overflow-hidden rounded-md"><Image src={b.image.url} alt={b.image.alt || ''} fill sizes="(min-width: 640px) 40vw, 90vw" className="object-cover" /></div>}
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
