import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

interface AddressComponentV4 {
  longText?: string;
  shortText?: string;
  types?: string[];
}

interface AddressComponentLegacy {
  long_name?: string;
  short_name?: string;
  types?: string[];
}

interface NormalizedGeocodeResult {
  formattedAddress: string;
  streetAddress: string;
  district: string;
  city: string;
  postalCode: string;
  country: string;
  placeId: string;
  lat: number;
  lng: number;
}

function getMapsApiKey(): string {
  return (
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    ''
  );
}

function pickComponentV4(
  components: AddressComponentV4[] | undefined,
  candidateTypes: string[]
): string {
  if (!components) return '';
  for (const type of candidateTypes) {
    const found = components.find((c) => c.types?.includes(type));
    if (found?.longText) return found.longText;
  }
  return '';
}

function pickComponentLegacy(
  components: AddressComponentLegacy[] | undefined,
  candidateTypes: string[]
): string {
  if (!components) return '';
  for (const type of candidateTypes) {
    const found = components.find((c) => c.types?.includes(type));
    if (found?.long_name) return found.long_name;
  }
  return '';
}

function normalizeV4Result(
  raw: {
    placeId?: string;
    formattedAddress?: string;
    addressComponents?: AddressComponentV4[];
    location?: { latitude?: number; longitude?: number };
  },
  fallbackLat: number,
  fallbackLng: number
): NormalizedGeocodeResult {
  const comps = raw.addressComponents;
  const streetNumber = pickComponentV4(comps, ['street_number']);
  const route = pickComponentV4(comps, ['route']);
  const premise = pickComponentV4(comps, ['premise', 'subpremise']);
  const streetParts = [streetNumber, route].filter(Boolean).join(' ');
  const streetAddress =
    streetParts ||
    premise ||
    (raw.formattedAddress ? raw.formattedAddress.split(',')[0].trim() : '');

  const district =
    pickComponentV4(comps, [
      'neighborhood',
      'sublocality_level_1',
      'sublocality',
      'administrative_area_level_2',
    ]) || 'Kuala Lumpur';
  const city =
    pickComponentV4(comps, ['locality', 'administrative_area_level_1']) ||
    'Kuala Lumpur';
  const postalCode = pickComponentV4(comps, ['postal_code']);
  const country = pickComponentV4(comps, ['country']);

  return {
    formattedAddress: raw.formattedAddress || streetAddress,
    streetAddress,
    district,
    city,
    postalCode,
    country,
    placeId: raw.placeId || '',
    lat: raw.location?.latitude ?? fallbackLat,
    lng: raw.location?.longitude ?? fallbackLng,
  };
}

