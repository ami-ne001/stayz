'use client';

import Link from 'next/link';
import { Star, Zap, Heart } from 'lucide-react';
import { SPACE_TYPE_LABELS, type AccommodationResponse } from '@/types';
import { useWishlist } from '@/components/wishlist/wishlist-context';

// ── Helpers ───────────────────────────────────────────────────────────────────
const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&h=560&fit=crop&auto=format';

const TYPE_LABELS: Record<string, string> = {
  APARTMENT: 'Apartment',
  HOUSE: 'House',
  VILLA: 'Villa',
  STUDIO: 'Studio',
  HOTEL: 'Hotel',
};

export function PropertyCard({
  item,
  isHovered = false,
  onMouseEnter,
  onMouseLeave,
  queryString,
}: {
  item: AccommodationResponse;
  isHovered?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  queryString?: string;
}) {
  const { isSaved, openWishlistModal } = useWishlist();
  const photo = item.photoUrls?.[0] ?? FALLBACK_IMG;
  const rating = item.averageRating;
  const typeLabel = TYPE_LABELS[item.propertyType] ?? item.propertyType;
  const saved = isSaved(item.id);
  const href = queryString ? `/accommodations/${item.id}?${queryString}` : `/accommodations/${item.id}`;

  return (
    <Link
      href={href}
      className="group flex flex-col h-full"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <article
        className={`bg-white border rounded-xl overflow-hidden flex flex-col flex-1 shadow-sm transition-all duration-200 group-hover:shadow-[0_8px_24px_rgba(0,0,0,0.10)] group-hover:-translate-y-0.5 ${
          isHovered
            ? 'border-burgundy ring-2 ring-burgundy/20 shadow-[0_8px_24px_rgba(110,30,42,0.18)] -translate-y-0.5'
            : 'border-[#E8E4DE]'
        }`}
      >
        {/* Image */}
        <div className="relative overflow-hidden bg-[#EDE9E4] aspect-[16/10]">
          <img
            src={photo}
            alt={item.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
          {/* Instant book badge */}
          {item.instantBook && (
            <div className="absolute top-2.5 left-2.5 flex items-center gap-1 bg-white/90 backdrop-blur-sm rounded-md px-2 py-0.5 text-[10px] font-bold text-[#6E1E2A]">
              <Zap size={9} className="fill-[#E8A838] text-[#E8A838]" />
              Instant
            </div>
          )}

          {/* Heart / Wishlist button */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              openWishlistModal(item.id);
            }}
            className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full flex items-center justify-center hover:scale-115 active:scale-90 transition-transform"
            aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          >
            <Heart
              size={19}
              className={`transition-all duration-200 ${
                saved
                  ? 'fill-[#E11D48] text-[#E11D48] stroke-[#E11D48]'
                  : 'fill-black/30 stroke-white text-black/30 stroke-[2px] hover:stroke-white hover:fill-black/45'
              }`}
            />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 flex flex-col flex-1">
          {/* Type tag */}
          <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#6E1E2A] mb-1.5">
            {item.spaceType ? `${SPACE_TYPE_LABELS[item.spaceType]} · ` : ''}
            {typeLabel}
          </p>

          {/* Title + Rating */}
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3
              className="text-[15px] font-bold text-[#1E1E1E] leading-[21px] h-[42px] line-clamp-2 flex-1"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {item.title}
            </h3>
            {rating != null && (
              <div className="flex items-center gap-1 flex-shrink-0 mt-0.5">
                <Star size={11} className="fill-[#E8A838] text-[#E8A838]" />
                <span className="text-[12px] font-bold">{rating.toFixed(2)}</span>
              </div>
            )}
          </div>

          {/* Location */}
          <p className="text-[12px] text-[#999] mb-1 truncate">
            {item.city}, {item.country}
          </p>
          <p className="text-[11px] text-[#bbb] mb-3 truncate">
            {item.maxCapacity} guest{item.maxCapacity !== 1 ? 's' : ''}
            {' · '}
            {(item.bedrooms ?? 1) === 0 ? 'Studio' : `${item.bedrooms ?? 1} bd`}
            {' · '}
            {item.beds ?? 1} bed{(item.beds ?? 1) !== 1 ? 's' : ''}
            {' · '}
            {item.bathrooms ?? 1} ba
          </p>

          {/* Footer */}
          <div className="mt-auto pt-3 border-t border-[#F0EDE9] flex items-center justify-between">
            <div>
              <span className="text-[17px] font-black text-[#1E1E1E]" style={{ fontFamily: 'var(--font-display)' }}>
                ${Math.round(item.pricePerNight)}
              </span>
              <span className="text-[12px] text-[#aaa] ml-1">/ night</span>
            </div>
            <span className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#6E1E2A] underline underline-offset-2 group-hover:no-underline transition-all">
              Explore →
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}

// ── Skeleton ──────────────────────────────────────────────────────────────────
export function PropertyCardSkeleton() {
  return (
    <div className="bg-white border border-[#E8E4DE] rounded-xl overflow-hidden flex flex-col h-full">
      <div className="aspect-[16/10] skeleton-shimmer" />
      <div className="p-4 flex flex-col flex-1 gap-2.5">
        <div className="h-2.5 w-16 rounded skeleton-shimmer" />
        <div className="h-[42px] w-3/4 rounded skeleton-shimmer" />
        <div className="h-3 w-1/2 rounded skeleton-shimmer" />
        <div className="h-3 w-1/3 rounded skeleton-shimmer" />
        <div className="mt-auto pt-3 border-t border-[#F0EDE9] flex justify-between">
          <div className="h-5 w-16 rounded skeleton-shimmer" />
          <div className="h-3 w-12 rounded skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
}
