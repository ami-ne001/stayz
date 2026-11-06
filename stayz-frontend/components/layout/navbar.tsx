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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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

// ── Auth / User controls (right side) ─────────────────────────────────────────
function UserMenu() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, isHydrated, isHost, logout } = useAuth();

  // Route-based hosting mode detection
  const isHostMode = pathname.startsWith('/host');

  // Compute initials for the avatar fallback
  const initials = user
    ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase()
    : 'U';

  // Render a skeleton placeholder during rehydration to prevent hydration flicker
  if (!isHydrated) {
    return (
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-[#EDE9E4] animate-pulse" />
      </div>
    );
  }

  // Case 1: Unauthenticated
  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-2 flex-shrink-0">
        <Link
          href="/login"
          className="text-[13px] font-semibold text-[#1E1E1E] px-3 py-2 rounded-md hover:bg-[#F5F4F2] transition-colors"
        >
          Sign in
        </Link>
        <Link
          href="/register"
          className="text-[13px] font-semibold bg-[#6E1E2A] text-white px-3.5 py-2 rounded-md hover:bg-[#581822] transition-colors shadow-xs"
        >
          Register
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
            {user?.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user?.firstName} />}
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
                onClick={() => router.push(`/users/${user?.id}`)}
              >
                Public Profile
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer text-sm"
                onClick={() => router.push('/profile')}
              >
                Account Settings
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
                onClick={() => router.push(`/users/${user?.id}`)}
              >
                Public Profile
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer text-sm"
                onClick={() => router.push('/profile')}
              >
                Account Settings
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

  // Hide SearchBar on non-explore pages to reduce visual clutter
  const showSearchBar = pathname === '/' || pathname === '/search';

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E8E4DE]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Left: Brand */}
          <StayzLogo />

          {/* Center: Search pill */}
          <div className="flex-1 max-w-xl mx-auto hidden md:flex justify-center">
            {showSearchBar ? (
              <Suspense
                fallback={
                  <div className="h-10 w-full max-w-md bg-[#EDE9E4] rounded-full animate-pulse" />
                }
              >
                <SearchBar />
              </Suspense>
            ) : null}
          </div>

          {/* Right: Auth controls */}
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
