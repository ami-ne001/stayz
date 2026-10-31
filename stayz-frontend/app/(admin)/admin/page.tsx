'use client';

import { useQuery } from '@tanstack/react-query';
import {
  Users,
  Home,
  CalendarCheck,
  Flag,
  UserCheck,
  UserX,
  DollarSign,
  Star,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';
import { adminApi, type AdminStats } from '@/lib/api';

// ── Stat Card ─────────────────────────────────────────────────────────────
function StatCard({
  label,
  value,
  icon: Icon,
  color = '#6E1E2A',
  sub,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  color?: string;
  sub?: string;
}) {
  return (
    <div className="bg-white border border-[#E8E4DE] rounded-xl p-5 flex items-start gap-4 shadow-sm hover:shadow-md transition-shadow">
      <div
        className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0"
        style={{ backgroundColor: `${color}14` }}
      >
        <Icon size={20} style={{ color }} />
      </div>
      <div className="min-w-0">
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#999]">
          {label}
        </p>
        <p
          className="text-[1.5rem] font-black tracking-tight text-[#1E1E1E] mt-0.5"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {value}
        </p>
        {sub && <p className="text-[11px] text-[#bbb] mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ── Breakdown Mini Row ──────────────────────────────────────────────────
function BreakdownRow({
  label,
  value,
  total,
  color,
}: {
  label: string;
  value: number;
  total: number;
  color: string;
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-[12px] text-[#777] w-28 shrink-0">{label}</span>
      <div className="flex-1 h-2 bg-[#F0EDE9] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-[12px] font-semibold text-[#555] w-12 text-right">
        {value}
      </span>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery<AdminStats>({
    queryKey: ['admin', 'stats'],
    queryFn: adminApi.getStats,
    refetchInterval: 30_000,
  });

  if (isLoading || !stats) {
    return (
      <div className="p-8">
        <div className="mb-8">
          <div className="h-8 w-48 skeleton-shimmer rounded-lg" />
          <div className="h-4 w-64 skeleton-shimmer rounded mt-2" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 skeleton-shimmer rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const revenueFormatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(stats.totalRevenue);

  return (
    <div className="p-8 max-w-[1400px]">
      {/* Header */}
      <div className="mb-8">
        <h1
          className="text-[1.8rem] font-black tracking-tight text-[#1E1E1E]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Dashboard
        </h1>
        <p className="text-[13px] text-[#999] mt-1">
          Platform overview and key metrics
        </p>
      </div>

      {/* ── Primary Stats ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Total Users"
          value={stats.totalUsers}
          icon={Users}
          color="#6E1E2A"
          sub={`${stats.activeUsers} active`}
        />
        <StatCard
          label="Accommodations"
          value={stats.totalAccommodations}
          icon={Home}
          color="#2563EB"
          sub={`${stats.publishedAccommodations} published`}
        />
        <StatCard
          label="Bookings"
          value={stats.totalBookings}
          icon={CalendarCheck}
          color="#059669"
          sub={`${stats.confirmedBookings} confirmed`}
        />
        <StatCard
          label="Open Reports"
          value={stats.openReports}
          icon={Flag}
          color={stats.openReports > 0 ? '#DC2626' : '#999'}
          sub={`${stats.totalReports} total`}
        />
      </div>

      {/* ── Secondary Stats ────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <StatCard label="Guests" value={stats.totalGuests} icon={UserCheck} color="#7C3AED" />
        <StatCard label="Hosts" value={stats.totalHosts} icon={TrendingUp} color="#E8A838" />
        <StatCard label="Revenue" value={revenueFormatted} icon={DollarSign} color="#059669" />
        <StatCard label="Reviews" value={stats.totalReviews} icon={Star} color="#F59E0B" />
      </div>

      {/* ── Breakdown Cards ────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Users */}
        <div className="bg-white border border-[#E8E4DE] rounded-xl p-6 shadow-sm">
          <h3
            className="text-[14px] font-bold text-[#1E1E1E] mb-4"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Users by Status
          </h3>
          <div className="space-y-3">
            <BreakdownRow label="Active" value={stats.activeUsers} total={stats.totalUsers} color="#059669" />
            <BreakdownRow label="Pending" value={stats.pendingVerificationUsers} total={stats.totalUsers} color="#E8A838" />
            <BreakdownRow label="Suspended" value={stats.suspendedUsers} total={stats.totalUsers} color="#DC2626" />
          </div>
        </div>

        {/* Accommodations */}
        <div className="bg-white border border-[#E8E4DE] rounded-xl p-6 shadow-sm">
          <h3
            className="text-[14px] font-bold text-[#1E1E1E] mb-4"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Accommodations by Status
          </h3>
          <div className="space-y-3">
            <BreakdownRow label="Published" value={stats.publishedAccommodations} total={stats.totalAccommodations} color="#059669" />
            <BreakdownRow label="Draft" value={stats.draftAccommodations} total={stats.totalAccommodations} color="#E8A838" />
            <BreakdownRow label="Suspended" value={stats.suspendedAccommodations} total={stats.totalAccommodations} color="#DC2626" />
          </div>
        </div>

        {/* Bookings */}
        <div className="bg-white border border-[#E8E4DE] rounded-xl p-6 shadow-sm">
          <h3
            className="text-[14px] font-bold text-[#1E1E1E] mb-4"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Bookings by Status
          </h3>
          <div className="space-y-3">
            <BreakdownRow label="Confirmed" value={stats.confirmedBookings} total={stats.totalBookings} color="#059669" />
            <BreakdownRow label="Pending" value={stats.pendingBookings} total={stats.totalBookings} color="#E8A838" />
            <BreakdownRow label="Cancelled" value={stats.cancelledBookings} total={stats.totalBookings} color="#DC2626" />
            <BreakdownRow label="Rejected" value={stats.rejectedBookings} total={stats.totalBookings} color="#999" />
          </div>
        </div>
      </div>

      {/* ── Alerts ────────────────────────────────────────────── */}
      {(stats.openReports > 0 || stats.suspendedUsers > 0) && (
        <div className="mt-8 bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-start gap-3">
          <AlertCircle size={20} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="text-[13px] text-amber-800">
            <p className="font-semibold mb-1">Attention needed</p>
            <ul className="space-y-0.5 list-disc list-inside text-[12px]">
              {stats.openReports > 0 && (
                <li>{stats.openReports} report{stats.openReports > 1 ? 's' : ''} waiting for review</li>
              )}
              {stats.suspendedUsers > 0 && (
                <li>{stats.suspendedUsers} user{stats.suspendedUsers > 1 ? 's' : ''} currently suspended</li>
              )}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

