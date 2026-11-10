'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  UserX,
  Archive,
  Mail,
  Phone,
  Shield,
  Home,
  User,
  ExternalLink,
  RotateCcw,
  AlertTriangle,
  X,
  Calendar,
} from 'lucide-react';
import { adminApi, type AdminUser, type AdminUsersPage } from '@/lib/api';

// ── Status Config ─────────────────────────────────────────────────────────────
interface StatusConfig {
  label: string;
  dotColor: string;
  bg: string;
  text: string;
  border: string;
}

const statusConfigs: Record<string, StatusConfig> = {
  ACTIVE: {
    label: 'Active',
    dotColor: 'bg-emerald-500',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
  },
  PENDING_VERIFICATION: {
    label: 'Pending',
    dotColor: 'bg-amber-500',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
  },
  SUSPENDED: {
    label: 'Suspended',
    dotColor: 'bg-rose-500',
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-200',
  },
  ARCHIVED: {
    label: 'Archived',
    dotColor: 'bg-stone-400',
    bg: 'bg-stone-100',
    text: 'text-stone-600',
    border: 'border-stone-200',
  },
};

const roleConfigs: Record<string, { label: string; icon: typeof User; bg: string; text: string; border: string }> = {
  GUEST: {
    label: 'Guest',
    icon: User,
    bg: 'bg-blue-50',
    text: 'text-blue-800',
    border: 'border-blue-200',
  },
  HOST: {
    label: 'Host',
    icon: Home,
    bg: 'bg-amber-50',
    text: 'text-amber-900',
    border: 'border-amber-200',
  },
  ADMIN: {
    label: 'Admin',
    icon: Shield,
    bg: 'bg-burgundy/10',
    text: 'text-burgundy',
    border: 'border-burgundy/20',
  },
};

