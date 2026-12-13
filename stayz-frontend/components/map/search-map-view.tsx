'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState, useEffect } from 'react';
import { Loader2, Maximize2, Minimize2, X } from 'lucide-react';
import { nominatimSearch } from '@/lib/nominatim';
import type { AccommodationResponse } from '@/types';
import type { MapMarker } from '@/components/map/leaflet-map';

const LeafletMap = dynamic(
  () => import('@/components/map/leaflet-map').then((m) => m.LeafletMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full bg-stone-100 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-stone-400">
          <Loader2 className="w-8 h-8 animate-spin text-burgundy" />
          <span className="text-xs font-medium">Loading interactive map…</span>
        </div>
      </div>
    ),
  }
);

// Known coordinates for quick offline resolution without waiting for Nominatim
const KNOWN_CITY_COORDS: Record<string, [number, number]> = {
  casablanca: [33.5731, -7.5898],
  marrakech: [31.6295, -7.9811],
  rabat: [34.0209, -6.8416],
  tangier: [35.7595, -5.834],
  agadir: [30.4278, -9.5981],
  paris: [48.8566, 2.3522],
  london: [51.5074, -0.1278],
  'new york': [40.7128, -74.006],
  rome: [41.9028, 12.4964],
  barcelona: [41.3879, 2.1699],
  tokyo: [35.6762, 139.6503],
  sydney: [-33.8688, 151.2093],
  dubai: [25.2048, 55.2708],
  bali: [-8.4095, 115.1889],
  amsterdam: [52.3676, 4.9041],
  berlin: [52.52, 13.405],
};

function getJitter(id: number) {
  // Deterministic radial jitter so markers in the same city don't stack directly on top of each other
  const angle = id * 137.5 * (Math.PI / 180);
  const radius = 0.003 + ((id * 37) % 50) * 0.00015;
  return {
    latOffset: Math.sin(angle) * radius,
    lonOffset: Math.cos(angle) * radius,
  };
}

interface SearchMapViewProps {
  results: AccommodationResponse[];
  city?: string;
  hoveredId?: number | null;
  onHoverStay?: (id: number | null) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onCloseMap?: () => void;
  queryString?: string;
}

export function SearchMapView({
  results,
  city = '',
  hoveredId = null,
  onHoverStay,
  isFullscreen = false,
  onToggleFullscreen,
  onCloseMap,
  queryString,
}: SearchMapViewProps) {
  const [center, setCenter] = useState<[number, number] | null>(null);
  const [geocoding, setGeocoding] = useState(false);

  // Determine initial center
  useEffect(() => {
    // 1. Try results with valid lat/lon
    const withCoords = results.find(
      (r) => r.latitude != null && r.longitude != null && !isNaN(r.latitude) && !isNaN(r.longitude)
    );
    if (withCoords && withCoords.latitude != null && withCoords.longitude != null) {
      setCenter([withCoords.latitude, withCoords.longitude]);
      return;
    }

    // 2. Check known city coords
    const normalizedCity = city.trim().toLowerCase();
    if (normalizedCity && KNOWN_CITY_COORDS[normalizedCity]) {
      setCenter(KNOWN_CITY_COORDS[normalizedCity]);
      return;
    }

    // 3. Fall back to Nominatim search for the city if provided
    if (normalizedCity) {
      setGeocoding(true);
      nominatimSearch(city, 1)
        .then((places) => {
          if (places.length > 0) {
            setCenter([parseFloat(places[0].lat), parseFloat(places[0].lon)]);
          } else {
            // Default fallback
            setCenter([33.5731, -7.5898]);
          }
        })
        .catch(() => {
          setCenter([33.5731, -7.5898]);
        })
        .finally(() => {
          setGeocoding(false);
        });
      return;
    }

    // 4. Default fallback (Casablanca / Morocco hub)
    setCenter([33.5731, -7.5898]);
  }, [city, results]);

  // Build markers with fallback coordinates & jitter
  const markers: MapMarker[] = useMemo(() => {
    return results.map((r) => {
      let lat = r.latitude;
      let lon = r.longitude;

      // If lat/lon missing on accommodation, resolve via city
      if (lat == null || lon == null || isNaN(lat) || isNaN(lon)) {
        const itemCity = (r.city || city || '').trim().toLowerCase();
        const fallback = KNOWN_CITY_COORDS[itemCity] || [33.5731, -7.5898];
        const { latOffset, lonOffset } = getJitter(r.id);
        lat = fallback[0] + latOffset;
        lon = fallback[1] + lonOffset;
      }

      return {
        id: r.id,
        lat,
        lon,
        price: r.pricePerNight,
        cardData: {
          id: r.id,
          title: r.title,
          photoUrl: r.photoUrls?.[0],
          pricePerNight: r.pricePerNight,
          averageRating: r.averageRating,
          city: r.city,
          href: queryString ? `/accommodations/${r.id}?${queryString}` : `/accommodations/${r.id}`,
        },
      };
    });
  }, [results, city]);

  if (geocoding || !center) {
    return (
      <div className="w-full h-full min-h-[500px] rounded-3xl bg-stone-100 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-stone-400">
          <Loader2 className="w-8 h-8 animate-spin text-burgundy" />
          <span className="text-xs font-semibold text-stone-500">Locating stays on map…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative isolate w-full h-full overflow-hidden">
      {/* ── Top Controls (Right) ─────────────────────────────────────────── */}
      <div className="absolute top-4 right-4 z-[500] flex items-center gap-2 pointer-events-auto">
        {onToggleFullscreen && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl shadow-md border text-xs font-bold transition-all hover:scale-105 active:scale-95 cursor-pointer backdrop-blur-xs ${
              isFullscreen
                ? 'bg-charcoal hover:bg-black text-white border-charcoal'
                : 'bg-white/95 hover:bg-white text-charcoal border-stone-200'
            }`}
            title={isFullscreen ? 'Return to split view' : 'Expand full map'}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5 text-white" />
                <span>Return to Split View</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-stone-600" />
                <span>Full Map</span>
              </>
            )}
          </button>
        )}

        {onCloseMap && (
          <button
            type="button"
            onClick={onCloseMap}
            className="p-2 bg-white/95 hover:bg-white text-stone-500 hover:text-stone-800 rounded-2xl shadow-md border border-stone-200 transition-all hover:scale-105 cursor-pointer"
            title="Close map"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* ── Interactive Leaflet Map ───────────────────────────────────────── */}
      <LeafletMap
        center={center}
        zoom={12}
        markers={markers}
        hoveredId={hoveredId}
        onMarkerHover={onHoverStay}
        autoFitBounds={markers.length > 0}
        className="w-full h-full"
        scrollWheelZoom
      />
    </div>
  );
}
