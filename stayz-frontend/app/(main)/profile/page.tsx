'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks';
import { photosApi } from '@/lib/api';
import { toast } from 'sonner';
import {
  User as UserIcon,
  Lock,
  Sparkles,
  Phone,
  Mail,
  ShieldCheck,
  Building,
  Loader2,
  CheckCircle2,
  Camera,
  Trash2,
  ExternalLink,
  MapPin,
  Briefcase,
  Globe,
  FileText,
} from 'lucide-react';

export default function ProfilePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    user,
    isAuthenticated,
    isHydrated,
    isGuest,
    updateProfile,
    becomeHost,
  } = useAuth();

  // Personal Info Form State
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [occupation, setOccupation] = useState('');
  const [languages, setLanguages] = useState('');

  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  // Password Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Become Host State
  const [isBecomingHost, setIsBecomingHost] = useState(false);

  // Auth guard
  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/login');
    }
  }, [isHydrated, isAuthenticated, router]);

  // Sync user state once loaded
  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || '');
      setLastName(user.lastName || '');
      setPhone(user.phone || '');
      setAvatarUrl(user.avatarUrl || '');
      setBio(user.bio || '');
      setLocation(user.location || '');
      setOccupation(user.occupation || '');
      setLanguages(user.languages || '');
    }
  }, [user]);

  // Handle avatar upload
  const handleAvatarFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file (JPG, PNG, WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB.');
      return;
    }

    setIsUploadingAvatar(true);
    try {
      const { url } = await photosApi.uploadSingle(file);
      setAvatarUrl(url);

      // Auto-save avatar to profile
      const res = await updateProfile({
        firstName: firstName.trim() || user?.firstName || '',
        lastName: lastName.trim() || user?.lastName || '',
        phone: phone.trim() || undefined,
        avatarUrl: url,
        bio: bio.trim() || undefined,
        location: location.trim() || undefined,
        occupation: occupation.trim() || undefined,
        languages: languages.trim() || undefined,
      });

      if (res) {
        toast.success('Profile photo updated.');
      }
    } catch {
      toast.error('Failed to upload image. Please try again.');
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Handle avatar removal
  const handleRemoveAvatar = async () => {
    setIsUploadingAvatar(true);
    try {
      setAvatarUrl('');
      const res = await updateProfile({
        firstName: firstName.trim() || user?.firstName || '',
        lastName: lastName.trim() || user?.lastName || '',
        phone: phone.trim() || undefined,
        avatarUrl: '',
        bio: bio.trim() || undefined,
        location: location.trim() || undefined,
        occupation: occupation.trim() || undefined,
        languages: languages.trim() || undefined,
      });

      if (res) {
        toast.success('Profile photo removed.');
      }
    } catch {
      toast.error('Failed to remove photo.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Handle personal info update
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) {
      toast.error('First and last name are required.');
      return;
    }

    setIsUpdatingProfile(true);
    const res = await updateProfile({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: phone.trim() || undefined,
      avatarUrl: avatarUrl.trim() || undefined,
      bio: bio.trim() || undefined,
      location: location.trim() || undefined,
      occupation: occupation.trim() || undefined,
      languages: languages.trim() || undefined,
    });
    setIsUpdatingProfile(false);

    if (res) {
      toast.success('Profile details updated successfully.');
    } else {
      toast.error('Failed to update profile details.');
    }
  };

  // Handle password change
  const handleUpdatePassword = async (e: React.FormEvent) => {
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

    setIsUpdatingPassword(true);
    const res = await updateProfile({
      firstName: user?.firstName || firstName,
      lastName: user?.lastName || lastName,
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

  // Handle become host
  const handleBecomeHost = async () => {
    setIsBecomingHost(true);
    const res = await becomeHost();
    setIsBecomingHost(false);

    if (res) {
      toast.success('Congratulations! You are now a Host.');
      router.push('/host/dashboard');
    } else {
      toast.error('Failed to upgrade account to host.');
    }
  };

  if (!isHydrated || !user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-burgundy" />
      </div>
    );
  }

  const userInitial = (firstName || user.firstName || 'U')[0].toUpperCase();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-charcoal">My Profile</h1>
          <p className="mt-1 text-sm text-stone-500">
            Manage your personal profile, public identity, and account settings
          </p>
        </div>

        <Link
          href={`/users/${user.id}`}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-charcoal font-medium text-sm transition-all shadow-xs shrink-0 self-start sm:self-auto"
        >
          <ExternalLink className="w-4 h-4 text-burgundy" />
          <span>View Public Profile</span>
        </Link>
      </div>

      <div className="space-y-8">
        {/* Card 1: Avatar & Public Identity */}
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-stone-100">
            <div className="w-10 h-10 rounded-2xl bg-burgundy/10 flex items-center justify-center text-burgundy">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-display font-bold text-charcoal">Profile Photo</h2>
              <p className="text-xs text-stone-500">A clear photo helps hosts and guests get to know you</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            {/* Avatar Circle */}
            <div className="relative group shrink-0">
              <div className="w-28 h-28 rounded-full overflow-hidden bg-stone-100 border-2 border-stone-200 flex items-center justify-center shadow-inner">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={`${firstName} ${lastName}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-4xl font-display font-bold text-stone-400">
                    {userInitial}
                  </span>
                )}
              </div>

              {/* Upload Overlay */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingAvatar}
                className="absolute inset-0 rounded-full bg-black/40 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer disabled:cursor-not-allowed"
                title="Change photo"
              >
                {isUploadingAvatar ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <>
                    <Camera className="w-6 h-6 mb-1" />
                    <span className="text-[11px] font-medium">Change</span>
                  </>
                )}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarFileSelect}
                className="hidden"
              />
            </div>

            {/* Photo controls & advice */}
            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingAvatar}
                  className="px-4 py-2 rounded-xl bg-burgundy text-white font-medium text-xs shadow-xs hover:bg-burgundy/90 transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isUploadingAvatar ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Camera className="w-3.5 h-3.5" />
                  )}
                  {avatarUrl ? 'Change Photo' : 'Upload Photo'}
                </button>

                {avatarUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    disabled={isUploadingAvatar}
                    className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 font-medium text-xs transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>
              <p className="text-xs text-stone-500">
                Recommended: Square JPG, PNG or WebP, at least 400x400px. Max size 5MB.
              </p>
            </div>
          </div>
        </div>

        {/* Card 2: Personal Info & Custom Profile Details */}
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-stone-100">
            <div className="w-10 h-10 rounded-2xl bg-burgundy/10 flex items-center justify-center text-burgundy">
              <UserIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-display font-bold text-charcoal">Personal Information & Profile</h2>
              <p className="text-xs text-stone-500">Customize how your profile appears to others across Stayz</p>
            </div>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-6">
            {/* First & Last Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  First Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
                  placeholder="e.g. Karim"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Last Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
                  placeholder="e.g. Alami"
                />
              </div>
            </div>

            {/* Email & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                  Email cannot be changed directly for security purposes.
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
            </div>

            {/* About / Bio */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-stone-400" />
                About You (Bio)
              </label>
              <textarea
                rows={4}
                value={bio}
                maxLength={1000}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm leading-relaxed"
                placeholder="Share a little about yourself, your hobbies, favorite travel destinations, or what you enjoy about hosting/traveling..."
              />
              <div className="flex justify-between items-center text-[11px] text-stone-400 mt-1">
                <span>Visible to hosts, guests, and visitors on your public profile.</span>
                <span>{bio.length}/1000</span>
              </div>
            </div>

            {/* Location, Occupation, Languages */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-stone-400" />
                  Where You Live
                </label>
                <input
                  type="text"
                  value={location}
                  maxLength={100}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
                  placeholder="e.g. Marrakech, Morocco"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-stone-400" />
                  My Work / Occupation
                </label>
                <input
                  type="text"
                  value={occupation}
                  maxLength={100}
                  onChange={(e) => setOccupation(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
                  placeholder="e.g. Architect, Designer"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-stone-400" />
                  Languages Spoken
                </label>
                <input
                  type="text"
                  value={languages}
                  maxLength={150}
                  onChange={(e) => setLanguages(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
                  placeholder="e.g. English, French, Arabic"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-5 border-t border-stone-100">
              <div className="flex items-center gap-2 text-xs text-stone-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Account Role: <strong className="text-charcoal uppercase">{user.role}</strong></span>
              </div>

              <button
                type="submit"
                disabled={isUpdatingProfile}
                className="px-6 py-2.5 rounded-xl bg-burgundy text-white font-medium text-sm shadow-[3px_3px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all disabled:opacity-50 cursor-pointer flex items-center gap-2"
              >
                {isUpdatingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
                {isUpdatingProfile ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        </div>

        {/* Card 3: Security & Password */}
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-stone-100">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-display font-bold text-charcoal">Security & Password</h2>
              <p className="text-xs text-stone-500">Ensure your account is protected with a secure password</p>
            </div>
          </div>

          <form onSubmit={handleUpdatePassword} className="space-y-4 max-w-xl">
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

            <div className="pt-2">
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

        {/* Card 4: Become a Host CTA (Only for GUEST role) */}
        {isGuest && (
          <div className="bg-gradient-to-br from-[#FAF5EE] via-[#FDFBF7] to-[#F7EDE0] border-2 border-gold/40 rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gold/20 text-[#A66D14] mb-3">
                  <Sparkles className="w-3.5 h-3.5" />
                  Host Opportunities
                </div>
                <h2 className="text-2xl font-display font-bold text-charcoal">
                  List your space on Stayz and start earning
                </h2>
                <p className="text-sm text-stone-600 mt-2 leading-relaxed">
                  Join thousands of hosts welcoming travellers worldwide. Publish your villa, apartment, or room, set your own availability and pricing rules.
                </p>

                <div className="flex items-center gap-4 mt-4 text-xs font-medium text-stone-700">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-gold" /> Total calendar control
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-gold" /> Zero hidden fees
                  </span>
                </div>
              </div>

              <div className="shrink-0">
                <button
                  type="button"
                  onClick={handleBecomeHost}
                  disabled={isBecomingHost}
                  className="px-6 py-3.5 rounded-2xl bg-burgundy text-white font-semibold text-sm shadow-[3px_3px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all disabled:opacity-50 cursor-pointer flex items-center gap-2"
                >
                  {isBecomingHost ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Building className="w-4 h-4" />
                  )}
                  {isBecomingHost ? 'Upgrading...' : 'Become a Host'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
