'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Users,
  Home,
  CalendarCheck,
  Flag,
  UserCheck,
  DollarSign,
  Star,
  TrendingUp,
  AlertCircle,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { adminApi, type AdminStats } from '@/lib/api';

// ── Stat Card Component ───────────────────────────────────────────────────────
function StatCard({
  label,
  value,
  icon: Icon,
  accentColor = '#6E1E2A',
  bgAccent = 'bg-burgundy/10',
  sub,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  accentColor?: string;
  bgAccent?: string;
  sub?: string;
}) {
  return (
    <div className="bg-white border border-stone-200 rounded-2xl p-5 flex items-start gap-4 shadow-xs hover:shadow-md transition-shadow">
      <div
        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${bgAccent}`}
      >
        <Icon size={20} style={{ color: accentColor }} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
          {label}
        </p>
        <p className="text-2xl font-display font-black tracking-tight text-charcoal mt-0.5">
          {value}
        </p>
        {sub && <p className="text-xs text-stone-500 mt-1 truncate">{sub}</p>}
      </div>
    </div>
  );
}

// ── Breakdown Row Component ───────────────────────────────────────────────────
function BreakdownRow({
  label,
  value,
  total,
  colorClass,
}: {
  label: string;
  value: number;
  total: number;
  colorClass: string;
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-stone-600">{label}</span>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-stone-400">{pct}%</span>
          <span className="font-bold text-charcoal">{value}</span>
        </div>
      </div>
      <div className="h-2 w-full bg-stone-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ── Admin Dashboard Main Page ─────────────────────────────────────────────────
export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery<AdminStats>({
    queryKey: ['admin', 'stats'],
    queryFn: adminApi.getStats,
    refetchInterval: 30_000,
  });

  if (isLoading || !stats) {
    return (
      <div className="p-6 sm:p-8 space-y-8 max-w-[1400px]">
        <div>
          <div className="h-8 w-48 rounded-xl bg-stone-200 animate-pulse" />
          <div className="h-4 w-64 rounded-lg bg-stone-200 animate-pulse mt-2" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-stone-200 animate-pulse" />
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

  const activeUsersPct =
    stats.totalUsers > 0 ? Math.round((stats.activeUsers / stats.totalUsers) * 100) : 0;

  return (
    <div className="p-6 sm:p-8 space-y-8 max-w-[1400px]">
      {/* ── Page Header ─────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-black tracking-tight text-charcoal">
            Platform Overview
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Real-time platform metrics, user activity, inventory & booking volume
          </p>
        </div>
      </div>

      {/* ── Primary Stats Row ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Revenue"
          value={revenueFormatted}
          icon={DollarSign}
          accentColor="#6E1E2A"
          bgAccent="bg-burgundy/10"
          sub="Platform booking volume"
        />
        <StatCard
          label="Total Users"
          value={stats.totalUsers}
          icon={Users}
          accentColor="#059669"
          bgAccent="bg-emerald-50 text-emerald-700"
          sub={`${stats.activeUsers} active (${activeUsersPct}%)`}
        />
        <StatCard
          label="Accommodations"
          value={stats.totalAccommodations}
          icon={Home}
          accentColor="#D97706"
          bgAccent="bg-amber-50 text-amber-700"
          sub={`${stats.publishedAccommodations} published stays`}
        />
        <StatCard
          label="Total Bookings"
          value={stats.totalBookings}
          icon={CalendarCheck}
          accentColor="#2563EB"
          bgAccent="bg-blue-50 text-blue-700"
          sub={`${stats.confirmedBookings} confirmed bookings`}
        />
      </div>

      {/* ── Secondary Stats Row ───────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Registered Guests"
          value={stats.totalGuests}
          icon={UserCheck}
          accentColor="#6366F1"
          bgAccent="bg-indigo-50 text-indigo-700"
          sub="Traveler accounts"
        />
        <StatCard
          label="Property Hosts"
          value={stats.totalHosts}
          icon={TrendingUp}
          accentColor="#EA580C"
          bgAccent="bg-orange-50 text-orange-700"
          sub="Registered hosts"
        />
        <StatCard
          label="Guest Reviews"
          value={stats.totalReviews}
          icon={Star}
          accentColor="#E8A838"
          bgAccent="bg-amber-50 text-[#E8A838]"
          sub="Platform evaluations"
        />
        <StatCard
          label="Open Reports"
          value={stats.openReports}
          icon={Flag}
          accentColor={stats.openReports > 0 ? '#E11D48' : '#78716C'}
          bgAccent={stats.openReports > 0 ? 'bg-rose-50 text-rose-700' : 'bg-stone-100 text-stone-500'}
          sub={`${stats.totalReports} total reports`}
        />
      </div>

      {/* ── Breakdown Cards Grid ──────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 1. Users by Status */}
        <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <h3 className="text-sm font-display font-bold text-charcoal">Users by Status</h3>
            <span className="text-xs font-semibold text-stone-400">{stats.totalUsers} total</span>
          </div>
          <div className="space-y-3.5">
            <BreakdownRow
              label="Active"
              value={stats.activeUsers}
              total={stats.totalUsers}
              colorClass="bg-emerald-500"
            />
            <BreakdownRow
              label="Pending Verification"
              value={stats.pendingVerificationUsers}
              total={stats.totalUsers}
              colorClass="bg-amber-500"
            />
            <BreakdownRow
              label="Suspended"
              value={stats.suspendedUsers}
              total={stats.totalUsers}
              colorClass="bg-rose-500"
            />
          </div>
        </div>

        {/* 2. Accommodations by Status */}
        <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <h3 className="text-sm font-display font-bold text-charcoal">Accommodations</h3>
            <span className="text-xs font-semibold text-stone-400">{stats.totalAccommodations} total</span>
          </div>
          <div className="space-y-3.5">
            <BreakdownRow
              label="Published"
              value={stats.publishedAccommodations}
              total={stats.totalAccommodations}
              colorClass="bg-emerald-500"
            />
            <BreakdownRow
              label="Draft"
              value={stats.draftAccommodations}
              total={stats.totalAccommodations}
              colorClass="bg-amber-500"
            />
            <BreakdownRow
              label="Suspended"
              value={stats.suspendedAccommodations}
              total={stats.totalAccommodations}
              colorClass="bg-rose-500"
            />
          </div>
        </div>

        {/* 3. Bookings by Status */}
        <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <h3 className="text-sm font-display font-bold text-charcoal">Bookings</h3>
            <span className="text-xs font-semibold text-stone-400">{stats.totalBookings} total</span>
          </div>
          <div className="space-y-3.5">
            <BreakdownRow
              label="Confirmed"
              value={stats.confirmedBookings}
              total={stats.totalBookings}
              colorClass="bg-emerald-500"
            />
            <BreakdownRow
              label="Pending"
              value={stats.pendingBookings}
              total={stats.totalBookings}
              colorClass="bg-amber-500"
            />
            <BreakdownRow
              label="Cancelled"
              value={stats.cancelledBookings}
              total={stats.totalBookings}
              colorClass="bg-rose-500"
            />
            <BreakdownRow
              label="Rejected"
              value={stats.rejectedBookings}
              total={stats.totalBookings}
              colorClass="bg-stone-400"
            />
          </div>
        </div>
      </div>

      {/* ── Action Alerts Banner ──────────────────────────────────── */}
      {(stats.openReports > 0 || stats.suspendedUsers > 0) && (
        <div className="bg-amber-50/80 border border-amber-200/90 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5 text-amber-700" />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-950 font-display">Attention Required</p>
              <div className="text-xs text-amber-800 mt-0.5 space-y-0.5">
                {stats.openReports > 0 && (
                  <p>• {stats.openReports} community report{stats.openReports > 1 ? 's' : ''} awaiting moderation review</p>
                )}
                {stats.suspendedUsers > 0 && (
                  <p>• {stats.suspendedUsers} user account{stats.suspendedUsers > 1 ? 's' : ''} currently suspended</p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            {stats.openReports > 0 && (
              <Link
                href="/admin/reports"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-burgundy text-white text-xs font-semibold shadow-xs hover:bg-burgundy/90 transition-colors"
              >
                <span>Review Reports</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
            {stats.suspendedUsers > 0 && (
              <Link
                href="/admin/users"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-charcoal text-xs font-semibold transition-colors"
              >
                <span>Manage Users</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
