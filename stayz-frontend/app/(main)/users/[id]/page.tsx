'use client';

import { use, useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Star,
  MapPin,
  Briefcase,
  Globe,
  Calendar,
  Building,
  Flag,
  Award,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  Edit3,
  Home,
  MessageSquare,
  AlertCircle,
  Compass,
  Camera,
  Trash2,
  X,
  Loader2,
} from 'lucide-react';
import { usersApi, photosApi } from '@/lib/api';
import { useAuth } from '@/hooks';
import { ReportModal } from '@/components/report/report-modal';
import { toast } from 'sonner';

const FALLBACK_LISTING_IMG =
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&h=600&fit=crop&auto=format';

function formatMemberSince(dateStr?: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function formatReviewDate(dateStr?: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function UserPublicProfileInner({ userId }: { userId: number }) {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get('role'); // 'guest' | 'host' | null

  const { user: currentUser, isAuthenticated, updateProfile } = useAuth();
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // Edit Mode State (for profile owner)
  const [isEditing, setIsEditing] = useState(false);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editOccupation, setEditOccupation] = useState('');
  const [editLanguages, setEditLanguages] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    data: profile,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['public-profile', userId],
    queryFn: () => usersApi.getPublicProfile(userId),
    enabled: !isNaN(userId) && userId > 0,
  });

  // Sync edit form with fetched profile
  useEffect(() => {
    if (profile) {
      setEditFirstName(profile.firstName || '');
      setEditLastName(profile.lastName || '');
      setEditAvatarUrl(profile.avatarUrl || '');
      setEditBio(profile.bio || '');
      setEditLocation(profile.location || '');
      setEditOccupation(profile.occupation || '');
      setEditLanguages(profile.languages || '');
    }
  }, [profile]);

  if (isLoading) {
    return (
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        <div className="bg-white border border-stone-200 rounded-3xl p-8 space-y-6 animate-pulse">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="w-28 h-28 rounded-full bg-stone-200 shrink-0" />
            <div className="space-y-3 flex-1 w-full">
              <div className="h-7 bg-stone-200 rounded w-1/3" />
              <div className="h-4 bg-stone-200 rounded w-1/4" />
              <div className="h-4 bg-stone-200 rounded w-1/2" />
            </div>
          </div>
        </div>
        <div className="h-64 bg-white border border-stone-200 rounded-3xl p-8 animate-pulse" />
        <div className="h-80 bg-white border border-stone-200 rounded-3xl p-8 animate-pulse" />
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-display font-bold text-charcoal">Profile Not Found</h1>
        <p className="mt-2 text-stone-500 text-sm">
          This user profile is either unavailable, has been deactivated, or does not exist.
        </p>
        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-burgundy text-white font-medium text-sm shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
          >
            <Home className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  // Active persona context:
  // - If URL has ?role=guest -> strictly show Guest/Traveler profile
  // - If URL has ?role=host  -> strictly show Host profile
  // - Otherwise -> default to Host profile if user has HOST role, else Guest profile
  const isViewingAsHost =
    roleParam === 'guest'
      ? false
      : roleParam === 'host'
        ? true
        : profile.role === 'HOST';

  const isOwnProfile = isAuthenticated && currentUser?.id === profile.id;
  const fullName = `${profile.firstName} ${profile.lastName}`;
  const initial = (profile.firstName?.[0] || 'U').toUpperCase();

  // Photo upload handler
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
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

    setIsUploadingPhoto(true);
    try {
      const { url } = await photosApi.uploadSingle(file);
      setEditAvatarUrl(url);
      toast.success('Photo uploaded. Save profile to apply.');
    } catch {
      toast.error('Failed to upload image.');
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Save profile changes
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editFirstName.trim() || !editLastName.trim()) {
      toast.error('First and last name are required.');
      return;
    }

    setIsSaving(true);
    const res = await updateProfile({
      firstName: editFirstName.trim(),
      lastName: editLastName.trim(),
      avatarUrl: editAvatarUrl.trim() || undefined,
      bio: editBio.trim() || undefined,
      location: editLocation.trim() || undefined,
      occupation: editOccupation.trim() || undefined,
      languages: editLanguages.trim() || undefined,
    });
    setIsSaving(false);

    if (res) {
      queryClient.invalidateQueries({ queryKey: ['public-profile', userId] });
      toast.success('Profile updated successfully.');
      setIsEditing(false);
    } else {
      toast.error('Failed to update profile.');
    }
  };

  // Cancel edit
  const handleCancelEdit = () => {
    if (profile) {
      setEditFirstName(profile.firstName || '');
      setEditLastName(profile.lastName || '');
      setEditAvatarUrl(profile.avatarUrl || '');
      setEditBio(profile.bio || '');
      setEditLocation(profile.location || '');
      setEditOccupation(profile.occupation || '');
      setEditLanguages(profile.languages || '');
    }
    setIsEditing(false);
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 sm:space-y-12">
      {/* ═══════════════════════════════════════════════════════════════════════
          SECTION 1: Horizontal Hero Section (General Info, Picture & Bio)
         ═══════════════════════════════════════════════════════════════════════ */}
      {isEditing ? (
        /* ── Inline Edit Mode ── */
        <section className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs">
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-stone-100">
            <div>
              <h2 className="text-xl font-display font-bold text-charcoal">Edit Profile</h2>
              <p className="text-xs text-stone-500">Update your public identity, bio, and custom details</p>
            </div>
            <button
              type="button"
              onClick={handleCancelEdit}
              className="text-stone-400 hover:text-stone-600 p-1 cursor-pointer transition-colors"
              title="Cancel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-6">
            {/* Top row: Photo column on left, Names + Bio on right */}
            <div className="flex flex-col md:flex-row items-center md:items-start gap-6 lg:gap-8 pb-6 border-b border-stone-100">
              {/* Left Column: Larger Photo & Actions underneath */}
              <div className="flex flex-col items-center gap-3 shrink-0 w-full md:w-44">
                <div className="relative group shrink-0">
                  <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-full overflow-hidden bg-stone-100 border-2 border-stone-200 flex items-center justify-center shadow-inner">
                    {editAvatarUrl ? (
                      <img
                        src={editAvatarUrl}
                        alt="Avatar preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-4xl sm:text-5xl font-display font-bold text-stone-400">
                        {initial}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingPhoto}
                    className="absolute inset-0 rounded-full bg-black/40 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    title="Upload new photo"
                  >
                    {isUploadingPhoto ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                    ) : (
                      <Camera className="w-6 h-6" />
                    )}
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                </div>

                {/* Change & Remove buttons underneath photo */}
                <div className="flex flex-wrap items-center justify-center gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingPhoto}
                    className="px-3.5 py-1.5 rounded-xl bg-burgundy text-white font-medium text-xs shadow-xs hover:bg-burgundy/90 transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isUploadingPhoto ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Camera className="w-3.5 h-3.5" />
                    )}
                    {editAvatarUrl ? 'Change Photo' : 'Upload Photo'}
                  </button>

                  {editAvatarUrl && (
                    <button
                      type="button"
                      onClick={() => setEditAvatarUrl('')}
                      className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 font-medium text-xs transition-all cursor-pointer flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-stone-400 text-center">
                  Recommended: Square JPG, PNG, or WebP. Max size 5MB.
                </p>
              </div>

              {/* Right Column: First & Last Name, and under them Description */}
              <div className="flex-1 w-full space-y-4">
                {/* First & Last Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                      First Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={editFirstName}
                      onChange={(e) => setEditFirstName(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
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
                      value={editLastName}
                      onChange={(e) => setEditLastName(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
                      placeholder="e.g. Alami"
                    />
                  </div>
                </div>

                {/* Under them: Description / Bio */}
                <div>
                  <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                    About You (Bio)
                  </label>
                  <textarea
                    rows={4}
                    value={editBio}
                    maxLength={1000}
                    onChange={(e) => setEditBio(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm leading-relaxed"
                    placeholder="Share a little about yourself, hobbies, or what you enjoy about traveling/hosting..."
                  />
                  <div className="flex justify-end text-[11px] text-stone-400 mt-1">
                    <span>{editBio.length}/1000</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Row: The 3 fields underneath as they are right now */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-stone-400" />
                  Where You Live
                </label>
                <input
                  type="text"
                  value={editLocation}
                  maxLength={100}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
                  placeholder="e.g. Marrakech, Morocco"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-stone-400" />
                  Work / Occupation
                </label>
                <input
                  type="text"
                  value={editOccupation}
                  maxLength={100}
                  onChange={(e) => setEditOccupation(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
                  placeholder="e.g. Architect"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-stone-400" />
                  Languages Spoken
                </label>
                <input
                  type="text"
                  value={editLanguages}
                  maxLength={150}
                  onChange={(e) => setEditLanguages(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
                  placeholder="e.g. English, French, Arabic"
                />
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-end gap-3 pt-5 border-t border-stone-100">
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={isSaving}
                className="px-5 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 rounded-xl bg-burgundy text-white font-medium text-xs shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all disabled:opacity-50 cursor-pointer flex items-center gap-2"
              >
                {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isSaving ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        </section>
      ) : (
        /* ── Standard Horizontal View Mode ── */
        <section className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col lg:flex-row items-start justify-between gap-8">
            {/* Left / Top: Avatar & Main Identity */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 flex-1 w-full">
              {/* Picture */}
              <div className="relative shrink-0">
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden bg-stone-100 border-2 border-stone-200 flex items-center justify-center shadow-inner">
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-4xl sm:text-5xl font-display font-bold text-stone-400">
                      {initial}
                    </span>
                  )}
                </div>

                {isViewingAsHost && (
                  <span
                    className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-gold text-charcoal flex items-center justify-center border-2 border-white shadow-xs"
                    title="Verified Stayz Host"
                  >
                    <Award className="w-4 h-4 text-white" />
                  </span>
                )}
              </div>

              {/* Name, Role & Details */}
              <div className="flex-1 text-center sm:text-left space-y-4">
                <div>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
                    <h1 className="text-2xl sm:text-3xl font-display font-bold text-charcoal">
                      {fullName}
                    </h1>

                    {isViewingAsHost ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gold/15 text-[#9A620E]">
                        <Sparkles className="w-3.5 h-3.5" />
                        Host
                      </span>
                    ) : profile.role === 'ADMIN' ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-burgundy/10 text-burgundy">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Stayz Admin
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-stone-100 text-stone-700">
                        <Compass className="w-3.5 h-3.5 text-stone-500" />
                        Traveler
                      </span>
                    )}
                  </div>

                  {/* Metrics Bar */}
                  {isViewingAsHost ? (
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 sm:gap-6 mt-3 text-xs sm:text-sm text-stone-600">
                      {profile.averageHostRating != null && (
                        <span className="flex items-center gap-1 font-bold text-charcoal">
                          <Star className="w-4 h-4 fill-[#E8A838] text-[#E8A838]" />
                          {profile.averageHostRating.toFixed(1)} rating
                        </span>
                      )}
                      <span className="flex items-center gap-1.5">
                        <strong className="text-charcoal font-semibold">{profile.totalHostReviews ?? 0}</strong> reviews
                      </span>
                      <span className="flex items-center gap-1.5">
                        <strong className="text-charcoal font-semibold">{profile.totalListings ?? 0}</strong> place{profile.totalListings !== 1 ? 's' : ''} hosted
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 sm:gap-6 mt-3 text-xs sm:text-sm text-stone-600">
                      {profile.averageGuestRating != null && (
                        <span className="flex items-center gap-1 font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          <Star className="w-3.5 h-3.5 fill-emerald-600 text-emerald-600" />
                          {profile.averageGuestRating.toFixed(1)} guest rating
                        </span>
                      )}
                      <span className="flex items-center gap-1.5">
                        <strong className="text-charcoal font-semibold">{profile.hostReviews?.length ?? 0}</strong> review{profile.hostReviews?.length !== 1 ? 's' : ''} from hosts
                      </span>
                    </div>
                  )}
                </div>

                {/* Attributes Chips */}
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-6 gap-y-2 text-xs sm:text-sm text-stone-600 pt-1">
                  {profile.registrationDate && (
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-stone-400 shrink-0" />
                      <span>Joined {formatMemberSince(profile.registrationDate)}</span>
                    </div>
                  )}

                  {profile.location && (
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-stone-400 shrink-0" />
                      <span>Lives in <strong className="text-charcoal font-medium">{profile.location}</strong></span>
                    </div>
                  )}

                  {profile.occupation && (
                    <div className="flex items-center gap-1.5">
                      <Briefcase className="w-4 h-4 text-stone-400 shrink-0" />
                      <span>Work: <strong className="text-charcoal font-medium">{profile.occupation}</strong></span>
                    </div>
                  )}

                  {profile.languages && (
                    <div className="flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-stone-400 shrink-0" />
                      <span>Speaks <strong className="text-charcoal font-medium">{profile.languages}</strong></span>
                    </div>
                  )}
                </div>

                {/* Bio Section */}
                <div className="pt-3 border-t border-stone-100 max-w-4xl">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                    About {profile.firstName}
                  </h2>
                  {profile.bio ? (
                    <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                      {profile.bio}
                    </p>
                  ) : (
                    <p className="text-sm text-stone-400 italic">
                      {profile.firstName} hasn&apos;t shared a bio yet.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Actions */}
            <div className="shrink-0 w-full sm:w-auto flex sm:flex-col gap-2.5 justify-end">
              {isOwnProfile ? (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-charcoal text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Edit3 className="w-4 h-4 text-burgundy" />
                  <span>Edit Profile</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsReportModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-stone-200 text-stone-500 hover:text-burgundy hover:border-burgundy/30 hover:bg-rose-50/30 text-xs font-medium transition-all cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Report this {isViewingAsHost ? 'Host' : 'Guest'}</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          SECTIONS 2 & 3: Hidden in Edit Mode
         ═══════════════════════════════════════════════════════════════════════ */}
      {!isEditing && (
        <>
          {/* SECTION 2: Horizontal "What guests / hosts are saying" */}
          <section className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-100">
              <div>
                <h2 className="text-2xl font-display font-bold text-charcoal">
                  {isViewingAsHost ? 'What guests are saying' : 'What hosts are saying'}
                </h2>
                <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
                  {isViewingAsHost
                    ? `Feedback from guests who stayed at ${profile.firstName}'s accommodations`
                    : `Reviews left by hosts after ${profile.firstName}'s completed stays`}
                </p>
              </div>

              {isViewingAsHost && profile.averageHostRating != null && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-stone-50 border border-stone-200 text-xs font-semibold text-charcoal">
                  <Star className="w-3.5 h-3.5 fill-[#E8A838] text-[#E8A838]" />
                  <span>{profile.averageHostRating.toFixed(1)} overall host score</span>
                  <span className="text-stone-400 font-normal">({profile.totalHostReviews ?? 0} reviews)</span>
                </div>
              )}

              {!isViewingAsHost && profile.averageGuestRating != null && (
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
                  <Star className="w-3.5 h-3.5 fill-emerald-600 text-emerald-600" />
                  <span>Host Evaluation: {profile.averageGuestRating.toFixed(1)}</span>
                </div>
              )}
            </div>

            {/* ── Host Profile: Guest Reviews on Host's Listings ── */}
            {isViewingAsHost && (
              <div>
                {profile.guestReviews && profile.guestReviews.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {profile.guestReviews.map((review) => {
                      const guestInitial = (review.guestName?.[0] || 'G').toUpperCase();
                      return (
                        <div
                          key={review.id}
                          className="bg-[#FAFAF9] border border-stone-200 rounded-2xl p-5 flex flex-col justify-between hover:shadow-xs transition-shadow"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <Link
                                  href={`/users/${review.guestId}?role=guest`}
                                  className="w-9 h-9 rounded-full bg-burgundy/10 text-burgundy font-bold text-xs flex items-center justify-center shrink-0 hover:ring-2 hover:ring-gold transition-all"
                                  title={`View ${review.guestName}'s traveler profile`}
                                >
                                  {guestInitial}
                                </Link>
                                <div>
                                  <Link
                                    href={`/users/${review.guestId}?role=guest`}
                                    className="font-semibold text-sm text-charcoal hover:text-burgundy hover:underline transition-colors block"
                                  >
                                    {review.guestName}
                                  </Link>
                                  <span className="text-[11px] text-stone-400 block">
                                    {formatReviewDate(review.creationDate)}
                                  </span>
                                </div>
                              </div>

                              {/* Star Score */}
                              {review.rating != null && (
                                <div className="flex items-center gap-0.5">
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <Star
                                      key={s}
                                      size={12}
                                      className={
                                        s <= review.rating!
                                          ? 'fill-[#E8A838] text-[#E8A838]'
                                          : 'text-stone-200'
                                      }
                                    />
                                  ))}
                                </div>
                              )}
                            </div>

                            {review.comment ? (
                              <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line line-clamp-4">
                                &ldquo;{review.comment}&rdquo;
                              </p>
                            ) : (
                              <p className="text-xs text-stone-400 italic">
                                Guest submitted a {review.rating}-star rating without comment.
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-10 text-center bg-[#FAF8F5] border border-dashed border-stone-200 rounded-2xl">
                    <MessageSquare className="w-10 h-10 text-stone-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-stone-600">No guest reviews yet</p>
                    <p className="text-xs text-stone-400 mt-1 max-w-md mx-auto">
                      When guests complete stays at {profile.firstName}&apos;s accommodations, their reviews will appear here.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ── Guest Profile: Reviews by Hosts ── */}
            {!isViewingAsHost && (
              <div>
                {profile.hostReviews && profile.hostReviews.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {profile.hostReviews.map((review, idx) => (
                      <div
                        key={idx}
                        className="bg-[#FAFAF9] border border-stone-200 rounded-2xl p-5 flex flex-col justify-between space-y-3 hover:shadow-xs transition-shadow"
                      >
                        <div className="flex items-center justify-between">
                          <Link
                            href={`/users/${review.hostId}?role=host`}
                            className="text-sm font-semibold text-charcoal hover:text-burgundy transition-colors"
                            title={`View ${review.hostName}'s host profile`}
                          >
                            {review.hostName}
                          </Link>
                          <span className="text-xs text-stone-400">
                            {formatReviewDate(review.date)}
                          </span>
                        </div>
                        <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                          &ldquo;{review.comment}&rdquo;
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-10 text-center bg-[#FAF8F5] border border-dashed border-stone-200 rounded-2xl">
                    <MessageSquare className="w-10 h-10 text-stone-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-stone-600">No host reviews yet</p>
                    <p className="text-xs text-stone-400 mt-1 max-w-md mx-auto">
                      Reviews from hosts following completed reservations will be shown here.
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* SECTION 3: Horizontal Listings Section (Only for Host Profile) */}
          {isViewingAsHost && (
            <section className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-stone-100">
                <div>
                  <h2 className="text-2xl font-display font-bold text-charcoal">
                    {profile.firstName}&apos;s Listings
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
                    {profile.listings?.length
                      ? `${profile.listings.length} published accommodation${profile.listings.length > 1 ? 's' : ''}`
                      : 'No active accommodations'}
                  </p>
                </div>
              </div>

              {profile.listings && profile.listings.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {profile.listings.map((listing) => (
                    <Link
                      key={listing.id}
                      href={`/accommodations/${listing.id}`}
                      className="group bg-white border border-stone-200 rounded-2xl overflow-hidden hover:shadow-md transition-all flex flex-col"
                    >
                      <div className="relative aspect-[16/10] bg-stone-100 overflow-hidden">
                        <img
                          src={listing.primaryPhotoUrl || FALLBACK_LISTING_IMG}
                          alt={listing.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-white/90 backdrop-blur-xs text-[10px] font-bold text-burgundy uppercase tracking-wider">
                          {listing.propertyType.toLowerCase()}
                        </div>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs text-stone-500 font-medium truncate">
                              {listing.city}, {listing.country}
                            </span>
                            {listing.averageRating != null && (
                              <div className="flex items-center gap-1 text-xs font-semibold text-charcoal shrink-0">
                                <Star className="w-3.5 h-3.5 fill-[#E8A838] text-[#E8A838]" />
                                <span>{listing.averageRating.toFixed(1)}</span>
                              </div>
                            )}
                          </div>
                          <h3 className="text-sm font-semibold text-charcoal group-hover:text-burgundy transition-colors mt-1 line-clamp-1">
                            {listing.title}
                          </h3>
                        </div>

                        <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between">
                          <span className="text-sm font-bold text-charcoal">
                            ${listing.pricePerNight} <span className="text-xs font-normal text-stone-500">/ night</span>
                          </span>
                          <span className="text-xs font-medium text-burgundy flex items-center gap-0.5 group-hover:translate-x-1 transition-transform">
                            View <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center bg-[#FAF8F5] border border-dashed border-stone-200 rounded-2xl">
                  <Building className="w-10 h-10 text-stone-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-stone-600">No published listings yet</p>
                  <p className="text-xs text-stone-400 mt-1 max-w-sm mx-auto">
                    When {profile.firstName} publishes places on Stayz, they will be listed here.
                  </p>
                </div>
              )}
            </section>
          )}
        </>
      )}

      {/* Report Modal */}
      {!isOwnProfile && (
        <ReportModal
          isOpen={isReportModalOpen}
          onClose={() => setIsReportModalOpen(false)}
          targetType="USER_PROFILE"
          targetId={profile.id}
          targetTitle={fullName}
          userRole={isViewingAsHost ? 'HOST' : 'GUEST'}
        />
      )}
    </div>
  );
}

export default function UserPublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const userId = Number(id);

  return (
    <Suspense
      fallback={
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
          <div className="h-64 bg-white border border-stone-200 rounded-3xl p-8 animate-pulse" />
          <div className="h-64 bg-white border border-stone-200 rounded-3xl p-8 animate-pulse" />
        </div>
      }
    >
      <UserPublicProfileInner userId={userId} />
    </Suspense>
  );
}
