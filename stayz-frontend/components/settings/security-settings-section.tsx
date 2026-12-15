'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks';

/** Password update section for Account Settings. */
export function SecuritySettingsSection() {
  const { user, updateProfile } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  if (!user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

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

    setIsUpdating(true);
    const res = await updateProfile({
      firstName: user.firstName,
      lastName: user.lastName,
      currentPassword,
      newPassword,
    });
    setIsUpdating(false);

    if (res) {
      toast.success('Your password has been changed.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      toast.error('Failed to change password. Please check your current password.');
    }
  };

  const inputCls =
    'w-full h-10 px-3.5 rounded-xl border border-[#E0DBD4] bg-white text-sm text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A]/20 focus:border-[#6E1E2A] transition';

  return (
    <div className="bg-white border border-[#E8E4DE] rounded-2xl p-6 sm:p-8 shadow-2xs">
      <div className="pb-5 mb-6 border-b border-stone-100">
        <h2 className="text-lg font-display font-bold text-[#1E1E1E]">Password &amp; Security</h2>
        <p className="text-xs text-stone-500 mt-0.5">
          Update your password regularly to keep your Stayz account protected.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="current-password"
            className="block text-[11px] font-bold text-stone-600 uppercase tracking-wider mb-1.5"
          >
            Current Password
          </label>
          <input
            id="current-password"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className={inputCls}
            placeholder="••••••••••••"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="new-password"
              className="block text-[11px] font-bold text-stone-600 uppercase tracking-wider mb-1.5"
            >
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputCls}
              placeholder="Min. 8 characters"
            />
          </div>

          <div>
            <label
              htmlFor="confirm-password"
              className="block text-[11px] font-bold text-stone-600 uppercase tracking-wider mb-1.5"
            >
              Confirm New Password
            </label>
            <input
              id="confirm-password"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputCls}
              placeholder="Repeat new password"
            />
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-stone-100">
          <button
            type="submit"
            disabled={isUpdating || !currentPassword || !newPassword || !confirmPassword}
            className="px-5 py-2.5 rounded-xl bg-[#6E1E2A] text-white font-semibold text-xs tracking-wide shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[1px] hover:translate-y-[1px] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center gap-2"
          >
            {isUpdating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {isUpdating ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
