import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { AdminRedirectGuard } from '@/components/auth/admin-redirect-guard';

// All main app pages (home, search, property detail, bookings, host…)
// get the standard Navbar + Footer chrome.
// The AdminRedirectGuard ensures an admin is never exposed to guest/host pages.
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminRedirectGuard>
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </AdminRedirectGuard>
  );
}
