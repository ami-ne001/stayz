// Auth group layout — strips the global Navbar/Footer so auth pages
// have a clean, centered, distraction-free experience.
// The root layout still provides Providers (QueryClient, Toaster).

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
