import { apiClient } from './client';

export interface CreateReportRequest {
  targetType: 'ACCOMMODATION' | 'REVIEW' | 'USER_PROFILE';
  targetId: number;
  reason: string;
}

export interface ReportItem {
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

export const reportsApi = {
  create: async (data: CreateReportRequest): Promise<ReportItem> => {
    const res = await apiClient.post<ReportItem>('/reports', data);
    return res.data;
  },

  getMyReports: async (): Promise<ReportItem[]> => {
    const res = await apiClient.get<ReportItem[]>('/reports/my-reports');
    return res.data;
  },
};
