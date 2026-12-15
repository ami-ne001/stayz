import { apiClient } from './client';
import {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  RegisterResponse,
  VerifyEmailRequest,
  UpdateProfileRequest,
  User,
  ResetPasswordRequest,
  BecomeHostRequest,
  HostApplication,
} from '@/types';

export const authApi = {
  login: async (credentials: LoginRequest): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/login', credentials);
    return response.data;
  },

  register: async (data: RegisterRequest): Promise<RegisterResponse> => {
    const response = await apiClient.post<RegisterResponse>('/auth/register', data);
    return response.data;
  },

  verifyEmail: async (data: VerifyEmailRequest): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/verify-email', data);
    return response.data;
  },

  resendCode: async (email: string): Promise<void> => {
    await apiClient.post('/auth/resend-code', { email });
  },

  logout: async (): Promise<void> => {
    await apiClient.post('/auth/logout');
  },

  forgotPassword: async (email: string): Promise<void> => {
    await apiClient.post('/auth/forgot-password', { email });
  },

  verifyResetToken: async (token: string): Promise<boolean> => {
    const response = await apiClient.get<{ valid: boolean }>('/auth/verify-reset-token', {
      params: { token },
    });
    return Boolean(response.data?.valid);
  },

  resetPassword: async (data: ResetPasswordRequest): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/reset-password', data);
    return response.data;
  },

  getMe: async (): Promise<User> => {
    const response = await apiClient.get<User>('/users/me');
    return response.data;
  },

  updateProfile: async (data: UpdateProfileRequest): Promise<User> => {
    const response = await apiClient.put<User>('/users/me', data);
    return response.data;
  },

  becomeHost: async (data: BecomeHostRequest): Promise<HostApplication> => {
    const response = await apiClient.post<HostApplication>('/users/become-host', data);
    return response.data;
  },

  getHostApplicationStatus: async (): Promise<HostApplication | null> => {
    const response = await apiClient.get<HostApplication | null>('/users/host-application/status');
    return response.data;
  },
};
