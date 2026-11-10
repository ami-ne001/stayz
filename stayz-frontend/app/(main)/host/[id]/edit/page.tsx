'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { accommodationsApi, amenitiesApi, photosApi } from '@/lib/api';
import { useAuth } from '@/hooks';
import { PropertyType, AvailabilityWindow, AccommodationRequest } from '@/types';
import {
  Step1Details,
  Step2Photos,
  Step3Availability,
  Step4Amenities,
} from '@/components/host/listing-form';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api/client';
import {
  ArrowLeft,
  ArrowRight,
  Save,
  Trash2,
  Building,
  Loader2,
  AlertCircle,
} from 'lucide-react';

export default function EditListingPage() {
  const router = useRouter();
  const params = useParams();
  const accommodationId = Number(params.id);

  const queryClient = useQueryClient();
  const { isHost, isHydrated } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Form state
  const [details, setDetails] = useState({
    title: '',
    description: '',
    propertyType: 'VILLA' as PropertyType,
    address: '',
    city: '',
    postalCode: '',
    country: '',
    latitude: undefined as number | undefined,
    longitude: undefined as number | undefined,
    maxCapacity: 4,
    pricePerNight: 120,
    instantBook: true,
    minNights: 1,
    maxNights: 30,
    availabilityWindow: 'MONTHS_12' as AvailabilityWindow,
  });

  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [availability, setAvailability] = useState({
    advanceNoticeDays: 1,
    availabilityWindow: 'MONTHS_12' as AvailabilityWindow,
  });
  const [amenityIds, setAmenityIds] = useState<number[]>([]);

  // Role guard
  useEffect(() => {
    if (isHydrated && !isHost) {
      router.push('/');
    }
  }, [isHydrated, isHost, router]);

  // Fetch listing data
  const {
    data: listing,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['accommodation', accommodationId],
    queryFn: () => accommodationsApi.getById(accommodationId),
    enabled: isHydrated && isHost && !!accommodationId,
  });

  // Fetch amenities to map names to IDs if needed
  const { data: allAmenities = [] } = useQuery({
    queryKey: ['amenities'],
    queryFn: amenitiesApi.getAll,
  });

  // Populate form state when data arrives
  useEffect(() => {
    if (listing) {
      setDetails({
        title: listing.title || '',
        description: listing.description || '',
        propertyType: listing.propertyType || 'VILLA',
        address: listing.address || '',
        city: listing.city || '',
        postalCode: listing.postalCode || '',
        country: listing.country || '',
        latitude: listing.latitude,
        longitude: listing.longitude,
        maxCapacity: listing.maxCapacity || 2,
        pricePerNight: listing.pricePerNight || 100,
        instantBook: listing.instantBook ?? true,
        minNights: listing.minNights || 1,
        maxNights: listing.maxNights || 30,
        availabilityWindow: listing.availabilityWindow || 'MONTHS_12',
      });

      setAvailability({
        advanceNoticeDays: listing.advanceNoticeDays || 0,
        availabilityWindow: listing.availabilityWindow || 'MONTHS_12',
      });

      if (listing.photoUrls && listing.photoUrls.length > 0) {
        setPhotoUrls(listing.photoUrls);
      }

      if (listing.amenityNames && allAmenities.length > 0) {
        const matched = allAmenities
          .filter((a) => listing.amenityNames.includes(a.name))
          .map((a) => a.id);
        setAmenityIds(matched);
      }
    }
  }, [listing, allAmenities]);

  // Update listing mutation
  const updateMutation = useMutation({
    mutationFn: async () => {
      const payload: AccommodationRequest = {
        title: details.title.trim(),
        description: details.description.trim() || undefined,
        propertyType: details.propertyType,
        address: details.address.trim(),
        city: details.city.trim(),
        postalCode: details.postalCode.trim() || undefined,
        country: details.country.trim(),
        latitude: details.latitude,
        longitude: details.longitude,
        maxCapacity: details.maxCapacity,
        pricePerNight: details.pricePerNight,
        instantBook: details.instantBook,
        minNights: details.minNights,
        maxNights: details.maxNights,
        availabilityWindow: availability.availabilityWindow,
        advanceNoticeDays: availability.advanceNoticeDays,
        amenityIds: amenityIds.length > 0 ? amenityIds : undefined,
        publicationStatus: listing?.publicationStatus,
      };

      const updated = await accommodationsApi.update(accommodationId, payload);
      try {
        await photosApi.sync(accommodationId, photoUrls);
      } catch (err) {
        console.error('Failed to sync photos:', err);
      }
      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accommodation', accommodationId] });
      queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      toast.success('Listing updated successfully!');
      router.push('/host/dashboard');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err) || 'Failed to update listing.');
    },
  });

  // Delete listing mutation
  const deleteMutation = useMutation({
    mutationFn: () => accommodationsApi.delete(accommodationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      toast.success('Listing deleted.');
      router.push('/host/dashboard');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err) || 'Failed to delete listing.');
    },
  });

  const handleDelete = () => {
    if (
      window.confirm(
        'Are you sure you want to delete this listing? This will also remove associated photos and availabilities.'
      )
    ) {
      deleteMutation.mutate();
    }
  };

  const handleSave = () => {
    if (!details.title.trim() || details.title.length < 5) {
      toast.error('Title must be at least 5 characters long.');
      return;
    }
    if (!details.address.trim() || !details.city.trim() || !details.country.trim()) {
      toast.error('Address, city, and country are required.');
      return;
    }
    updateMutation.mutate();
  };

  if (!isHydrated || (!isHost && isHydrated) || isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-burgundy" />
      </div>
    );
  }

  if (isError || !listing) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h2 className="text-xl font-display font-bold text-charcoal">Listing not found</h2>
        <p className="text-sm text-stone-500 mt-1 mb-6">
          The property could not be loaded or you do not have permission to edit it.
        </p>
        <Link
          href="/host/dashboard"
          className="px-5 py-2.5 rounded-xl bg-burgundy text-white text-sm font-semibold inline-block"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const stepsList = [
    { num: 1, title: 'Details' },
    { num: 2, title: 'Photos' },
    { num: 3, title: 'Availability' },
    { num: 4, title: 'Amenities' },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Top Navigation */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/host/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-charcoal transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Dashboard
        </Link>
        <span className="text-xs font-semibold text-burgundy bg-burgundy/10 px-3 py-1 rounded-full">
          Editing: #{accommodationId}
        </span>
      </div>

      {/* Header */}
      <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-sm mb-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-charcoal">
              Edit Listing
            </h1>
            <p className="text-xs text-stone-500 mt-1 truncate max-w-md">
              {listing.title}
            </p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-burgundy/10 text-burgundy flex items-center justify-center shrink-0">
            <Building className="w-5 h-5" />
          </div>
        </div>

        {/* Stepper track */}
        <div className="grid grid-cols-4 gap-2">
          {stepsList.map(({ num, title }) => {
            const isCompleted = step > num;
            const isCurrent = step === num;

            return (
              <button
                key={num}
                type="button"
                onClick={() => setStep(num as any)}
                className="flex flex-col gap-1.5 text-left cursor-pointer"
              >
                <div
                  className={`h-1.5 rounded-full transition-all ${
                    isCurrent
                      ? 'bg-burgundy'
                      : isCompleted
                      ? 'bg-emerald-500'
                      : 'bg-stone-200'
                  }`}
                />
                <span
                  className={`text-[11px] font-semibold truncate ${
                    isCurrent ? 'text-burgundy' : 'text-stone-500'
                  }`}
                >
                  {num}. {title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Form Body */}
      <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-sm mb-8">
        {step === 1 && (
          <Step1Details
            formData={details}
            onChange={(updates) => setDetails((prev) => ({ ...prev, ...updates }))}
          />
        )}

        {step === 2 && (
          <Step2Photos
            photoUrls={photoUrls}
            onChange={(photos) => setPhotoUrls(photos)}
          />
        )}

        {step === 3 && (
          <Step3Availability
            formData={availability}
            onChange={(updates) => setAvailability((prev) => ({ ...prev, ...updates }))}
          />
        )}

        {step === 4 && (
          <Step4Amenities
            selectedAmenityIds={amenityIds}
            onChange={(ids) => setAmenityIds(ids)}
          />
        )}
      </div>

      {/* Save Action Footer */}
      <div className="flex items-center justify-between gap-4 mb-12">
        <div className="flex gap-2">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((step - 1) as any)}
              className="px-5 py-2.5 rounded-xl border border-stone-300 text-stone-700 font-medium text-xs hover:bg-stone-50 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Prev
            </button>
          )}
          {step < 4 && (
            <button
              type="button"
              onClick={() => setStep((step + 1) as any)}
              className="px-5 py-2.5 rounded-xl border border-stone-300 text-stone-700 font-medium text-xs hover:bg-stone-50 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              Next
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={updateMutation.isPending}
          className="px-7 py-3 rounded-xl bg-burgundy text-white font-semibold text-sm shadow-[3px_3px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {updateMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          {updateMutation.isPending ? 'Saving changes...' : 'Save Changes'}
        </button>
      </div>

      {/* Danger Zone */}
      <div className="border border-rose-200 bg-rose-50/50 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-display font-bold text-rose-900">Danger Zone</h3>
            <p className="text-xs text-rose-700 mt-1">
              Permanently remove this listing from Stayz. Active reservations will prevent deletion.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            className="px-5 py-2.5 rounded-xl bg-white border border-rose-300 text-rose-700 font-semibold text-xs hover:bg-rose-100 transition-colors self-start sm:self-auto cursor-pointer flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            Delete Listing
          </button>
        </div>
      </div>
    </div>
  );
}
