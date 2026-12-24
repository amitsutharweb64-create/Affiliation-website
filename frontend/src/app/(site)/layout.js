import { MotionRoot } from '@/components/site/MotionRoot';
import { CompareTray } from '@/components/site/CompareTray';
import { Footer } from '@/components/site/Footer';
import { Header } from '@/components/site/Header';
import { getNavigation } from '@/lib/api';

export default async function SiteLayout({ children }) {
  const categories = (await getNavigation().catch(() => null)) ?? [];
  return (
    <MotionRoot>
      <Header categories={categories} />
      <main id="main" tabIndex={-1} className="min-h-[60vh] outline-none">{children}</main>
      <Footer categories={categories} />
      <CompareTray />
    </MotionRoot>
  );
}
