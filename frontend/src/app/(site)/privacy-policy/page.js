import { TextPage } from '@/components/site/TextPage';
import { pageMeta } from '@/lib/seo';

export async function generateMetadata() {
  return pageMeta('privacy-policy', '/privacy-policy');
}
export default async function Page() {
  return TextPage({ slug: 'privacy-policy' });
}
