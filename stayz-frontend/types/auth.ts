export type Role = 'GUEST' | 'HOST' | 'ADMIN';
export type AccountStatus = 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: Role;
  accountStatus: AccountStatus;
  registrationDate: string;
  avatarUrl?: string;
  bio?: string;
  location?: string;
  occupation?: string;
  languages?: string;
  identityDocumentUrl?: string;
  termsAccepted?: boolean;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export type HostApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface HostApplication {
  id: number;
  userId: number;
  userFirstName: string;
  userLastName: string;
  userEmail: string;
  userPhone?: string;
  userAvatarUrl?: string;
  userRegistrationDate: string;
  identityDocumentUrl: string;
  documentType: string;
  acceptTerms: boolean;
  status: HostApplicationStatus;
  rejectionReason?: string;
  creationDate: string;
  reviewedAt?: string;
}

export interface BecomeHostRequest {
  identityDocumentUrl: string;
  documentType?: string;
  acceptTerms: boolean;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
  host?: boolean;
  identityDocumentUrl?: string;
  documentType?: string;
  acceptTerms?: boolean;
}

export interface RegisterResponse {
  email: string;
  message: string;
}

export interface VerifyEmailRequest {
  email: string;
  code: string;
}

export interface ResendCodeRequest {
  email: string;
}

export interface UpdateProfileRequest {
  firstName: string;
  lastName: string;
  phone?: string;
  avatarUrl?: string;
  bio?: string;
  location?: string;
  occupation?: string;
  languages?: string;
  identityDocumentUrl?: string;
  termsAccepted?: boolean;
  currentPassword?: string;
  newPassword?: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}
