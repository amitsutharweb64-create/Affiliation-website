import { TextPage } from '@/components/site/TextPage';
import { pageMeta } from '@/lib/seo';

export async function generateMetadata() {
  return pageMeta('affiliate-disclosure', '/affiliate-disclosure');
}
export default async function Page() {
  return TextPage({ slug: 'affiliate-disclosure' });
}
