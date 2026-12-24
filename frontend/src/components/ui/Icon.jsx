import { Camera, Headphones, Laptop, Package, Smartphone, Tablet, Tv, Watch } from 'lucide-react';

export const CATEGORY_ICONS = { smartphone: Smartphone, laptop: Laptop, tablet: Tablet, tv: Tv, headphones: Headphones, watch: Watch, camera: Camera, package: Package };
export function CategoryIcon({ name, ...props }) {
  const Glyph = CATEGORY_ICONS[name] ?? Package;
  return <Glyph aria-hidden {...props} />;
}
