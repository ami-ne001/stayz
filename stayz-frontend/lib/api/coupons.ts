import { apiClient } from './client';
import type { CompensationCoupon } from '@/types';

export const couponsApi = {
  getMyActive: async (): Promise<CompensationCoupon[]> => {
    const res = await apiClient.get<CompensationCoupon[]>('/coupons/my-active');
    return res.data;
  },

  validate: async (code: string): Promise<CompensationCoupon> => {
    const res = await apiClient.get<CompensationCoupon>('/coupons/validate', {
      params: { code },
    });
    return res.data;
  },
};
