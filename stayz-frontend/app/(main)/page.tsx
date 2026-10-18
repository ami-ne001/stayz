'use client';

import { useQuery } from '@tanstack/react-query';
import { accommodationsApi } from '@/lib/api';
import { PropertyCard, PropertyCardSkeleton } from '@/components/property/property-card';

// ── Home page ─────────────────────────────────────────────────────────────────
export default function HomePage() {
  const { data: accommodations = [], isLoading } = useQuery({
    queryKey: ['accommodations'],
    queryFn: accommodationsApi.getPublished,
  });

  return (
    <div>
      {/* ── Property grid ── */}
      <section className="max-w-[1360px] mx-auto px-6 py-10">
        <div className="flex items-baseline justify-between mb-7">
          <h2
            className="text-[22px] font-black text-[#1E1E1E]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Places to stay
          </h2>
          <span className="text-[13px] text-[#999]">
            {isLoading ? 'Loading…' : `${accommodations.length} stay${accommodations.length !== 1 ? 's' : ''}`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => <PropertyCardSkeleton key={i} />)
            : accommodations.length > 0
            ? accommodations.map((item) => <PropertyCard key={item.id} item={item} />)
            : (
              <div className="col-span-full py-24 text-center text-[#999]">
                <p className="text-[15px] font-medium">No stays available at the moment.</p>
              </div>
            )}
        </div>
      </section>
    </div>
  );
}
