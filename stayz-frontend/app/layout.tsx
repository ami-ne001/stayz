import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/providers';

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
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-white text-[#1E1E1E]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
