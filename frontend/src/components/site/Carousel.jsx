'use client';
import { useId } from 'react';
import { A11y, FreeMode, Keyboard, Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/free-mode';

const button = 'grid size-11 place-items-center rounded-full border border-line bg-white transition-[border-color,color,opacity,transform] hover:border-leaf hover:text-leaf active:scale-90 [&.swiper-button-disabled]:pointer-events-none [&.swiper-button-disabled]:opacity-35 [&.swiper-button-lock]:hidden';

/** `width` sets the slide size in CSS, so nothing shifts while the script loads. It needs "!" because Swiper's stylesheet sets its own. */
export function Carousel({ title, action, items, render, width = '!w-[46%] sm:!w-[31%] lg:!w-[23.2%]', label }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <div className="swiper-wrap">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="text-2xl sm:text-3xl">{title}</h2>
        <div className="flex shrink-0 items-center gap-2">
          {action}
          <button type="button" id={`prev${id}`} className={`${button} max-sm:hidden`} aria-label={`Previous in ${label ?? title}`}><ChevronLeft className="size-5" /></button>
          <button type="button" id={`next${id}`} className={`${button} max-sm:hidden`} aria-label={`Next in ${label ?? title}`}><ChevronRight className="size-5" /></button>
        </div>
      </div>
      <Swiper modules={[Navigation, FreeMode, Keyboard, A11y]} slidesPerView="auto" spaceBetween={16} freeMode={{ enabled: true, sticky: true }} keyboard={{ enabled: true }} watchOverflow navigation={{ prevEl: `#prev${id}`, nextEl: `#next${id}` }}>
        {items.map((item, i) => <SwiperSlide key={item.id ?? item._id ?? item.slug ?? i} className={`!h-auto ${width}`}>{render(item, i)}</SwiperSlide>)}
      </Swiper>
    </div>
  );
}
