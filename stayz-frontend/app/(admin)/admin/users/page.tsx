'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  UserX,
  Archive,
  Trash2,
  MoreHorizontal,
  Mail,
  Phone,
} from 'lucide-react';
import { adminApi, type AdminUser, type AdminUsersPage } from '@/lib/api';

// ── Status badge ──────────────────────────────────────────────────────────
const statusColors: Record<string, { bg: string; text: string }> = {
  ACTIVE:                { bg: 'bg-emerald-50',  text: 'text-emerald-700' },
  PENDING_VERIFICATION:  { bg: 'bg-amber-50',    text: 'text-amber-700' },
  SUSPENDED:             { bg: 'bg-red-50',      text: 'text-red-700' },
  ARCHIVED:              { bg: 'bg-gray-100',     text: 'text-gray-500' },
};

const roleColors: Record<string, { bg: string; text: string }> = {
  GUEST: { bg: 'bg-blue-50',   text: 'text-blue-700' },
  HOST:  { bg: 'bg-purple-50', text: 'text-purple-700' },
  ADMIN: { bg: 'bg-[#6E1E2A]/10', text: 'text-[#6E1E2A]' },
};

function Badge({ label, colors }: { label: string; colors: { bg: string; text: string } }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${colors.bg} ${colors.text}`}>
      {label.replace('_', ' ')}
    </span>
  );
}

// ── Confirmation Dialog ──────────────────────────────────────────────────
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onCancel}>
      <div
        className="bg-white rounded-xl border border-[#E8E4DE] shadow-xl max-w-[400px] w-full mx-4 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3
          className="text-[1.1rem] font-bold text-[#1E1E1E] mb-2"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {title}
        </h3>
        <p className="text-[13px] text-[#777] mb-6">{description}</p>
        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-[13px] font-medium text-[#555] hover:bg-[#F5F3F0] rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 text-[13px] font-bold text-white rounded-lg transition-colors ${
              destructive
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-[#6E1E2A] hover:bg-[#5a1822]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────
export default function AdminUsersPage() {
  const queryClient = useQueryClient();

  // Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const size = 10;

  // Confirmation dialog
  const [dialog, setDialog] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => void;
  } | null>(null);

  // ── Query ──────────────────────────────────────────────────────
  const { data, isLoading } = useQuery<AdminUsersPage>({
    queryKey: ['admin', 'users', { search, role: roleFilter, status: statusFilter, page, size }],
    queryFn: () =>
      adminApi.getUsers({
        search: search || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
        page,
        size,
      }),
  });

  // ── Mutations ──────────────────────────────────────────────────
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

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminApi.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('User deleted successfully');
      setDialog(null);
    },
    onError: () => {
      toast.error('Failed to delete user');
      setDialog(null);
    },
  });

  // ── Action helpers ────────────────────────────────────────────
  const confirmStatusChange = (user: AdminUser, newStatus: string) => {
    const actionLabels: Record<string, string> = {
      ACTIVE: 'Activate',
      SUSPENDED: 'Suspend',
      ARCHIVED: 'Archive',
    };
    setDialog({
      title: `${actionLabels[newStatus]} ${user.firstName} ${user.lastName}?`,
      description: `This will set the user's status to ${newStatus}. ${
        newStatus === 'SUSPENDED' ? 'They will not be able to log in.' : ''
      }`,
      confirmLabel: actionLabels[newStatus],
      destructive: newStatus === 'SUSPENDED' || newStatus === 'ARCHIVED',
      onConfirm: () => statusMutation.mutate({ id: user.id, status: newStatus }),
    });
  };

  const confirmDelete = (user: AdminUser) => {
    setDialog({
      title: `Delete ${user.firstName} ${user.lastName}?`,
      description: 'This action cannot be undone. The user and all associated data will be permanently deleted.',
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => deleteMutation.mutate(user.id),
    });
  };

  // Date formatter
  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <div className="p-8 max-w-[1400px]">
      {/* Header */}
      <div className="mb-6">
        <h1
          className="text-[1.8rem] font-black tracking-tight text-[#1E1E1E]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Users
        </h1>
        <p className="text-[13px] text-[#999] mt-1">
          Manage platform users — activate, suspend, or remove accounts
        </p>
      </div>

      {/* ── Filters ──────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        {/* Search */}
        <div className="relative flex-1 min-w-[240px] max-w-[400px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#bbb]" />
          <input
            type="text"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#E0DBD4] bg-white text-[13px] text-[#1E1E1E] placeholder:text-[#bbb] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] focus:border-transparent transition"
          />
        </div>

        {/* Role */}
        <select
          value={roleFilter}
          onChange={(e) => { setRoleFilter(e.target.value); setPage(0); }}
          className="h-10 px-3 rounded-lg border border-[#E0DBD4] bg-white text-[13px] text-[#555] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] transition"
        >
          <option value="">All Roles</option>
          <option value="GUEST">Guest</option>
          <option value="HOST">Host</option>
          <option value="ADMIN">Admin</option>
        </select>

        {/* Status */}
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
          className="h-10 px-3 rounded-lg border border-[#E0DBD4] bg-white text-[13px] text-[#555] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A] transition"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="PENDING_VERIFICATION">Pending</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </div>

      {/* ── Table ───────────────────────────────────────────────── */}
      <div className="bg-white border border-[#E8E4DE] rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#E8E4DE]">
                <th className="text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#999] px-5 py-3">User</th>
                <th className="text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#999] px-5 py-3">Contact</th>
                <th className="text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#999] px-5 py-3">Role</th>
                <th className="text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#999] px-5 py-3">Status</th>
                <th className="text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#999] px-5 py-3">Joined</th>
                <th className="text-right text-[11px] font-bold uppercase tracking-[0.08em] text-[#999] px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-[#F0EDE9]">
                    <td colSpan={6} className="px-5 py-4">
                      <div className="h-5 skeleton-shimmer rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : !data?.content.length ? (
                <tr>
                  <td colSpan={6} className="text-center text-[13px] text-[#999] py-12">
                    No users found
                  </td>
                </tr>
              ) : (
                data.content.map((user) => (
                  <tr key={user.id} className="border-b border-[#F0EDE9] hover:bg-[#FAFAF9] transition-colors">
                    {/* Name */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#F0EDE9] flex items-center justify-center text-[11px] font-bold text-[#777]">
                          {user.firstName[0]}{user.lastName[0]}
                        </div>
                        <span className="text-[13px] font-semibold text-[#1E1E1E]">
                          {user.firstName} {user.lastName}
                        </span>
                      </div>
                    </td>
                    {/* Contact */}
                    <td className="px-5 py-3.5">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[12px] text-[#555] flex items-center gap-1">
                          <Mail size={12} className="text-[#bbb]" /> {user.email}
                        </span>
                        {user.phone && (
                          <span className="text-[12px] text-[#999] flex items-center gap-1">
                            <Phone size={12} className="text-[#bbb]" /> {user.phone}
                          </span>
                        )}
                      </div>
                    </td>
                    {/* Role */}
                    <td className="px-5 py-3.5">
                      <Badge label={user.role} colors={roleColors[user.role] || roleColors.GUEST} />
                    </td>
                    {/* Status */}
                    <td className="px-5 py-3.5">
                      <Badge label={user.accountStatus} colors={statusColors[user.accountStatus] || statusColors.ACTIVE} />
                    </td>
                    {/* Joined */}
                    <td className="px-5 py-3.5 text-[12px] text-[#777]">
                      {fmtDate(user.registrationDate)}
                    </td>
                    {/* Actions */}
                    <td className="px-5 py-3.5 text-right">
                      {user.role !== 'ADMIN' && (
                        <div className="flex items-center gap-1 justify-end">
                          {user.accountStatus !== 'ACTIVE' && (
                            <button
                              onClick={() => confirmStatusChange(user, 'ACTIVE')}
                              title="Activate"
                              className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#999] hover:text-emerald-600 transition-colors"
                            >
                              <UserCheck size={16} />
                            </button>
                          )}
                          {user.accountStatus !== 'SUSPENDED' && (
                            <button
                              onClick={() => confirmStatusChange(user, 'SUSPENDED')}
                              title="Suspend"
                              className="p-1.5 rounded-lg hover:bg-amber-50 text-[#999] hover:text-amber-600 transition-colors"
                            >
                              <UserX size={16} />
                            </button>
                          )}
                          {user.accountStatus !== 'ARCHIVED' && (
                            <button
                              onClick={() => confirmStatusChange(user, 'ARCHIVED')}
                              title="Archive"
                              className="p-1.5 rounded-lg hover:bg-gray-100 text-[#999] hover:text-gray-600 transition-colors"
                            >
                              <Archive size={16} />
                            </button>
                          )}
                          <button
                            onClick={() => confirmDelete(user)}
                            title="Delete"
                            className="p-1.5 rounded-lg hover:bg-red-50 text-[#999] hover:text-red-600 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-[#E8E4DE]">
            <p className="text-[12px] text-[#999]">
              Showing {page * size + 1}–{Math.min((page + 1) * size, data.totalElements)} of {data.totalElements}
            </p>
            <div className="flex items-center gap-1">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
                className="p-1.5 rounded-lg hover:bg-[#F5F3F0] text-[#777] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: Math.min(data.totalPages, 5) }).map((_, i) => {
                const pageNum = Math.max(0, Math.min(page - 2, data.totalPages - 5)) + i;
                if (pageNum >= data.totalPages) return null;
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`w-8 h-8 rounded-lg text-[12px] font-semibold transition-colors ${
                      pageNum === page
                        ? 'bg-[#6E1E2A] text-white'
                        : 'text-[#777] hover:bg-[#F5F3F0]'
                    }`}
                  >
                    {pageNum + 1}
                  </button>
                );
              })}
              <button
                disabled={page >= data.totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-lg hover:bg-[#F5F3F0] text-[#777] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Confirm dialog */}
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
