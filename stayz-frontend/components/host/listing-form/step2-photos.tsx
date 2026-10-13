'use client';

import { useState } from 'react';
import { Image as ImageIcon, Plus, Trash2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

interface Step2PhotosProps {
  photoUrls: string[];
  onChange: (photos: string[]) => void;
}

const SAMPLE_PHOTOS = [
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80',
];

export function Step2Photos({ photoUrls, onChange }: Step2PhotosProps) {
  const [inputUrl, setInputUrl] = useState('');

  const handleAddPhoto = () => {
    const trimmed = inputUrl.trim();
    if (!trimmed) return;

    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      toast.error('Please enter a valid image URL (starting with http:// or https://)');
      return;
    }

    if (photoUrls.includes(trimmed)) {
      toast.error('This photo URL has already been added.');
      return;
    }

    onChange([...photoUrls, trimmed]);
    setInputUrl('');
    toast.success('Photo added.');
  };

  const handleRemovePhoto = (index: number) => {
    onChange(photoUrls.filter((_, i) => i !== index));
  };

  const handleAddSamplePhotos = () => {
    const combined = Array.from(new Set([...photoUrls, ...SAMPLE_PHOTOS]));
    onChange(combined);
    toast.success('Sample showcase photos added.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-bold text-charcoal">Property Photos</h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Add high quality photos to showcase your space (minimum 1 photo)
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddSamplePhotos}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gold/40 bg-gold/10 text-[#A66D14] text-xs font-semibold hover:bg-gold/20 transition-colors self-start cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-gold" />
          Fill sample photos
        </button>
      </div>

      {/* URL Input */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <ImageIcon className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="url"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddPhoto();
              }
            }}
            placeholder="Paste image URL (e.g. https://images.unsplash.com/...)"
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm"
          />
        </div>
        <button
          type="button"
          onClick={handleAddPhoto}
          className="px-5 py-3 rounded-xl bg-burgundy text-white font-semibold text-sm hover:bg-burgundy-dark transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
      </div>

      {/* Grid of Photos */}
      {photoUrls.length === 0 ? (
        <div className="p-10 border-2 border-dashed border-stone-200 rounded-3xl text-center bg-stone-50">
          <ImageIcon className="w-10 h-10 text-stone-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-stone-600">No photos added yet</p>
          <p className="text-xs text-stone-400 mt-1">
            Add at least one image URL or click &quot;Fill sample photos&quot; to test quickly.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {photoUrls.map((url, idx) => (
            <div
              key={idx}
              className="group relative rounded-2xl overflow-hidden border border-stone-200 aspect-video bg-stone-100"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Photo ${idx + 1}`}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />

              {/* Cover badge */}
              {idx === 0 && (
                <div className="absolute top-2 left-2 px-2.5 py-1 rounded-full bg-burgundy text-white text-[10px] font-bold tracking-wider uppercase shadow-sm">
                  Cover Photo
                </div>
              )}

              {/* Delete button */}
              <button
                type="button"
                onClick={() => handleRemovePhoto(idx)}
                className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                title="Remove photo"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              <div className="absolute bottom-2 left-2 right-2 truncate text-[10px] text-white/80 bg-black/40 px-2 py-0.5 rounded backdrop-blur-xs">
                #{idx + 1}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
