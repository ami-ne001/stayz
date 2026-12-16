'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Mail, Phone, Loader2, Shield } from 'lucide-react';
import { useAuth } from '@/hooks';

/** Contact details & account overview section for Account Settings. */
export function ContactSettingsSection() {
  const { user, updateProfile } = useAuth();
  const [phone, setPhone] = useState(user?.phone || '');
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    if (user) {
      setPhone(user.phone || '');
    }
  }, [user]);

  if (!user) return null;

  const hasChanged = (phone.trim() || '') !== (user.phone || '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdating(true);
    const res = await updateProfile({
      firstName: user.firstName,
      lastName: user.lastName,
      phone: phone.trim() || undefined,
    });
    setIsUpdating(false);

    if (res) {
      toast.success('Phone number updated successfully.');
    } else {
      toast.error('Failed to update phone number.');
    }
  };

  return (
    <div className="bg-white border border-[#E8E4DE] rounded-2xl p-6 sm:p-8 shadow-2xs">
      <div className="pb-5 mb-6 border-b border-stone-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-display font-bold text-[#1E1E1E]">Contact Details</h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Manage how Stayz and hosts or guests can reach you.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#FAF8F5] border border-[#E8E4DE] text-stone-700 uppercase tracking-wider">
          <Shield size={12} className="text-[#6E1E2A]" />
          {user.role}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-stone-600 uppercase tracking-wider mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              disabled
              value={`${user.firstName} ${user.lastName}`}
              className="w-full h-10 px-3.5 rounded-xl border border-[#E8E4DE] bg-[#FAF8F5] text-stone-600 text-sm cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-stone-600 uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                disabled
                value={user.email}
                className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E8E4DE] bg-[#FAF8F5] text-stone-600 text-sm cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        <p className="text-[11px] text-stone-400 -mt-2">
          Your verified email is locked for account security. Name details can be edited from your public profile.
        </p>

        <div>
          <label
            htmlFor="settings-phone"
            className="block text-[11px] font-bold text-stone-600 uppercase tracking-wider mb-1.5"
          >
            Phone Number
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="settings-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E0DBD4] bg-white text-sm text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#6E1E2A]/20 focus:border-[#6E1E2A] transition"
              placeholder="+212 600 000 000"
            />
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-stone-100">
          <button
            type="submit"
            disabled={isUpdating || !hasChanged}
            className="px-5 py-2.5 rounded-xl bg-[#6E1E2A] text-white font-semibold text-xs tracking-wide shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[1px] hover:translate-y-[1px] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center gap-2"
          >
            {isUpdating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {isUpdating ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