function normalizeLegacyResult(
  raw: {
    place_id?: string;
    formatted_address?: string;
    address_components?: AddressComponentLegacy[];
    geometry?: { location?: { lat?: number; lng?: number } };
  },
  fallbackLat: number,
  fallbackLng: number
): NormalizedGeocodeResult {
  const comps = raw.address_components;
  const streetNumber = pickComponentLegacy(comps, ['street_number']);
  const route = pickComponentLegacy(comps, ['route']);
  const premise = pickComponentLegacy(comps, ['premise', 'subpremise']);
  const streetParts = [streetNumber, route].filter(Boolean).join(' ');
  const streetAddress =
    streetParts ||
    premise ||
    (raw.formatted_address ? raw.formatted_address.split(',')[0].trim() : '');

  const district =
    pickComponentLegacy(comps, [
      'neighborhood',
      'sublocality_level_1',
      'sublocality',
      'administrative_area_level_2',
    ]) || 'Kuala Lumpur';
  const city =
    pickComponentLegacy(comps, ['locality', 'administrative_area_level_1']) ||
    'Kuala Lumpur';
  const postalCode = pickComponentLegacy(comps, ['postal_code']);
  const country = pickComponentLegacy(comps, ['country']);

  return {
    formattedAddress: raw.formatted_address || streetAddress,
    streetAddress,
    district,
    city,
    postalCode,
    country,
    placeId: raw.place_id || '',
    lat: raw.geometry?.location?.lat ?? fallbackLat,
    lng: raw.geometry?.location?.lng ?? fallbackLng,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/maps-config', (_req, res) => {
    res.json({ apiKey: getMapsApiKey() });
  });

  app.get('/api/reverse-geocode', async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({ error: { message: 'Valid lat and lng query parameters are required.' } });
      return;
    }

    const apiKey = getMapsApiKey();
    if (!apiKey) {
      res.status(503).json({
        error: {
          status: 'KEY_MISSING',
          message: 'Google Maps API key is not configured on the server.',
        },
      });
      return;
    }

    try {
      const v4Url = new URL('https://geocode.googleapis.com/v4/geocode/location');
      v4Url.searchParams.set('location.latitude', String(lat));
      v4Url.searchParams.set('location.longitude', String(lng));
      v4Url.searchParams.set('languageCode', 'en');

      const v4Response = await fetch(v4Url.toString(), {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'results.placeId,results.formattedAddress,results.addressComponents,results.location,results.types',
          'X-Goog-Maps-Solution-ID': SOLUTION_ID,
        },
      });

      if (v4Response.status === 429) {
        res.status(429).json({
          error: {
            status: 'RESOURCE_EXHAUSTED',
            message: 'Google Maps reverse geocoding quota reached.',
          },
        });
        return;
      }

      if (v4Response.ok) {
        const v4Data = (await v4Response.json()) as {
          results?: Array<{
            placeId?: string;
            formattedAddress?: string;
            addressComponents?: AddressComponentV4[];
            location?: { latitude?: number; longitude?: number };
          }>;
        };
        const first = v4Data.results?.[0];
        if (first) {
          res.json({ result: normalizeV4Result(first, lat, lng) });
          return;
        }
      }

      // Fallback to Geocoding REST JSON endpoint if v4 returns empty or non-enabled status
      const restUrl = new URL('https://maps.googleapis.com/maps/api/geocode/json');
      restUrl.searchParams.set('latlng', `${lat},${lng}`);
      restUrl.searchParams.set('language', 'en');
      restUrl.searchParams.set('key', apiKey);

      const restResponse = await fetch(restUrl.toString());
      if (restResponse.status === 429) {
        res.status(429).json({
          error: {
            status: 'RESOURCE_EXHAUSTED',
            message: 'Google Maps reverse geocoding quota reached.',
          },
        });
        return;
      }

      const restData = (await restResponse.json()) as {
        status?: string;
        error_message?: string;
        results?: Array<{
          place_id?: string;
          formatted_address?: string;
          address_components?: AddressComponentLegacy[];
          geometry?: { location?: { lat?: number; lng?: number } };
        }>;
      };

      if (restData.status === 'OVER_QUERY_LIMIT') {
        res.status(429).json({
          error: {
            status: 'RESOURCE_EXHAUSTED',
            message: 'Google Maps reverse geocoding quota reached.',
          },
        });
        return;
      }

      const firstRest = restData.results?.[0];
      if (!firstRest) {
        res.json({
          result: null,
          error: {
            status: 'NOT_FOUND',
            message: restData.error_message || 'No street address found near those coordinates.',
          },
        });
        return;
      }

      res.json({ result: normalizeLegacyResult(firstRest, lat, lng) });
    } catch (error) {
      res.status(502).json({
        error: {
          status: 'UPSTREAM_ERROR',
          message:
            error instanceof Error
              ? error.message
              : 'Unable to contact Google Geocoding API.',
        },
      });
    }
  });

  app.get('/api/geocode', async (req, res) => {
    const address = String(req.query.address || '').trim();
    if (!address) {
      res.status(400).json({ error: { message: 'Address query parameter is required.' } });
      return;
    }

    const apiKey = getMapsApiKey();
    if (!apiKey) {
      res.status(503).json({
        error: {
          status: 'KEY_MISSING',
          message: 'Google Maps API key is not configured on the server.',
        },
      });
      return;
    }

    try {
      // Try Geocoding v4 address endpoint first
      const v4Url = new URL(
        `https://geocode.googleapis.com/v4/geocode/address/${encodeURIComponent(address)}`
      );
      v4Url.searchParams.set('languageCode', 'en');
      v4Url.searchParams.set('regionCode', 'MY');

      const v4Response = await fetch(v4Url.toString(), {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'results.placeId,results.formattedAddress,results.addressComponents,results.location,results.types',
          'X-Goog-Maps-Solution-ID': SOLUTION_ID,
        },
      });

      if (v4Response.status === 429) {
        res.status(429).json({
          error: {
            status: 'RESOURCE_EXHAUSTED',
            message: 'Google Maps geocoding quota reached.',
          },
        });
        return;
      }

      if (v4Response.ok) {
        const v4Data = (await v4Response.json()) as {
          results?: Array<{
            placeId?: string;
            formattedAddress?: string;
            addressComponents?: AddressComponentV4[];
            location?: { latitude?: number; longitude?: number };
          }>;
        };
        const first = v4Data.results?.[0];
        if (first) {
          res.json({ result: normalizeV4Result(first, 3.1579, 101.7116) });
          return;
        }
      }

      const restUrl = new URL('https://maps.googleapis.com/maps/api/geocode/json');
      restUrl.searchParams.set('address', address);
      restUrl.searchParams.set('region', 'my');
      restUrl.searchParams.set('language', 'en');
      restUrl.searchParams.set('key', apiKey);

      const restResponse = await fetch(restUrl.toString());
      if (restResponse.status === 429) {
        res.status(429).json({
          error: {
            status: 'RESOURCE_EXHAUSTED',
            message: 'Google Maps geocoding quota reached.',
          },
        });
        return;
      }

      const restData = (await restResponse.json()) as {
        status?: string;
        error_message?: string;
        results?: Array<{
          place_id?: string;
          formatted_address?: string;
          address_components?: AddressComponentLegacy[];
          geometry?: { location?: { lat?: number; lng?: number } };
        }>;
      };

      if (restData.status === 'OVER_QUERY_LIMIT') {
        res.status(429).json({
          error: {
            status: 'RESOURCE_EXHAUSTED',
            message: 'Google Maps geocoding quota reached.',
          },
        });
        return;
      }

      const firstRest = restData.results?.[0];
      if (!firstRest) {
        res.json({
          result: null,
          error: {
            status: 'NOT_FOUND',
            message: restData.error_message || 'No matching location found for that address.',
          },
        });
        return;
      }

      res.json({
        result: normalizeLegacyResult(
          firstRest,
          firstRest.geometry?.location?.lat ?? 3.1579,
          firstRest.geometry?.location?.lng ?? 101.7116
        ),
      });
    } catch (error) {
      res.status(502).json({
        error: {
          status: 'UPSTREAM_ERROR',
          message:
            error instanceof Error
              ? error.message
              : 'Unable to contact Google Geocoding API.',
        },
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Zurely server listening on http://localhost:${PORT}`);
  });
}

void startServer();
