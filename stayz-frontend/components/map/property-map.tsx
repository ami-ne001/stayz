'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { geocodeAddress } from '@/lib/nominatim';

const LeafletMap = dynamic(
  () => import('@/components/map/leaflet-map').then((m) => m.LeafletMap),
  { ssr: false, loading: () => <div className="w-full h-72 rounded-2xl bg-stone-100 animate-pulse" /> }
);

interface PropertyMapProps {
  lat?: number | null;
  lon?: number | null;
  address: string;
  city: string;
  country: string;
}

export function PropertyMap({ lat, lon, address, city, country }: PropertyMapProps) {
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(
    lat != null && lon != null ? { lat, lon } : null
  );
  const [loading, setLoading] = useState(!coords);

  useEffect(() => {
    if (coords) return;
    geocodeAddress(address, city, country).then((result) => {
      setCoords(result);
      setLoading(false);
    });
  }, [address, city, country, coords]);

  if (loading) {
    return <div className="w-full h-72 rounded-2xl bg-stone-100 animate-pulse" />;
  }

  if (!coords) {
    return (
      <div className="w-full h-40 rounded-2xl bg-stone-50 border border-stone-200 flex flex-col items-center justify-center gap-2 text-stone-400">
        <MapPin className="w-6 h-6" />
        <span className="text-sm">Map unavailable for this location</span>
      </div>
    );
  }

  const osmUrl = `https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lon}&zoom=15`;

  return (
    // Plain div — no anchor wrapper, so clicks on the map pan freely
    <div className="relative isolate z-0 rounded-2xl overflow-hidden">
      <LeafletMap
        center={[coords.lat, coords.lon]}
        zoom={15}
        markers={[{
          lat: coords.lat,
          lon: coords.lon,
          popup: `<strong>${address}</strong><br/>${city}, ${country}`,
        }]}
        className="w-full h-72 rounded-2xl"
        scrollWheelZoom={false}
      />
      {/* Floating "Open in map" button — isolated from map interactions */}
      <a
        href={osmUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="absolute bottom-3 left-3 z-10 bg-white/95 hover:bg-white text-[11px] font-semibold text-stone-700 hover:text-[#6E1E2A] px-2.5 py-1.5 rounded-lg shadow-md transition-colors flex items-center gap-1.5"
      >
        <MapPin className="w-3 h-3 text-[#6E1E2A]" />
        Open in map
      </a>
    </div>
  );
}