// ── Confirmation Modal (Matches Stayz Modal Standards) ────────────────────────
function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  destructive,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
      <div className="absolute inset-0" onClick={onCancel} />

      <div
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 z-10 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5 mb-4">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
              destructive ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-700'
            }`}
          >
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3
              className="text-base font-display font-bold text-charcoal leading-snug"
            >
              {title}
            </h3>
            <p className="text-xs text-stone-500 mt-1 leading-relaxed">{description}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 justify-end pt-3 border-t border-stone-100">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-5 py-2 rounded-xl text-xs font-semibold text-white shadow-xs transition-all cursor-pointer ${
              destructive
                ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-200'
                : 'bg-burgundy hover:bg-burgundy/90 shadow-[2px_2px_0_#E8A838]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Admin Users Page Component ────────────────────────────────────────────────
export default function AdminUsersPage() {
  const queryClient = useQueryClient();

  // Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const size = 10;

  // Confirmation dialog state
  const [dialog, setDialog] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => void;
  } | null>(null);

  // ── Query ───────────────────────────────────────────────────────────────────
  const { data, isLoading } = useQuery<AdminUsersPage>({
    queryKey: ['admin', 'users', { search, role: roleFilter, status: statusFilter, page, size }],
    queryFn: () =>
      adminApi.getUsers({
        search: search.trim() || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
        page,
        size,
      }),
  });

  // ── Status Change Mutation ──────────────────────────────────────────────────
  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      adminApi.updateUserStatus(id, status),
    onSuccess: (_, { status }) => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success(`User status updated to ${status}`);
      setDialog(null);
    },
    onError: () => {
      toast.error('Failed to update user status');
      setDialog(null);
    },
  });

  // ── Action Helper ───────────────────────────────────────────────────────────
  const confirmStatusChange = (user: AdminUser, newStatus: string) => {
    const actionLabels: Record<string, string> = {
      ACTIVE: 'Activate Account',
      SUSPENDED: 'Suspend Account',
      ARCHIVED: 'Archive Account',
    };

    setDialog({
      title: `${actionLabels[newStatus]} for ${user.firstName} ${user.lastName}?`,
      description: `This will update the account status to ${newStatus}. ${
        newStatus === 'SUSPENDED'
          ? 'The user will immediately be logged out and cannot sign in until reactivated.'
          : newStatus === 'ARCHIVED'
          ? 'Archived accounts are deactivated permanently unless restored.'
          : 'The user will regain full access to their Stayz profile and reservations.'
      }`,
      confirmLabel: actionLabels[newStatus],
      destructive: newStatus === 'SUSPENDED' || newStatus === 'ARCHIVED',
      onConfirm: () => statusMutation.mutate({ id: user.id, status: newStatus }),
    });
  };

  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

  const hasActiveFilters = Boolean(search || roleFilter || statusFilter);

  const handleResetFilters = () => {
    setSearch('');
    setRoleFilter('');
    setStatusFilter('');
    setPage(0);
  };

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-[1400px]">
      {/* ── Page Header ─────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-black tracking-tight text-charcoal">
            Users Management
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Browse, inspect, and moderate all traveler, host, and admin accounts
          </p>
        </div>
      </div>

      {/* ── Filter & Search Toolbar ──────────────────────────────── */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="Search by name or email…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-stone-200 text-xs text-charcoal placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPage(0);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(0);
            }}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-charcoal focus:outline-none focus:ring-2 focus:ring-burgundy/30 cursor-pointer shadow-2xs"
          >
            <option value="">All Roles</option>
            <option value="GUEST">Traveler (Guest)</option>
            <option value="HOST">Host</option>
            <option value="ADMIN">Administrator</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(0);
            }}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-charcoal focus:outline-none focus:ring-2 focus:ring-burgundy/30 cursor-pointer shadow-2xs"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING_VERIFICATION">Pending</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="ARCHIVED">Archived</option>
          </select>

          {/* Reset shortcut */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-stone-500 hover:text-burgundy hover:bg-stone-50 transition-colors cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* User Count summary */}
        {data && (
          <span className="text-xs font-semibold text-stone-400">
            {data.totalElements} total user{data.totalElements !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* ── Users Table Card ─────────────────────────────────────── */}
      <div className="bg-white border border-stone-200 rounded-3xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-stone-100 bg-[#FAF8F5]/80">
                <th className="text-[11px] font-bold uppercase tracking-wider text-stone-400 px-6 py-3.5">
                  User
                </th>
                <th className="text-[11px] font-bold uppercase tracking-wider text-stone-400 px-6 py-3.5">
                  Role
                </th>
                <th className="text-[11px] font-bold uppercase tracking-wider text-stone-400 px-6 py-3.5">
                  Status
                </th>
                <th className="text-[11px] font-bold uppercase tracking-wider text-stone-400 px-6 py-3.5">
                  Contact Details
                </th>
                <th className="text-[11px] font-bold uppercase tracking-wider text-stone-400 px-6 py-3.5">
                  Joined
                </th>
                <th className="text-[11px] font-bold uppercase tracking-wider text-stone-400 px-6 py-3.5 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={6} className="px-6 py-4">
                      <div className="h-6 rounded-lg bg-stone-100 animate-pulse w-full" />
                    </td>
                  </tr>
                ))
              ) : !data?.content.length ? (
                <tr>
                  <td colSpan={6} className="text-center py-16 px-4">
                    <User size={36} className="text-stone-300 mx-auto mb-2" />
                    <p className="text-sm font-bold text-charcoal font-display">No users found</p>
                    <p className="text-xs text-stone-400 mt-0.5">
                      {hasActiveFilters
                        ? 'Try clearing your filters to see more accounts.'
                        : 'No user accounts currently registered on the platform.'}
                    </p>
                  </td>
                </tr>
              ) : (
                data.content.map((user) => {
                  const statusConf = statusConfigs[user.accountStatus] || statusConfigs.ACTIVE;
                  const roleConf = roleConfigs[user.role] || roleConfigs.GUEST;
                  const RoleIcon = roleConf.icon;
                  const userInitial = `${user.firstName?.[0] || 'U'}${user.lastName?.[0] || ''}`;

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-stone-50/70 transition-colors group"
                    >
                      {/* Name & Avatar */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-burgundy/10 text-burgundy border border-burgundy/20 flex items-center justify-center text-xs font-bold shrink-0">
                            {userInitial}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-semibold text-charcoal group-hover:text-burgundy transition-colors truncate">
                                {user.firstName} {user.lastName}
                              </span>
                              <span className="text-[10px] text-stone-400 font-mono">
                                #{user.id}
                              </span>
                            </div>
                            <span className="text-xs text-stone-400 block truncate">
                              {user.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${roleConf.bg} ${roleConf.text} ${roleConf.border}`}
                        >
                          <RoleIcon size={12} />
                          <span>{roleConf.label}</span>
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${statusConf.bg} ${statusConf.text} ${statusConf.border}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusConf.dotColor}`} />
                          <span>{statusConf.label}</span>
                        </span>
                      </td>

                      {/* Contact */}
                      <td className="px-6 py-4">
                        <div className="space-y-1 text-xs text-stone-600">
                          <div className="flex items-center gap-1.5 truncate">
                            <Mail size={12} className="text-stone-400 shrink-0" />
                            <span className="truncate">{user.email}</span>
                          </div>
                          {user.phone && (
                            <div className="flex items-center gap-1.5 text-stone-400">
                              <Phone size={12} className="shrink-0" />
                              <span>{user.phone}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Joined Date */}
                      <td className="px-6 py-4 text-xs text-stone-500 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Calendar size={12} className="text-stone-400 shrink-0" />
                          <span>{fmtDate(user.registrationDate)}</span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Public Profile Link */}
                          <Link
                            href={`/users/${user.id}?role=${user.role === 'HOST' ? 'host' : 'guest'}`}
                            target="_blank"
                            title="View Public Profile"
                            className="p-1.5 rounded-lg border border-stone-200 hover:border-stone-400 text-stone-500 hover:text-charcoal bg-white transition-colors cursor-pointer"
                          >
                            <ExternalLink size={14} />
                          </Link>

                          {/* Account Moderation Actions */}
                          {user.role !== 'ADMIN' && (
                            <>
                              {user.accountStatus !== 'ACTIVE' && (
                                <button
                                  type="button"
                                  onClick={() => confirmStatusChange(user, 'ACTIVE')}
                                  title="Activate Account"
                                  className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
                                >
                                  <UserCheck size={14} />
                                </button>
                              )}

                              {user.accountStatus !== 'SUSPENDED' && (
                                <button
                                  type="button"
                                  onClick={() => confirmStatusChange(user, 'SUSPENDED')}
                                  title="Suspend Account"
                                  className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                                >
                                  <UserX size={14} />
                                </button>
                              )}

                              {user.accountStatus !== 'ARCHIVED' && (
                                <button
                                  type="button"
                                  onClick={() => confirmStatusChange(user, 'ARCHIVED')}
                                  title="Archive Account"
                                  className="p-1.5 rounded-lg border border-stone-200 bg-stone-100 text-stone-600 hover:bg-stone-200 transition-colors cursor-pointer"
                                >
                                  <Archive size={14} />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── Table Pagination ────────────────────────────────────── */}
        {data && data.totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-stone-100 gap-3">
            <p className="text-xs text-stone-500">
              Showing <span className="font-semibold text-charcoal">{page * size + 1}</span>–
              <span className="font-semibold text-charcoal">
                {Math.min((page + 1) * size, data.totalElements)}
              </span>{' '}
              of <span className="font-semibold text-charcoal">{data.totalElements}</span> users
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
                className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title="Previous page"
              >
                <ChevronLeft size={14} />
              </button>

              {Array.from({ length: Math.min(data.totalPages, 5) }).map((_, i) => {
                const pageNum = Math.max(0, Math.min(page - 2, data.totalPages - 5)) + i;
                if (pageNum >= data.totalPages) return null;
                const isCurrent = pageNum === page;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setPage(pageNum)}
                    className={`w-8 h-8 rounded-xl text-xs font-semibold transition-all ${
                      isCurrent
                        ? 'bg-burgundy text-white shadow-[2px_2px_0_#E8A838]'
                        : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {pageNum + 1}
                  </button>
                );
              })}

              <button
                type="button"
                disabled={page >= data.totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
                className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title="Next page"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Confirmation Modal ────────────────────────────────────── */}
      <ConfirmDialog
        open={!!dialog}
        title={dialog?.title || ''}
        description={dialog?.description || ''}
        confirmLabel={dialog?.confirmLabel || ''}
        destructive={dialog?.destructive}
        onConfirm={dialog?.onConfirm || (() => {})}
        onCancel={() => setDialog(null)}
      />
    </div>
  );
}
