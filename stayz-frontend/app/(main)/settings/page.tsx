'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks';
import { toast } from 'sonner';
import { authApi } from '@/lib/api';
import { BecomeHostModal } from '@/components/host/become-host-modal';
import {
  Lock,
  Phone,
  Mail,
  Loader2,
  Building,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Clock,
} from 'lucide-react';

function AccountSettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    user,
    isAuthenticated,
    isHydrated,
    isGuest,
    updateProfile,
  } = useAuth();

  // Contact Info State
  const [phone, setPhone] = useState('');
  const [isUpdatingContact, setIsUpdatingContact] = useState(false);

  // Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const queryClient = useQueryClient();

  // Host Application Query
  const { data: hostApp } = useQuery({
    queryKey: ['my-host-application'],
    queryFn: authApi.getHostApplicationStatus,
    enabled: isHydrated && isAuthenticated && isGuest,
  });

  // Become Host State & Modal
  const [isBecomeHostModalOpen, setIsBecomeHostModalOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get('becomeHost') === 'true' && hostApp?.status !== 'PENDING') {
      setIsBecomeHostModalOpen(true);
    }
  }, [searchParams, hostApp]);

  // Auth guard
  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/login');
    }
  }, [isHydrated, isAuthenticated, router]);

  // Sync state once loaded
  useEffect(() => {
    if (user) {
      setPhone(user.phone || '');
    }
  }, [user]);

  // Handle phone update
  const handleUpdateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsUpdatingContact(true);
    const res = await updateProfile({
      firstName: user.firstName,
      lastName: user.lastName,
      phone: phone.trim() || undefined,
    });
    setIsUpdatingContact(false);

    if (res) {
      toast.success('Phone number updated successfully.');
    } else {
      toast.error('Failed to update phone number.');
    }
  };

  // Handle password change
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!currentPassword) {
      toast.error('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }

    setIsUpdatingPassword(true);
    const res = await updateProfile({
      firstName: user.firstName,
      lastName: user.lastName,
      currentPassword,
      newPassword,
    });
    setIsUpdatingPassword(false);

    if (res) {
      toast.success('Your password has been changed.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      toast.error('Failed to change password. Please check your current password.');
    }
  };

  if (!isHydrated || !user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-burgundy" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-charcoal">Account Settings</h1>
        <p className="mt-1 text-sm text-stone-500">
          Manage your email, phone number, and security credentials
        </p>
      </div>

      <div className="space-y-8">
        {/* Card 1: Contact Information (Email & Phone) */}
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-stone-100">
            <div className="w-10 h-10 rounded-2xl bg-burgundy/10 flex items-center justify-center text-burgundy">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-display font-bold text-charcoal">Contact Details</h2>
              <p className="text-xs text-stone-500">Your account email and phone number</p>
            </div>
          </div>

          <form onSubmit={handleUpdateContact} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-stone-200 bg-stone-50 text-stone-500 text-sm cursor-not-allowed"
                />
              </div>
              <span className="text-[11px] text-stone-400 mt-1 block">
                Email address cannot be changed directly for security purposes.
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
                  placeholder="+212 600 000 000"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-stone-100">
              <div className="flex items-center gap-2 text-xs text-stone-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Account Role: <strong className="text-charcoal uppercase">{user.role}</strong></span>
              </div>

              <button
                type="submit"
                disabled={isUpdatingContact}
                className="px-6 py-2.5 rounded-xl bg-burgundy text-white font-medium text-sm shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all disabled:opacity-50 cursor-pointer flex items-center gap-2"
              >
                {isUpdatingContact && <Loader2 className="w-4 h-4 animate-spin" />}
                {isUpdatingContact ? 'Saving...' : 'Save Phone Number'}
              </button>
            </div>
          </form>
        </div>

        {/* Card 2: Security & Password */}
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-stone-100">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-display font-bold text-charcoal">Password & Security</h2>
              <p className="text-xs text-stone-500">Keep your account secure by updating your password</p>
            </div>
          </div>

          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
                placeholder="••••••••••••"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
                  placeholder="Min. 8 characters"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
                  placeholder="Repeat new password"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isUpdatingPassword}
                className="px-6 py-2.5 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-charcoal font-medium text-sm transition-all disabled:opacity-50 cursor-pointer flex items-center gap-2"
              >
                {isUpdatingPassword && <Loader2 className="w-4 h-4 animate-spin" />}
                {isUpdatingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>

        {/* Card 3: Become a Host (For Guests only) */}
        {isGuest && (
          <div className="bg-gradient-to-br from-[#FAF5EE] via-[#FDFBF7] to-[#F7EDE0] border-2 border-gold/40 rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gold/20 text-[#A66D14] mb-3">
                  <Sparkles className="w-3.5 h-3.5" />
                  Host Opportunities
                </div>
                <h2 className="text-xl font-display font-bold text-charcoal">
                  List your space on Stayz and start earning
                </h2>
                <p className="text-sm text-stone-600 mt-2 leading-relaxed">
                  Join hosts welcoming travellers worldwide. Publish your property and set your own availability.
                </p>

                <div className="flex items-center gap-4 mt-3 text-xs font-medium text-stone-700">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-gold" /> Total calendar control
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-gold" /> Zero hidden fees
                  </span>
                </div>
              </div>

              <div className="shrink-0">
                {hostApp?.status === 'PENDING' ? (
                  <div className="max-w-xs p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
                    <div className="flex items-center gap-1.5 font-bold mb-1 text-amber-900">
                      <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Demand Under Review</span>
                    </div>
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      Your identity document has been submitted and is currently being reviewed by Stayz administration.
                    </p>
                  </div>
                ) : hostApp?.status === 'REJECTED' ? (
                  <div className="max-w-xs space-y-2">
                    <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-950">
                      <span className="font-bold text-rose-900 block mb-0.5">Previous Demand Refused:</span>
                      <span className="text-[11px] text-rose-800 leading-relaxed block">
                        {hostApp.rejectionReason || 'Identity verification did not meet standards.'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsBecomeHostModalOpen(true)}
                      className="w-full px-5 py-2.5 rounded-2xl bg-burgundy text-white font-semibold text-xs shadow-xs hover:bg-burgundy/90 transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Building className="w-4 h-4" />
                      <span>Re-submit Demand</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsBecomeHostModalOpen(true)}
                    className="px-6 py-3 rounded-2xl bg-burgundy text-white font-semibold text-sm shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all cursor-pointer flex items-center gap-2"
                  >
                    <Building className="w-4 h-4" />
                    <span>Become a Host</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <BecomeHostModal
        isOpen={isBecomeHostModalOpen}
        onClose={() => {
          setIsBecomeHostModalOpen(false);
          queryClient.invalidateQueries({ queryKey: ['my-host-application'] });
        }}
      />
    </div>
  );
}

export default function AccountSettingsPage() {
  return (
    <Suspense fallback={null}>
      <AccountSettingsContent />
    </Suspense>
  );
}

