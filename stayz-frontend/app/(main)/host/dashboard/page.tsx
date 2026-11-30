'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { accommodationsApi } from '@/lib/api';
import { useAuth } from '@/hooks';
import { AccommodationResponse } from '@/types';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api/client';
import {
  Plus,
  Home,
  Building,
  CheckCircle,
  FileText,
  Calendar,
  CalendarDays,
  Edit3,
  Trash2,
  ExternalLink,
  Sparkles,
  MapPin,
  Loader2,
  AlertCircle,
  Image as ImageIcon,
  DollarSign,
} from 'lucide-react';

export default function HostDashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isHost, isHydrated } = useAuth();
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Role guard: HOST only
  useEffect(() => {
    if (isHydrated && !isHost) {
      router.push('/');
    }
  }, [isHydrated, isHost, router]);

  // Fetch host listings
  const {
    data: listings = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['my-listings'],
    queryFn: accommodationsApi.getMyListings,
    enabled: isHydrated && isHost,
  });

  // Delete listing mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => accommodationsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      toast.success('Listing deleted successfully.');
      setDeletingId(null);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err) || 'Failed to delete listing. Ensure there are no active bookings.');
      setDeletingId(null);
    },
  });

  const handleDelete = (id: number, title: string) => {
    if (
      window.confirm(
        `Are you sure you want to permanently delete "${title}"? This cannot be undone.`
      )
    ) {
      setDeletingId(id);
      deleteMutation.mutate(id);
    }
  };

  // Stats calculation
  const totalCount = listings.length;
  const liveCount = listings.filter((l) => l.publicationStatus === 'PUBLISHED').length;
  const draftCount = listings.filter((l) => l.publicationStatus === 'DRAFT').length;
  const totalEarnings = listings.reduce((sum, l) => sum + Number(l.totalEarnings ?? 0), 0);

  if (!isHydrated || (!isHost && isHydrated)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-burgundy" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-charcoal">Host Dashboard</h1>
          <p className="mt-1 text-sm text-stone-500">
            Manage your properties, availability calendar, and reservation requests
          </p>
        </div>

        <Link
          href="/host/new"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-burgundy text-white font-semibold text-sm shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Create New Listing
        </Link>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-burgundy/10 text-burgundy flex items-center justify-center">
            <Building className="w-6 h-6" />
          </div>
          <div>
            <span className="text-2xl font-display font-bold text-charcoal">{totalCount}</span>
            <p className="text-xs font-medium text-stone-500 uppercase tracking-wider">Total Listings</p>
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-2xl font-display font-bold text-emerald-700">{liveCount}</span>
            <p className="text-xs font-medium text-stone-500 uppercase tracking-wider">Published / Live</p>
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <span className="text-2xl font-display font-bold text-amber-700">{draftCount}</span>
            <p className="text-xs font-medium text-stone-500 uppercase tracking-wider">Draft Listings</p>
          </div>
        </div>

        <div className="bg-white border border-emerald-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="text-2xl font-display font-bold text-emerald-700">
              ${totalEarnings.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <p className="text-xs font-medium text-stone-500 uppercase tracking-wider">Total Earnings</p>
          </div>
        </div>
      </div>

      {/* Listings Section */}
      <div className="space-y-4">
        <h2 className="text-xl font-display font-bold text-charcoal mb-4">Your Listings</h2>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 rounded-2xl border border-stone-200 skeleton-shimmer" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-8 text-center bg-rose-50 border border-rose-200 rounded-2xl">
            <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
            <h3 className="font-semibold text-rose-800">Failed to load listings</h3>
            <p className="text-sm text-rose-600 mt-1">Please refresh the page.</p>
          </div>
        ) : listings.length === 0 ? (
          <div className="text-center py-16 bg-bg-soft border border-border-warm rounded-3xl p-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-burgundy/10 flex items-center justify-center text-burgundy">
              <Home className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-display font-semibold text-charcoal">No listings created yet</h3>
            <p className="text-sm text-stone-500 max-w-md mx-auto mt-2">
              Ready to welcome your first guests? Publish your villa or apartment today.
            </p>
            <div className="mt-6">
              <Link
                href="/host/new"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-burgundy text-white font-medium text-sm shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
              >
                <Plus className="w-4 h-4" />
                Create your first listing
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {listings.map((item: AccommodationResponse) => {
              const photo = item.photoUrls && item.photoUrls.length > 0 ? item.photoUrls[0] : null;
              const isDeleting = deletingId === item.id && deleteMutation.isPending;

              return (
                <div
                  key={item.id}
                  className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 hover:border-gold/60 transition-all hover:shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  {/* Left: Thumbnail & Details */}
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-24 h-20 sm:w-28 sm:h-20 rounded-xl overflow-hidden bg-stone-100 shrink-0 border border-stone-200 relative">
                      {photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={photo}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-stone-300">
                          <Home className="w-6 h-6" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${item.publicationStatus === 'PUBLISHED'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                        >
                          {item.publicationStatus}
                        </span>

                        {item.instantBook && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold/15 text-[#9E670E]">
                            <Sparkles className="w-3 h-3 text-gold" />
                            Instant
                          </span>
                        )}

                        <span className="text-xs text-stone-400 capitalize">{item.propertyType.toLowerCase()}</span>
                      </div>

                      <h3 className="font-display font-bold text-base text-charcoal truncate">
                        {item.title}
                      </h3>

                      <div className="flex items-center gap-2 text-xs text-stone-500 mt-1 flex-wrap">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-burgundy" />
                          {item.city}, {item.country}
                        </span>
                        <span className="text-stone-300">·</span>
                        <span className="font-semibold text-burgundy">${item.pricePerNight}</span>
                        <span className="text-stone-400">/night</span>
                        <span className="text-stone-300">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-full text-[11px]">
                          Earned: ${Number(item.totalEarnings ?? 0).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-stone-100 justify-end flex-wrap">
                    <Link
                      href={`/accommodations/${item.id}`}
                      target="_blank"
                      className="p-2 rounded-xl border border-stone-200 text-stone-500 hover:text-charcoal hover:bg-stone-50 transition-colors"
                      title="Preview public page"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>

                    <Link
                      href={`/host/${item.id}/bookings`}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-stone-100 text-charcoal hover:bg-stone-200 transition-colors flex items-center gap-1.5"
                    >
                      <Calendar className="w-3.5 h-3.5 text-stone-500" />
                      Bookings
                    </Link>

                    <Link
                      href={`/host/${item.id}/availability`}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-burgundy/10 text-burgundy hover:bg-burgundy/20 transition-colors flex items-center gap-1.5"
                    >
                      <CalendarDays className="w-3.5 h-3.5" />
                      Availability
                    </Link>

                    <Link
                      href={`/host/${item.id}/edit`}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-stone-100 text-charcoal hover:bg-stone-200 transition-colors flex items-center gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-stone-500" />
                      Edit
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleDelete(item.id, item.title)}
                      disabled={isDeleting}
                      className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer"
                      title="Delete listing"
                    >
                      {isDeleting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
