'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { accommodationsApi, amenitiesApi, photosApi } from '@/lib/api';
import { useAuth } from '@/hooks';
import { PropertyType, SpaceType, CancellationPolicy, AvailabilityWindow, AccommodationRequest } from '@/types';
import {
  Step1Details,
  Step2Location,
  Step2Photos as Step3Photos,
  Step4Amenities,
  Step5PricingAvailability,
} from '@/components/host/listing-form';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api/client';
import {
  ArrowLeft,
  ArrowRight,
  Save,
  Trash2,
  Loader2,
  AlertCircle,
  X,
} from 'lucide-react';

export default function EditListingPage() {
  const router = useRouter();
  const params = useParams();
  const accommodationId = Number(params.id);

  const queryClient = useQueryClient();
  const { isHost, isHydrated } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Form state
  const [details, setDetails] = useState({
    title: '',
    description: '',
    propertyType: 'VILLA' as PropertyType,
    spaceType: 'ENTIRE_PLACE' as SpaceType,
    address: '',
    city: '',
    postalCode: '',
    country: '',
    latitude: undefined as number | undefined,
    longitude: undefined as number | undefined,
    maxCapacity: 4,
    bedrooms: 1,
    beds: 1,
    bathrooms: 1,
    pricePerNight: 120,
    instantBook: true,
    petsAllowed: false,
    smokingAllowed: false,
    eventsAllowed: false,
    checkInTime: '15:00',
    checkOutTime: '11:00',
    additionalRules: '',
    cancellationPolicy: 'FLEXIBLE' as CancellationPolicy,
    nonRefundableOptionEnabled: false,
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
        spaceType: listing.spaceType || 'ENTIRE_PLACE',
        address: listing.address || '',
        city: listing.city || '',
        postalCode: listing.postalCode || '',
        country: listing.country || '',
        latitude: listing.latitude,
        longitude: listing.longitude,
        maxCapacity: listing.maxCapacity || 2,
        bedrooms: listing.bedrooms ?? 1,
        beds: listing.beds ?? 1,
        bathrooms: listing.bathrooms ?? 1,
        pricePerNight: listing.pricePerNight || 100,
        instantBook: listing.instantBook ?? true,
        petsAllowed: listing.petsAllowed ?? false,
        smokingAllowed: listing.smokingAllowed ?? false,
        eventsAllowed: listing.eventsAllowed ?? false,
        checkInTime: listing.checkInTime || '15:00',
        checkOutTime: listing.checkOutTime || '11:00',
        additionalRules: listing.additionalRules || '',
        cancellationPolicy: listing.cancellationPolicy || 'FLEXIBLE',
        nonRefundableOptionEnabled: listing.nonRefundableOptionEnabled ?? false,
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
        spaceType: details.spaceType,
        address: details.address.trim(),
        city: details.city.trim(),
        postalCode: details.postalCode.trim() || undefined,
        country: details.country.trim(),
        latitude: details.latitude,
        longitude: details.longitude,
        maxCapacity: details.maxCapacity,
        bedrooms: details.bedrooms,
        beds: details.beds,
        bathrooms: details.bathrooms,
        pricePerNight: details.pricePerNight,
        instantBook: details.instantBook,
        petsAllowed: details.petsAllowed,
        smokingAllowed: details.smokingAllowed,
        eventsAllowed: details.eventsAllowed,
        checkInTime: details.checkInTime,
        checkOutTime: details.checkOutTime,
        additionalRules: details.additionalRules.trim() || undefined,
        cancellationPolicy: details.cancellationPolicy,
        nonRefundableOptionEnabled: details.nonRefundableOptionEnabled,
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
      setIsDeleteModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      toast.success('Listing deleted.');
      router.push('/host/dashboard');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err) || 'Failed to delete listing.');
    },
  });

  const handleSave = () => {
    if (!details.title.trim() || details.title.length < 5) {
      toast.error('Title must be at least 5 characters long.');
      return;
    }
    if (details.latitude == null || details.longitude == null) {
      toast.error('Please drop a pin on the map to set your property location.');
      return;
    }
    if (!details.address.trim() || !details.city.trim() || !details.country.trim()) {
      toast.error('Address, city, and country are required.');
      return;
    }
    if (details.pricePerNight <= 0) {
      toast.error('Price per night must be greater than 0.');
      return;
    }
    if (details.minNights > details.maxNights) {
      toast.error('Minimum nights cannot exceed maximum nights.');
      return;
    }
    updateMutation.mutate();
  };

  const handleNext = () => {
    if (step < 5) {
      setStep((step + 1) as any);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep((step - 1) as any);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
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
    {
      num: 1,
      title: 'Property Details',
      subtitle: 'Title, type, description & capacity',
    },
    {
      num: 2,
      title: 'Location',
      subtitle: 'Address search & map pin confirmation',
    },
    {
      num: 3,
      title: 'Photos & Gallery',
      subtitle: 'Upload and organize property images',
    },
    {
      num: 4,
      title: 'Amenities & Perks',
      subtitle: 'Features & conveniences for guests',
    },
    {
      num: 5,
      title: 'Pricing & Availability',
      subtitle: 'Rates, stay limits & booking calendar',
    },
  ];

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
      {/* Top Header Navigation */}
      <div className="mb-6 lg:mb-8 flex items-center justify-between">
        <Link
          href="/host/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-charcoal transition-colors group"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          Back to Dashboard
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-stone-400 hidden sm:inline">
            Editing Listing:
          </span>
          <span className="text-xs font-bold text-burgundy bg-burgundy/10 px-3 py-1 rounded-full">
            #{accommodationId} · Step {step} of 5
          </span>
        </div>
      </div>

      {/* Mobile Stepper Banner (< lg) */}
      <div className="lg:hidden bg-white border border-stone-200 rounded-2xl p-4 shadow-sm mb-6">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-bold text-charcoal">{stepsList[step - 1].title}</h2>
            <p className="text-xs text-stone-500">{stepsList[step - 1].subtitle}</p>
          </div>
          <span className="text-xs font-bold text-[#A66D14] bg-[#E8A838]/15 px-2.5 py-1 rounded-full">
            {step} / 5
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {stepsList.map(({ num }) => (
            <div
              key={num}
              className={`h-1.5 rounded-full transition-all ${
                step > num ? 'bg-burgundy' : step === num ? 'bg-[#E8A838]' : 'bg-stone-200'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Main 2-Column Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] xl:grid-cols-[380px_1fr] gap-8 xl:gap-10 items-start">
        {/* Left Column — Sticky Stepper Sidebar (Desktop) */}
        <aside className="hidden lg:block sticky top-24 space-y-4">
          <div className="bg-white border border-stone-200 rounded-3xl p-6 xl:p-7 shadow-sm">
            <div className="mb-6 pb-5 border-b border-stone-100">
              <h1 className="text-xl font-display font-bold text-charcoal">
                Edit Listing
              </h1>
              <p className="text-xs text-stone-500 mt-0.5 truncate" title={listing.title}>
                {listing.title}
              </p>
            </div>

            {/* Vertical Steps */}
            <div className="space-y-1">
              {stepsList.map(({ num, title, subtitle }, index) => {
                const isCompleted = step > num;
                const isCurrent = step === num;
                const isLast = index === stepsList.length - 1;

                return (
                  <div key={num} className="relative">
                    {/* Connecting line */}
                    {!isLast && (
                      <div
                        className={`absolute left-[27px] top-10 bottom-0 w-0.5 -ml-px transition-colors duration-300 z-0 ${
                          isCompleted ? 'bg-burgundy' : 'bg-stone-200'
                        }`}
                      />
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setStep(num as any);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`relative z-10 w-full flex items-center gap-3.5 p-3 rounded-2xl text-left transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-amber-50/40 border border-[#E8A838]/30 shadow-2xs'
                          : 'hover:bg-stone-50/70'
                      }`}
                    >
                      {/* Step Number Badge */}
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 font-bold text-xs transition-all ${
                          isCurrent
                            ? 'bg-[#E8A838] text-white shadow-xs ring-4 ring-[#E8A838]/20'
                            : isCompleted
                            ? 'bg-burgundy text-white shadow-2xs'
                            : 'bg-stone-100 text-stone-400 border border-stone-200'
                        }`}
                      >
                        {num}
                      </div>

                      {/* Step Info: Title and Description only */}
                      <div className="flex-1 min-w-0">
                        <h3
                          className={`text-sm font-bold truncate ${
                            isCurrent
                              ? 'text-charcoal'
                              : isCompleted
                              ? 'text-stone-800'
                              : 'text-stone-400'
                          }`}
                        >
                          {title}
                        </h3>
                        <p className="text-xs text-stone-500 truncate mt-0.5">
                          {subtitle}
                        </p>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Compact Delete Listing Button (Under Stepper Banner) */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50/70 hover:bg-rose-100/80 border border-rose-200/70 hover:border-rose-300 transition-all cursor-pointer group shadow-2xs"
            >
              <Trash2 className="w-3.5 h-6 text-rose-500 group-hover:scale-110 transition-transform" />
              <span>Delete this listing</span>
            </button>
          </div>
        </aside>

        {/* Right Column — Step Form, Actions & Danger Zone */}
        <main className="w-full min-w-0 space-y-6">
          <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 xl:p-10 shadow-sm">
            {step === 1 && (
              <Step1Details
                formData={details}
                onChange={(updates) => setDetails((prev) => ({ ...prev, ...updates }))}
              />
            )}

            {step === 2 && (
              <Step2Location
                formData={details}
                onChange={(updates) => setDetails((prev) => ({ ...prev, ...updates }))}
              />
            )}

            {step === 3 && (
              <Step3Photos
                photoUrls={photoUrls}
                onChange={(photos) => setPhotoUrls(photos)}
              />
            )}

            {step === 4 && (
              <Step4Amenities
                selectedAmenityIds={amenityIds}
                onChange={(ids) => setAmenityIds(ids)}
              />
            )}

            {step === 5 && (
              <Step5PricingAvailability
                formData={{
                  pricePerNight: details.pricePerNight,
                  minNights: details.minNights,
                  maxNights: details.maxNights,
                  instantBook: details.instantBook,
                  petsAllowed: details.petsAllowed,
                  smokingAllowed: details.smokingAllowed,
                  eventsAllowed: details.eventsAllowed,
                  checkInTime: details.checkInTime,
                  checkOutTime: details.checkOutTime,
                  additionalRules: details.additionalRules,
                  cancellationPolicy: details.cancellationPolicy,
                  nonRefundableOptionEnabled: details.nonRefundableOptionEnabled,
                  advanceNoticeDays: availability.advanceNoticeDays,
                  availabilityWindow: availability.availabilityWindow,
                }}
                onChange={(updates) => {
                  if (
                    'pricePerNight' in updates ||
                    'minNights' in updates ||
                    'maxNights' in updates ||
                    'instantBook' in updates ||
                    'petsAllowed' in updates ||
                    'smokingAllowed' in updates ||
                    'eventsAllowed' in updates ||
                    'checkInTime' in updates ||
                    'checkOutTime' in updates ||
                    'additionalRules' in updates ||
                    'cancellationPolicy' in updates ||
                    'nonRefundableOptionEnabled' in updates
                  ) {
                    setDetails((prev) => ({ ...prev, ...updates }));
                  }
                  if ('advanceNoticeDays' in updates || 'availabilityWindow' in updates) {
                    setAvailability((prev) => ({ ...prev, ...updates }));
                  }
                }}
              />
            )}
          </div>

          {/* Action Footer Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-sm">
            <div className="flex items-center gap-2">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl border border-stone-300 text-stone-700 font-semibold text-sm hover:bg-stone-50 transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Previous
                </button>
              ) : (
                <div />
              )}
              {step < 5 && (
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl border border-stone-300 text-stone-700 font-semibold text-sm hover:bg-stone-50 transition-colors flex items-center gap-2 cursor-pointer"
                >
                  Next Step
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={updateMutation.isPending}
              className="px-7 py-3 sm:px-8 sm:py-3.5 rounded-xl bg-burgundy text-white font-semibold text-sm shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {updateMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {updateMutation.isPending ? 'Saving changes...' : 'Save Changes'}
            </button>
          </div>

          {/* Mobile Delete Button */}
          <div className="lg:hidden pt-2">
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              className="w-full py-2.5 px-4 rounded-2xl text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50/70 hover:bg-rose-100/80 border border-rose-200/70 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
              <span>Delete this listing</span>
            </button>
          </div>
        </main>
      </div>

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
          <div
            className="absolute inset-0"
            onClick={() => !deleteMutation.isPending && setIsDeleteModalOpen(false)}
          />

          <div
            className="relative w-full max-w-lg bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-stone-200 z-10 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => setIsDeleteModalOpen(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:text-charcoal hover:bg-stone-100 transition-colors cursor-pointer disabled:opacity-50"
              aria-label="Close modal"
            >
              <X size={18} />
            </button>

            {/* Modal Header */}
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="pr-6">
                <h3 className="text-lg font-bold text-charcoal font-display">
                  Delete Listing?
                </h3>
                <p className="text-xs text-stone-500 mt-1 line-clamp-1 font-medium">
                  {listing.title}
                </p>
              </div>
            </div>

            {/* Modal Body */}
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-6">
              Are you sure you want to delete this listing? All photos, location details, and calendar availability will be permanently removed. Active reservations will prevent deletion.
            </p>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-5 py-2.5 rounded-xl border border-stone-300 text-stone-700 font-semibold text-xs sm:text-sm hover:bg-stone-50 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate()}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs sm:text-sm shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {deleteMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                {deleteMutation.isPending ? 'Deleting...' : 'Delete Listing'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
