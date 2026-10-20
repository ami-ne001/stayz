'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { SearchBar } from '@/components/search/search-bar';
import { NotificationBell } from '@/components/notifications/notification-bell';

// ── Stayz wordmark logo ───────────────────────────────────────────────────────
function StayzLogo() {
  return (
    <Link
      href="/"
      onClick={() => {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('reset-search-bar'));
        }
      }}
      className="flex items-center gap-2 flex-shrink-0"
    >
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none" className="shrink-0">
        <rect x="1" y="1" width="28" height="28" rx="5" stroke="#1E1E1E" strokeWidth="1.5" />
        <path
          d="M10 29V16C10 12.134 12.239 9 15 9C15 9 20 12.134 20 16V29"
          stroke="#E8A838"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <span
        className="text-[1.15rem] font-black tracking-[-0.04em] text-[#1E1E1E]"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        stayz
      </span>
    </Link>
  );
}

// ── Host navigation links (Hosting mode) ──────────────────────────────────────
function HostNavLinks({ pathname }: { pathname: string }) {
  const isListings =
    pathname === '/host/dashboard' || (pathname.startsWith('/host') && !pathname.startsWith('/host/new'));
  const isCreate = pathname.startsWith('/host/new');

  return (
    <div className="flex-1 flex justify-center items-center gap-1">
      <Link
        href="/host/dashboard"
        className={`px-3 py-1.5 rounded-md text-[13px] font-semibold text-[#1E1E1E] hover:bg-[#F5F4F2] transition-colors ${
          isListings ? 'underline underline-offset-6 decoration-2 decoration-[#1E1E1E]' : ''
        }`}
      >
        Listings
      </Link>
      <Link
        href="/host/new"
        className={`px-3 py-1.5 rounded-md text-[13px] font-semibold text-[#1E1E1E] hover:bg-[#F5F4F2] transition-colors ${
          isCreate ? 'underline underline-offset-6 decoration-2 decoration-[#1E1E1E]' : ''
        }`}
      >
        Create Listing
      </Link>
    </div>
  );
}

// ── Nav actions ───────────────────────────────────────────────────────────────
function NavActions({ isHostMode }: { isHostMode: boolean }) {
  const { user, isAuthenticated, isHost, logout, isHydrated } = useAuth();
  const router = useRouter();

  if (!isHydrated) {
    return <div className="w-24 h-8 flex-shrink-0" />;
  }

  const initials = user
    ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || 'U'
    : '?';

  // Case 1: Non-auth guests
  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-3 flex-shrink-0">
        <Link
          href="/login?redirect=/profile"
          className="text-[13px] font-semibold text-[#1E1E1E] px-2.5 py-1.5 rounded-md hover:bg-[#F5F4F2] transition-colors hidden sm:block"
        >
          Become a Host
        </Link>
        <Link
          href="/login"
          className="text-[13px] font-semibold px-4 py-1.5 rounded-md border-[1.5px] border-[#1E1E1E] bg-[#1E1E1E] text-white hover:bg-[#383838] hover:border-[#383838] transition-colors"
        >
          Sign in
        </Link>
      </div>
    );
  }

  // Case 2, 3, 4: Authenticated user
  return (
    <div className="flex items-center gap-3 flex-shrink-0">
      {isHostMode ? (
        // Case 4: In hosting mode
        <Link
          href="/"
          className="text-[13px] font-semibold text-[#1E1E1E] px-2.5 py-1.5 rounded-md hover:bg-[#F5F4F2] transition-colors hidden sm:block"
        >
          Switch to traveling
        </Link>
      ) : isHost ? (
        // Case 3: Auth host in travel mode
        <Link
          href="/host/dashboard"
          className="text-[13px] font-semibold text-[#1E1E1E] px-2.5 py-1.5 rounded-md hover:bg-[#F5F4F2] transition-colors hidden sm:block"
        >
          Switch to hosting
        </Link>
      ) : (
        // Case 2: Auth guest (not host)
        <Link
          href="/profile"
          className="text-[13px] font-semibold text-[#1E1E1E] px-2.5 py-1.5 rounded-md hover:bg-[#F5F4F2] transition-colors hidden sm:block"
        >
          Become a Host
        </Link>
      )}

      <NotificationBell />

      <DropdownMenu>
        <DropdownMenuTrigger
          className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6E1E2A] focus-visible:ring-offset-2"
        >
          <Avatar className="w-8 h-8 cursor-pointer">
            <AvatarFallback className="bg-[#6E1E2A] text-white text-[11px] font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-52">
          {/* User info */}
          <div className="px-3 py-2 border-b border-border mb-1">
            <p className="text-[13px] font-semibold">{user?.firstName} {user?.lastName}</p>
            <p className="text-[11px] text-muted-foreground truncate">{user?.email}</p>
          </div>

          {isHostMode ? (
            <>
              <DropdownMenuItem
                className="cursor-pointer text-sm"
                onClick={() => router.push('/host/dashboard')}
              >
                Listings Dashboard
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer text-sm"
                onClick={() => router.push('/host/new')}
              >
                Create Listing
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer text-sm"
                onClick={() => router.push('/profile')}
              >
                Profile
              </DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuItem
                className="cursor-pointer text-sm"
                onClick={() => router.push('/wishlists')}
              >
                Wishlists
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer text-sm"
                onClick={() => router.push('/bookings')}
              >
                My Bookings
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer text-sm"
                onClick={() => router.push('/profile')}
              >
                Profile
              </DropdownMenuItem>
            </>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem
            variant="destructive"
            className="cursor-pointer text-sm"
            onClick={() => logout()}
          >
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

// ── Main Navbar ───────────────────────────────────────────────────────────────
export function Navbar() {
  const pathname = usePathname();
  const isHostMode = pathname.startsWith('/host');
  const showSearchBar = pathname === '/' || pathname.startsWith('/search');

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-[#EBEBEB]">
      <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center gap-6">
        <StayzLogo />
        {isHostMode ? (
          <HostNavLinks pathname={pathname} />
        ) : showSearchBar ? (
          <Suspense fallback={<div className="flex-1 max-w-[620px]" />}>
            <SearchBar />
          </Suspense>
        ) : (
          <div className="flex-1" />
        )}
        <NavActions isHostMode={isHostMode} />
      </div>
    </header>
  );
}
