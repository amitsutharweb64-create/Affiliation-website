'use client';
import { Carousel } from './Carousel';
import { DealCard } from './DealCard';
import { ProductCard } from './ProductCard';

export const ProductShelf = ({ products, ...props }) => <Carousel items={products} render={(p) => <ProductCard product={p} />} {...props} />;
export const DealShelf = ({ deals, action }) => <Carousel title="Deals running now" action={action} items={deals} width="!w-[78%] sm:!w-[44%] lg:!w-[31.5%]" render={(d) => <DealCard deal={d} />} />;
