'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { useAuth } from '@/hooks';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

// ── Stayz wordmark logo ───────────────────────────────────────────────────────
function StayzLogo() {
  return (
    <Link href="/" className="flex items-center gap-2 flex-shrink-0">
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

// ── Search pill ───────────────────────────────────────────────────────────────
function SearchPill() {
  return (
    <div className="flex-1 flex justify-center">
      <Link
        href="/search"
        className="flex items-stretch max-w-[520px] w-full border border-[#E0DBD4] rounded-lg bg-white shadow-sm overflow-hidden hover:shadow-md transition-shadow"
      >
        <div className="px-4 py-2 border-r border-[#E0DBD4] hover:bg-[#FAFAF9] transition-colors">
          <div className="text-[9px] font-bold tracking-[0.12em] uppercase text-[#999]">Where</div>
          <div className="text-[13px] font-semibold text-[#1E1E1E] mt-0.5">Anywhere</div>
        </div>
        <div className="px-4 py-2 border-r border-[#E0DBD4] hover:bg-[#FAFAF9] transition-colors hidden sm:block">
          <div className="text-[9px] font-bold tracking-[0.12em] uppercase text-[#999]">When</div>
          <div className="text-[13px] font-semibold text-[#1E1E1E] mt-0.5">Any week</div>
        </div>
        <div className="flex-1 px-4 py-2 hover:bg-[#FAFAF9] transition-colors">
          <div className="text-[9px] font-bold tracking-[0.12em] uppercase text-[#999]">Guests</div>
          <div className="text-[13px] font-semibold text-[#999] mt-0.5">Add guests</div>
        </div>
        <div className="flex items-center pr-1.5 pl-1">
          <div className="bg-[#6E1E2A] text-white w-9 h-9 rounded-md flex items-center justify-center shrink-0 hover:bg-[#5a1822] transition-colors">
            <Search size={14} strokeWidth={2.5} />
          </div>
        </div>
      </Link>
    </div>
  );
}

// ── Nav actions ───────────────────────────────────────────────────────────────
function NavActions() {
  const { user, isAuthenticated, isHost, logout } = useAuth();
  const router = useRouter();

  const initials = user
    ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase()
    : '?';

  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-3 flex-shrink-0">
        <Link
          href="/become-host"
          className="text-[13px] font-semibold text-[#1E1E1E] px-2.5 py-1.5 rounded-md hover:bg-[#F5F4F2] transition-colors hidden sm:block"
        >
          Become a Host
        </Link>
        <Link
          href="/login"
          className="text-[13px] font-semibold px-4 py-1.5 rounded-md border-[1.5px] border-[#1E1E1E] bg-[#1E1E1E] text-white hover:bg-white hover:text-[#1E1E1E] transition-all"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 flex-shrink-0">
      {isHost ? (
        <Link
          href="/host/dashboard"
          className="text-[13px] font-semibold text-[#1E1E1E] px-2.5 py-1.5 rounded-md hover:bg-[#F5F4F2] transition-colors hidden sm:block"
        >
          My Listings
        </Link>
      ) : (
        <Link
          href="/become-host"
          className="text-[13px] font-semibold text-[#1E1E1E] px-2.5 py-1.5 rounded-md hover:bg-[#F5F4F2] transition-colors hidden sm:block"
        >
          Become a Host
        </Link>
      )}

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

        <DropdownMenuContent align="end" className="w-48">
          {/* User info — non-interactive */}
          <div className="px-3 py-2 border-b border-border mb-1">
            <p className="text-[13px] font-semibold">{user?.firstName} {user?.lastName}</p>
            <p className="text-[11px] text-muted-foreground truncate">{user?.email}</p>
          </div>

          <DropdownMenuItem
            className="cursor-pointer text-sm"
            onClick={() => router.push('/profile')}
          >
            Profile
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer text-sm"
            onClick={() => router.push('/bookings')}
          >
            My Bookings
          </DropdownMenuItem>
          {isHost && (
            <DropdownMenuItem
              className="cursor-pointer text-sm"
              onClick={() => router.push('/host/dashboard')}
            >
              Host Dashboard
            </DropdownMenuItem>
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
  const showSearch = !pathname.startsWith('/search');

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-[#EBEBEB]">
      <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center gap-6">
        <StayzLogo />
        {showSearch && <SearchPill />}
        <NavActions />
      </div>
    </header>
  );
}
