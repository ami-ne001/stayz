'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { accommodationsApi, photosApi } from '@/lib/api';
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
  Loader2,
  Sparkles,
} from 'lucide-react';

export default function NewListingPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isHost, isHydrated } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);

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
    bedrooms: 2,
    beds: 2,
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

  // Create Listing mutation
  const createMutation = useMutation({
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
      };

      // 1. Create accommodation
      const created = await accommodationsApi.create(payload);

      // 2. Attach photos if any
      if (photoUrls.length > 0) {
        try {
          await photosApi.sync(created.id, photoUrls);
        } catch (e) {
          console.error('Failed to attach photos:', e);
        }
      }

      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      toast.success('Your listing has been created!');
      router.push('/host/dashboard');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err) || 'Failed to create listing.');
    },
  });

  // Step Validation
  const validateStep = (currentStep: number): boolean => {
    if (currentStep === 1) {
      if (!details.title.trim() || details.title.length < 5) {
        toast.error('Title must be at least 5 characters long.');
        return false;
      }
      if (details.maxCapacity < 1) {
        toast.error('Max capacity must be at least 1 guest.');
        return false;
      }
    } else if (currentStep === 2) {
      if (details.latitude == null || details.longitude == null) {
        toast.error('Please drop a pin on the map to set your property location.');
        return false;
      }
      if (!details.address.trim() || !details.city.trim() || !details.country.trim()) {
        toast.error('Street address, city, and country are required.');
        return false;
      }
    } else if (currentStep === 3) {
      if (photoUrls.length === 0) {
        toast.error('Please add at least one photo for your property.');
        return false;
      }
    } else if (currentStep === 5) {
      if (details.pricePerNight <= 0) {
        toast.error('Price per night must be greater than 0.');
        return false;
      }
      if (details.minNights > details.maxNights) {
        toast.error('Minimum nights cannot exceed maximum nights.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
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

  const handleSubmit = () => {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3) || !validateStep(5)) return;
    createMutation.mutate();
  };

  if (!isHydrated || (!isHost && isHydrated)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-burgundy" />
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
            Overall Progress:
          </span>
          <span className="text-xs font-bold text-burgundy bg-burgundy/10 px-3 py-1 rounded-full">
            Step {step} of 5 ({Math.round((step / 5) * 100)}%)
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
        <aside className="hidden lg:block sticky top-24">
          <div className="bg-white border border-stone-200 rounded-3xl p-6 xl:p-7 shadow-sm">
            <div className="mb-6 pb-5 border-b border-stone-100">
              <h1 className="text-xl font-display font-bold text-charcoal">
                Create New Listing
              </h1>
              <p className="text-xs text-stone-500 mt-0.5">
                Publish your property on Stayz
              </p>
            </div>

            {/* Vertical Steps */}
            <div className="space-y-1">
              {stepsList.map(({ num, title, subtitle }, index) => {
                const isCompleted = step > num;
                const isCurrent = step === num;
                const isClickable = num < step;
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
                      disabled={!isClickable && !isCurrent}
                      onClick={() => {
                        if (isClickable) {
                          setStep(num as any);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }
                      }}
                      className={`relative z-10 w-full flex items-center gap-3.5 p-3 rounded-2xl text-left transition-all ${
                        isCurrent
                          ? 'bg-amber-50/40 border border-[#E8A838]/30 shadow-2xs'
                          : isClickable
                          ? 'hover:bg-stone-50/70 cursor-pointer'
                          : 'cursor-default opacity-60'
                      }`}
                    >
                      {/* Step Number Badge: Active is Orange (#E8A838), Done is Burgundy */}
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
        </aside>

        {/* Right Column — Step Form & Footer */}
        <main className="w-full min-w-0">
          <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 xl:p-10 shadow-sm mb-6">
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

          {/* Navigation Footer */}
          <div className="flex items-center justify-between gap-4 bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-sm">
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

            {step < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2.5 sm:px-7 sm:py-3 rounded-xl bg-burgundy text-white font-semibold text-sm shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all flex items-center gap-2 cursor-pointer ml-auto"
              >
                Next Step
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={createMutation.isPending}
                className="px-7 py-3 sm:px-8 sm:py-3.5 rounded-xl bg-burgundy text-white font-semibold text-sm shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 ml-auto"
              >
                {createMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 text-gold" />
                )}
                {createMutation.isPending ? 'Publishing...' : 'Publish Listing'}
              </button>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
