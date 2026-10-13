import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';

// All main app pages (home, search, property detail, bookings, host…)
// get the standard Navbar + Footer chrome.
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
