'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { accommodationsApi } from '@/lib/api';
import { PropertyCard, PropertyCardSkeleton } from '@/components/property/property-card';
import type { PropertyType } from '@/types';

// ── Category tabs ─────────────────────────────────────────────────────────────
type Tab = { label: string; value: PropertyType | 'ALL' };
const TABS: Tab[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Apartments', value: 'APARTMENT' },
  { label: 'Houses', value: 'HOUSE' },
  { label: 'Villas', value: 'VILLA' },
  { label: 'Studios', value: 'STUDIO' },
];

// ── Home page ─────────────────────────────────────────────────────────────────
export default function HomePage() {
  const [activeTab, setActiveTab] = useState<PropertyType | 'ALL'>('ALL');

  const { data: accommodations = [], isLoading } = useQuery({
    queryKey: ['accommodations'],
    queryFn: accommodationsApi.getPublished,
  });

  const filtered =
    activeTab === 'ALL'
      ? accommodations
      : accommodations.filter((a) => a.propertyType === activeTab);

  return (
    <div>
      {/* ── Category toolbar ── */}
      <div className="sticky top-16 z-40 bg-white border-b border-[#EBEBEB]">
        <div className="max-w-[1360px] mx-auto px-6 h-13 flex items-center gap-0">
          {/* Tabs */}
          <div className="flex items-stretch flex-1 overflow-x-auto scrollbar-none h-13">
            {TABS.map((tab) => (
              <button
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                className={`flex-shrink-0 px-4 h-full text-[13px] border-b-2 transition-all whitespace-nowrap font-medium ${
                  activeTab === tab.value
                    ? 'font-bold text-[#1E1E1E] border-[#6E1E2A]'
                    : 'text-[#888] border-transparent hover:text-[#1E1E1E]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {/* Divider + Filter */}
          <div className="flex items-center gap-2 pl-3 flex-shrink-0">
            <div className="w-px h-6 bg-[#E0DBD4]" />
            <Link
              href="/search"
              className="flex items-center gap-1.5 text-[13px] font-semibold text-[#1E1E1E] border-[1.5px] border-[#E0DBD4] px-3 py-1.5 rounded-md hover:border-[#6E1E2A] hover:text-[#6E1E2A] hover:bg-[#FBF5F0] transition-all"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="8" y1="12" x2="16" y2="12" />
                <line x1="11" y1="18" x2="13" y2="18" />
              </svg>
              Search & Filter
            </Link>
          </div>
        </div>
      </div>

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
            {isLoading ? 'Loading…' : `${filtered.length} stay${filtered.length !== 1 ? 's' : ''}`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => <PropertyCardSkeleton key={i} />)
            : filtered.length > 0
            ? filtered.map((item) => <PropertyCard key={item.id} item={item} />)
            : (
              <div className="col-span-full py-24 text-center text-[#999]">
                <p className="text-[15px] font-medium">No stays found for this category.</p>
                <button
                  onClick={() => setActiveTab('ALL')}
                  className="mt-3 text-[13px] text-[#6E1E2A] font-semibold underline underline-offset-2"
                >
                  View all
                </button>
              </div>
            )}
        </div>
      </section>

    </div>
  );
}
