'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { accommodationsApi, photosApi } from '@/lib/api';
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
  Check,
  Building,
  Loader2,
  Sparkles,
} from 'lucide-react';

export default function NewListingPage() {
  const router = useRouter();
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

  const [photoUrls, setPhotoUrls] = useState<string[]>([
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  ]);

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
      if (!details.address.trim() || !details.city.trim() || !details.country.trim()) {
        toast.error('Address, city, and country are required.');
        return false;
      }
      if (details.pricePerNight <= 0) {
        toast.error('Price per night must be greater than 0.');
        return false;
      }
      if (details.minNights > details.maxNights) {
        toast.error('Minimum nights cannot exceed maximum nights.');
        return false;
      }
    } else if (currentStep === 2) {
      if (photoUrls.length === 0) {
        toast.error('Please add at least one photo for your property.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    if (step < 4) {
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
    if (!validateStep(1) || !validateStep(2)) return;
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
          Step {step} of 4
        </span>
      </div>

      {/* Stepper Header */}
      <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-sm mb-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-charcoal">
              Create New Listing
            </h1>
            <p className="text-xs text-stone-500 mt-1">
              Follow the steps to publish your property on Stayz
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
              <div key={num} className="flex flex-col gap-1.5">
                <div
                  className={`h-1.5 rounded-full transition-all ${
                    isCompleted
                      ? 'bg-emerald-500'
                      : isCurrent
                      ? 'bg-burgundy'
                      : 'bg-stone-200'
                  }`}
                />
                <span
                  className={`text-[11px] font-semibold truncate ${
                    isCurrent ? 'text-burgundy' : isCompleted ? 'text-emerald-700' : 'text-stone-400'
                  }`}
                >
                  {title}
                </span>
              </div>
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

      {/* Navigation Footer */}
      <div className="flex items-center justify-between gap-4">
        {step > 1 ? (
          <button
            type="button"
            onClick={handleBack}
            className="px-6 py-3 rounded-xl border border-stone-300 text-stone-700 font-medium text-sm hover:bg-stone-50 transition-colors flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </button>
        ) : (
          <div />
        )}

        {step < 4 ? (
          <button
            type="button"
            onClick={handleNext}
            className="px-6 py-3 rounded-xl bg-burgundy text-white font-semibold text-sm shadow-[3px_3px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all flex items-center gap-2 cursor-pointer ml-auto"
          >
            Next Step
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={createMutation.isPending}
            className="px-7 py-3.5 rounded-xl bg-burgundy text-white font-semibold text-sm shadow-[3px_3px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[2px] hover:translate-y-[2px] transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 ml-auto"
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
    </div>
  );
}
