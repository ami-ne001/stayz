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

