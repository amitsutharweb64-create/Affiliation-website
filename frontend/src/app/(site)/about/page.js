import { TextPage } from '@/components/site/TextPage';
import { pageMeta } from '@/lib/seo';

export async function generateMetadata() {
  return pageMeta('about', '/about');
}
export default async function Page() {
  return TextPage({ slug: 'about' });
}
