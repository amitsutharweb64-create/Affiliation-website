'use client';
import { useState } from 'react';
import { A11y, Keyboard, Thumbs, Zoom } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Expand } from 'lucide-react';
import { Dialog } from '../ui/Dialog';
import { ProductImage } from './ProductImage';
import 'swiper/css';
import 'swiper/css/zoom';

/** Moving the pointer over the image zooms into that point. A tap opens the large view with pinch zoom. */
export function Gallery({ images, name }) {
  const [thumbs, setThumbs] = useState(null);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const aim = (e) => {
    if (e.pointerType !== 'mouse') return;
    const box = e.currentTarget;
    box.style.setProperty('--x', `${(e.nativeEvent.offsetX / box.clientWidth) * 100}%`);
    box.style.setProperty('--y', `${(e.nativeEvent.offsetY / box.clientHeight) * 100}%`);
  };
  if (!images.length) return <div className="aspect-square rounded-lg border border-line"><ProductImage name={name} /></div>;
  return (
    <div className="min-w-0">
      <Swiper modules={[Thumbs, Keyboard, A11y]} thumbs={{ swiper: thumbs && !thumbs.destroyed ? thumbs : null }} keyboard={{ enabled: true }} onSlideChange={(s) => setAt(s.activeIndex)} className="rounded-lg border border-line">
        {images.map((image, i) => (
          <SwiperSlide key={image.url}>
            <button type="button" onClick={() => setOpen(true)} onPointerMove={aim} aria-label={`Open image ${i + 1} of ${images.length}`} className="group/zoom relative block aspect-square w-full cursor-zoom-in overflow-hidden bg-white p-8">
              <ProductImage image={image} name={name} priority={i === 0} sizes="(min-width: 1024px) 40rem, 100vw" className="pointer-events-none origin-[var(--x,50%)_var(--y,50%)] transition-transform duration-300 ease-settle [@media(hover:hover)]:group-hover/zoom:scale-[1.9]" />
              <span className="pointer-events-none absolute bottom-3 end-3 grid size-11 place-items-center rounded-full border border-line bg-white transition-opacity group-hover/zoom:opacity-0"><Expand className="size-5" aria-hidden /></span>
            </button>
          </SwiperSlide>
        ))}
      </Swiper>
      {images.length > 1 && (
        <Swiper modules={[Thumbs, A11y]} onSwiper={setThumbs} slidesPerView="auto" spaceBetween={10} watchSlidesProgress className="!mt-3">
          {images.map((image, i) => <SwiperSlide key={image.url} className="!w-19"><span className={`block aspect-square cursor-pointer overflow-hidden rounded-md border-2 bg-white p-1.5 transition-colors ${i === at ? 'border-leaf' : 'border-line hover:border-leaf/50'}`}><ProductImage image={image} name={`${name}, image ${i + 1}`} sizes="76px" /></span></SwiperSlide>)}
        </Swiper>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title={name} className="!w-[min(64rem,96vw)]">
        <Swiper modules={[Zoom, Keyboard, A11y]} zoom={{ maxRatio: 3 }} keyboard={{ enabled: true }} initialSlide={at}>
          {images.map((image) => <SwiperSlide key={image.url} zoom><div className="swiper-zoom-container h-[72dvh]"><ProductImage image={image} name={name} sizes="90vw" /></div></SwiperSlide>)}
        </Swiper>
      </Dialog>
    </div>
  );
}
