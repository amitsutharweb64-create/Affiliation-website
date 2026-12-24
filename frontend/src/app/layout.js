import { Anek_Latin } from 'next/font/google';
import { SITE } from '@/lib/site';
import './globals.css';

const anek = Anek_Latin({ subsets: ['latin', 'latin-ext'], axes: ['wdth'], variable: '--font-anek', display: 'swap' });

export const metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name}: compare Amazon and Flipkart prices`, template: `%s | ${SITE.name}` },
  applicationName: SITE.name
};
export const viewport = { themeColor: '#084a3c', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en-IN" className={anek.variable} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
