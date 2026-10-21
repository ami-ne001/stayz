'use client';

import { useState, useRef } from 'react';
import {
  Image as ImageIcon,
  Trash2,
  Sparkles,
  UploadCloud,
  FolderOpen,
  Loader2,
  Star,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { photosApi } from '@/lib/api';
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Upload local files selected from computer
  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));

    if (imageFiles.length === 0) {
      toast.error('Please select valid image files (PNG, JPG, JPEG, WEBP)');
      return;
    }

    setIsUploading(true);
    const uploadedUrls: string[] = [];

    try {
      for (const file of imageFiles) {
        const res = await photosApi.uploadSingle(file);
        if (res?.url) {
          uploadedUrls.push(res.url);
        }
      }

      if (uploadedUrls.length > 0) {
        onChange([...photoUrls, ...uploadedUrls]);
        toast.success(`${uploadedUrls.length} photo(s) uploaded successfully.`);
      }
    } catch {
      toast.error('Failed to upload one or more photos. Please try again.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemovePhoto = (index: number) => {
    onChange(photoUrls.filter((_, i) => i !== index));
  };

  const handleMove = (index: number, direction: 'prev' | 'next') => {
    const targetIndex = direction === 'prev' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= photoUrls.length) return;
    const reordered = [...photoUrls];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    onChange(reordered);
  };

  const handleMakeCover = (index: number) => {
    if (index === 0) return;
    const reordered = [...photoUrls];
    const [cover] = reordered.splice(index, 1);
    onChange([cover, ...reordered]);
    toast.success('Cover photo set');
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
            Add high quality photos from your computer (minimum 1 photo required).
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

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/jpg,image/webp"
        className="hidden"
        onChange={(e) => handleFilesSelected(e.target.files)}
      />

      {/* Direct Folder Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFilesSelected(e.dataTransfer.files);
        }}
        onClick={() => {
          if (!isUploading) {
            fileInputRef.current?.click();
          }
        }}
        className={`border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 ${
          isDragging
            ? 'border-burgundy bg-burgundy/5 scale-[1.01]'
            : 'border-stone-300 hover:border-burgundy hover:bg-stone-50/70 bg-stone-50/40'
        }`}
      >
        <div className="w-12 h-12 rounded-xl bg-burgundy/10 text-burgundy flex items-center justify-center">
          {isUploading ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : (
            <UploadCloud className="w-6 h-6" />
          )}
        </div>

        <div>
          <p className="text-sm font-semibold text-charcoal">
            {isUploading ? 'Uploading photos from computer...' : 'Choose photos from your folder'}
          </p>
          <p className="text-xs text-stone-400 mt-0.5">
            Drag & drop or click to browse (PNG, JPG, WEBP up to 10MB)
          </p>
        </div>

        <button
          type="button"
          disabled={isUploading}
          className="px-5 py-2.5 rounded-full bg-burgundy text-white font-semibold text-xs shadow-[2px_2px_0_#E8A838] pointer-events-none flex items-center gap-1.5"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          Select from Computer
        </button>
      </div>

      {/* Grid of Photos */}
      {photoUrls.length === 0 ? (
        <div className="p-8 border-2 border-dashed border-stone-200 rounded-3xl text-center bg-stone-50">
          <ImageIcon className="w-10 h-10 text-stone-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-stone-600">No photos added yet</p>
          <p className="text-xs text-stone-400 mt-1">
            Select files from your folder above or click &quot;Fill sample photos&quot;.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Listing Photos ({photoUrls.length})</span>
            <span>Use the arrows or &quot;Make Cover&quot; to change display sequence</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {photoUrls.map((url, idx) => {
              const isCover = idx === 0;
              const isFirst = idx === 0;
              const isLast = idx === photoUrls.length - 1;

              return (
                <div
                  key={`${url}-${idx}`}
                  className={`group relative rounded-2xl overflow-hidden border bg-white shadow-xs transition-all ${
                    isCover ? 'ring-2 ring-gold border-gold' : 'border-stone-200'
                  }`}
                >
                  {/* Photo Thumbnail */}
                  <div className="relative aspect-video bg-stone-100 overflow-hidden">
                    <img
                      src={url}
                      alt={`Photo ${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                    />

                    {/* Order & Cover Badge */}
                    <div className="absolute top-2 left-2">
                      {isCover ? (
                        <span className="px-2.5 py-1 rounded-full bg-gold text-stone-950 text-[10px] font-bold tracking-wider uppercase shadow-xs flex items-center gap-1">
                          <Star size={10} className="fill-stone-950" />
                          Cover Photo
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-semibold backdrop-blur-xs">
                          #{idx + 1}
                        </span>
                      )}
                    </div>

                    {/* Delete button */}
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(idx)}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                      title="Remove photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Actions Toolbar */}
                  <div className="p-2.5 bg-white border-t border-stone-100 flex items-center justify-between gap-1">
                    {!isCover ? (
                      <button
                        type="button"
                        onClick={() => handleMakeCover(idx)}
                        className="text-[11px] font-semibold text-[#A66D14] hover:text-stone-950 flex items-center gap-1 cursor-pointer"
                      >
                        <Star size={12} className="text-gold" />
                        Make Cover
                      </button>
                    ) : (
                      <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 size={12} />
                        Main Photo
                      </span>
                    )}

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 'prev')}
                        disabled={isFirst}
                        className="p-1 rounded text-stone-500 hover:bg-stone-100 disabled:opacity-20 cursor-pointer"
                        title="Move left"
                      >
                        <ArrowLeft size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 'next')}
                        disabled={isLast}
                        className="p-1 rounded text-stone-500 hover:bg-stone-100 disabled:opacity-20 cursor-pointer"
                        title="Move right"
                      >
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
