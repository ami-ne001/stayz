// ── Nominatim (OpenStreetMap geocoder) helpers ───────────────────────────────
// Free, no API key required. Rate limit: 1 req/sec on public instance.

export interface NominatimPlace {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address: {
    house_number?: string;
    road?: string;
    neighbourhood?: string;
    suburb?: string;
    city?: string;
    town?: string;
    village?: string;
    city_district?: string;
    municipality?: string;
    county?: string;
    state?: string;
    postcode?: string;
    country?: string;
    country_code?: string;
  };
  type: string;
  class: string;
}

/** Search for places by free-text query. Returns up to `limit` results. */
export async function nominatimSearch(
  query: string,
  limit = 6
): Promise<NominatimPlace[]> {
  if (!query.trim()) return [];
  const params = new URLSearchParams({
    q: query,
    format: 'json',
    addressdetails: '1',
    limit: String(limit),
  });
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?${params}`,
    {
      headers: {
        'Accept-Language': 'en',
        'User-Agent': 'Stayz/1.0 (stayz-app)',
      },
    }
  );
  if (!res.ok) return [];
  return res.json();
}

/** Reverse geocode lat/lng to a place. */
export async function nominatimReverse(
  lat: number,
  lon: number
): Promise<NominatimPlace | null> {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    format: 'json',
    addressdetails: '1',
  });
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?${params}`,
    {
      headers: {
        'Accept-Language': 'en',
        'User-Agent': 'Stayz/1.0 (stayz-app)',
      },
    }
  );
  if (!res.ok) return null;
  return res.json();
}

/** Geocode an address string to { lat, lon }. Returns null on failure. */
export async function geocodeAddress(
  address: string,
  city: string,
  country: string
): Promise<{ lat: number; lon: number } | null> {
  const query = [address, city, country].filter(Boolean).join(', ');
  const results = await nominatimSearch(query, 1);
  if (!results.length) return null;
  return { lat: parseFloat(results[0].lat), lon: parseFloat(results[0].lon) };
}

/** Extract a human-friendly city name from a Nominatim place. */
export function extractCity(place: NominatimPlace): string {
  const a = place.address;
  return (
    a.city ||
    a.town ||
    a.village ||
    a.suburb ||
    a.city_district ||
    a.municipality ||
    a.county ||
    a.state ||
    ''
  );
}

/** Search Nominatim for destination suggestions, prioritizing cities/places and deduplicating by City + Country. */
export async function nominatimSearchDestinations(
  query: string,
  limit = 6
): Promise<NominatimPlace[]> {
  const raw = await nominatimSearch(query, limit * 3);
  if (!raw.length) return [];

  const scorePlace = (p: NominatimPlace) => {
    if (p.class === 'place' && ['city', 'town', 'village'].includes(p.type)) return 0;
    if (p.class === 'boundary' && p.type === 'administrative') return 1;
    if (p.class === 'place') return 2;
    return 3;
  };

  const sorted = [...raw].sort((a, b) => scorePlace(a) - scorePlace(b));
  const seen = new Set<string>();
  const deduped: NominatimPlace[] = [];

  for (const place of sorted) {
    const cityName = extractCity(place).trim();
    const country = (place.address?.country || '').trim();
    const label = (cityName || place.display_name.split(',')[0] || '').trim();
    if (!label) continue;

    const key = `${label.toLowerCase()}|${country.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(place);
    if (deduped.length >= limit) break;
  }

  return deduped;
}

/** Extract a human-friendly street address line from a Nominatim place. */
export function extractStreetAddress(place: NominatimPlace): string {
  const a = place.address;
  const parts = [a.house_number, a.road].filter(Boolean);
  if (parts.length > 0) return parts.join(' ');
  if (a.road) return a.road;
  if (a.suburb) return a.suburb;
  if (a.neighbourhood) return a.neighbourhood;
  return place.display_name.split(',')[0] || '';
}

interface PhotonFeature {
  properties?: {
    name?: string;
    city?: string;
    country?: string;
  };
}

/**
 * Search for cities using Photon (OpenStreetMap typeahead) with Nominatim fallback.
 * Returns deduplicated strings formatted as "City, Country".
 */
export async function searchCities(
  query: string,
  limit = 8,
  signal?: AbortSignal
): Promise<string[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const seen = new Set<string>();
  const results: string[] = [];

  try {
    const params = new URLSearchParams({
      q,
      lang: 'en',
      limit: String(limit * 2),
      layer: 'city',
    });
    const res = await fetch(`https://photon.komoot.io/api/?${params}`, { signal });
    if (res.ok) {
      const data: { features?: PhotonFeature[] } = await res.json();
      for (const f of data.features ?? []) {
        const props = f.properties;
        if (!props) continue;
        const cityName = (props.name || props.city || '').trim();
        const country = (props.country || '').trim();
        if (!cityName || !country) continue;
        const formatted =
          cityName.toLowerCase() === country.toLowerCase()
            ? country
            : `${cityName}, ${country}`;
        if (!seen.has(formatted.toLowerCase())) {
          seen.add(formatted.toLowerCase());
          results.push(formatted);
          if (results.length >= limit) return results;
        }
      }
      if (results.length > 0) return results;
    }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') return [];
  }

  try {
    const places = await nominatimSearch(q, limit);
    for (const p of places) {
      const cityName = extractCity(p).trim();
      const country = (p.address?.country || '').trim();
      if (!cityName || !country) continue;
      const formatted = `${cityName}, ${country}`;
      if (!seen.has(formatted.toLowerCase())) {
        seen.add(formatted.toLowerCase());
        results.push(formatted);
        if (results.length >= limit) break;
      }
    }
  } catch {
    // Ignore network error
  }

  return results;
}

