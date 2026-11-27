'use client';

import { useQuery } from '@tanstack/react-query';
import { amenitiesApi } from '@/lib/api';
import { Check, Loader2, AlertCircle } from 'lucide-react';
import { AmenityIcon } from '@/components/ui/amenity-icon';

interface Step4AmenitiesProps {
  selectedAmenityIds: number[];
  onChange: (ids: number[]) => void;
}

export function Step4Amenities({ selectedAmenityIds, onChange }: Step4AmenitiesProps) {
  const {
    data: amenities = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['amenities'],
    queryFn: amenitiesApi.getAll,
  });

  const toggleAmenity = (id: number) => {
    if (selectedAmenityIds.includes(id)) {
      onChange(selectedAmenityIds.filter((item) => item !== id));
    } else {
      onChange([...selectedAmenityIds, id]);
    }
  };

  const handleSelectAll = () => {
    if (amenities.length === 0) return;
    if (selectedAmenityIds.length === amenities.length) {
      onChange([]);
    } else {
      onChange(amenities.map((a) => a.id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-bold text-charcoal">Amenities & Comfort</h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Select the amenities available to guests staying at your listing
          </p>
        </div>

        {amenities.length > 0 && (
          <button
            type="button"
            onClick={handleSelectAll}
            className="text-xs font-semibold text-burgundy hover:text-burgundy-dark transition-colors self-start cursor-pointer"
          >
            {selectedAmenityIds.length === amenities.length ? 'Deselect all' : 'Select all'}
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-14 rounded-2xl border border-stone-200 skeleton-shimmer" />
          ))}
        </div>
      ) : isError ? (
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-center">
          <AlertCircle className="w-6 h-6 text-rose-500 mx-auto mb-2" />
          <p className="text-xs font-semibold text-rose-800">Failed to load amenities list</p>
        </div>
      ) : amenities.length === 0 ? (
        <div className="p-8 border border-stone-200 rounded-2xl text-center text-stone-500 text-sm">
          No amenities found in the system.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {amenities.map((amenity) => {
            const isChecked = selectedAmenityIds.includes(amenity.id);
            return (
              <button
                key={amenity.id}
                type="button"
                onClick={() => toggleAmenity(amenity.id)}
                className={`p-3.5 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                  isChecked
                    ? 'border-burgundy bg-burgundy/5 text-burgundy font-semibold shadow-xs'
                    : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <AmenityIcon
                    name={amenity.icon}
                    className={`w-4 h-4 shrink-0 ${isChecked ? 'text-burgundy' : 'text-stone-500'}`}
                  />
                  <span className="text-xs truncate">{amenity.name}</span>
                </div>
                <div
                  className={`w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                    isChecked
                      ? 'bg-burgundy border-burgundy text-white'
                      : 'border-stone-300 bg-white'
                  }`}
                >
                  {isChecked && <Check className="w-3.5 h-3.5" />}
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="text-xs text-stone-400 italic">
        Selected: {selectedAmenityIds.length} amenit{selectedAmenityIds.length !== 1 ? 'ies' : 'y'}
      </div>
    </div>
  );
}
