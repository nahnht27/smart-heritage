interface Locatable {
  name: string;
  address: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

/**
 * Web URL that opens a place in Google Maps (or the browser). Coordinates are
 * preferred; the address, then the name, are fallbacks.
 */
export function buildMapsUrl(site: Locatable): string {
  const hasCoordinates =
    typeof site.latitude === 'number' &&
    typeof site.longitude === 'number' &&
    Number.isFinite(site.latitude) &&
    Number.isFinite(site.longitude);

  const query = hasCoordinates
    ? `${site.latitude},${site.longitude}`
    : (site.address?.trim() || site.name).trim();

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
