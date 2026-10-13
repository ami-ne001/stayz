import type { Metadata } from 'next';
import { Outfit, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';

/* ── Fonts ─────────────────────────────────────────────────────────────────── */
const outfit = Outfit({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: '--font-body',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

/* ── Metadata ──────────────────────────────────────────────────────────────── */
export const metadata: Metadata = {
  title: {
    default: 'Stayz — Find Your Perfect Stay',
    template: '%s | Stayz',
  },
  description:
    'Curated stays for travelers who care about the details. Discover apartments, villas, and unique homes around the world.',
  keywords: ['accommodation', 'travel', 'vacation rental', 'stays', 'booking'],
  openGraph: {
    title: 'Stayz — Find Your Perfect Stay',
    description: 'Curated stays for travelers who care about the details.',
    type: 'website',
  },
};

/* ── Root Layout ───────────────────────────────────────────────────────────── */
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-[#1E1E1E]">
        <Providers>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
