import { apiClient } from './client';
import type { HostApplication } from '@/types';

// ── Types ───────────────────────────────────────────────────────

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  pendingVerificationUsers: number;
  totalGuests: number;
  totalHosts: number;
  totalAccommodations: number;
  publishedAccommodations: number;
  draftAccommodations: number;
  suspendedAccommodations: number;
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  rejectedBookings: number;
  totalRevenue: number;
  totalReviews: number;
  totalReports: number;
  openReports: number;
  resolvedReports: number;
  dismissedReports: number;
  pendingHostApplications?: number;
}

export interface AdminUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: 'GUEST' | 'HOST' | 'ADMIN';
  accountStatus: 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';
  registrationDate: string;
}

export interface AdminUsersPage {
  content: AdminUser[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface AdminReport {
  id: number;
  reporterId: number;
  reporterFirstName: string;
  reporterLastName: string;
  reporterEmail: string;
  targetType: 'ACCOMMODATION' | 'REVIEW' | 'USER_PROFILE';
  targetId: number;
  targetTitle: string;
  targetAuthor?: string;
  targetSubtitle?: string;
  targetContent?: string;
  targetRating?: number;
  reason: string;
  status: 'OPEN' | 'RESOLVED' | 'DISMISSED';
  creationDate: string;
}

// ── API ─────────────────────────────────────────────────────────

export const adminApi = {
  // Stats
  getStats: async (): Promise<AdminStats> => {
    const res = await apiClient.get<AdminStats>('/admin/stats');
    return res.data;
  },

  // Users
  getUsers: async (params: {
    search?: string;
    role?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<AdminUsersPage> => {
    const res = await apiClient.get<AdminUsersPage>('/admin/users', { params });
    return res.data;
  },

  getUserById: async (id: number): Promise<AdminUser> => {
    const res = await apiClient.get<AdminUser>(`/admin/users/${id}`);
    return res.data;
  },

  updateUserStatus: async (id: number, status: string): Promise<AdminUser> => {
    const res = await apiClient.put<AdminUser>(`/admin/users/${id}/status`, { status });
    return res.data;
  },

  deleteUser: async (id: number): Promise<void> => {
    await apiClient.delete(`/admin/users/${id}`);
  },

  // Reports
  getReports: async (status?: string): Promise<AdminReport[]> => {
    const params = status ? { status } : {};
    const res = await apiClient.get<AdminReport[]>('/admin/reports', { params });
    return res.data;
  },

  resolveReport: async (id: number): Promise<AdminReport> => {
    const res = await apiClient.put<AdminReport>(`/admin/reports/${id}/resolve`);
    return res.data;
  },

  dismissReport: async (id: number): Promise<AdminReport> => {
    const res = await apiClient.put<AdminReport>(`/admin/reports/${id}/dismiss`);
    return res.data;
  },

  // Accommodation moderation
  suspendAccommodation: async (id: number, reason?: string): Promise<void> => {
    await apiClient.put(`/admin/accommodations/${id}/suspend`, { reason });
  },

  restoreAccommodation: async (id: number): Promise<void> => {
    await apiClient.put(`/admin/accommodations/${id}/restore`);
  },

  // Review moderation
  deleteReview: async (id: number): Promise<void> => {
    await apiClient.delete(`/admin/reviews/${id}`);
  },

  // Host Applications moderation
  getHostApplications: async (status?: string): Promise<HostApplication[]> => {
    const params = status ? { status } : {};
    const res = await apiClient.get<HostApplication[]>('/admin/host-applications', { params });
    return res.data;
  },

  approveHostApplication: async (id: number): Promise<HostApplication> => {
    const res = await apiClient.put<HostApplication>(`/admin/host-applications/${id}/approve`);
    return res.data;
  },

  rejectHostApplication: async (id: number, reason?: string): Promise<HostApplication> => {
    const res = await apiClient.put<HostApplication>(`/admin/host-applications/${id}/reject`, { reason });
    return res.data;
  },
};
