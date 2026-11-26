import React, { useCallback, useEffect, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  APILoadingStatus,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { Crosshair, Loader2, MapPin, Search } from 'lucide-react';
import { NEIGHBORHOOD_PRESETS } from '../data/seedData';
import type { PropertyListing } from '../types/zurely';

export interface ReverseGeocodePayload {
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

interface PropertyMapProps {
  apiKey: string;
  properties: PropertyListing[];
  selectedPropertyId: string | null;
  draftCoords: { lat: number; lng: number };
  isGeocoding: boolean;
  geocodeError: string | null;
  lastResolvedAddress: string | null;
  onSelectProperty: (propertyId: string) => void;
  onReverseGeocodeCoords: (lat: number, lng: number) => Promise<void>;
  onSearchAddress: (query: string) => Promise<void>;
}

const MapViewportController: React.FC<{
  target: { lat: number; lng: number };
}> = ({ target }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    map.panTo(target);
  }, [map, target.lat, target.lng]);

  return null;
};

const MapStatusWatcher: React.FC = () => {
  const status = useApiLoadingStatus();

  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  }, [status]);

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#f6f8f7]/95 p-6 text-center">
        <MapPin className="w-7 h-7 text-[#0b6b3a] mb-2" aria-hidden="true" />
        <p className="text-sm font-bold text-[#10365c]">
          Interactive map tiles could not be loaded
        </p>
        <p className="text-xs text-[#6b7a87] mt-1 max-w-sm">
          Quick pins and address search resolve coordinates automatically, or enter address details directly on the right.
        </p>
      </div>
    );
  }

  return null;
};

export const PropertyMap: React.FC<PropertyMapProps> = ({
  apiKey,
  properties,
  selectedPropertyId,
  draftCoords,
  isGeocoding,
  geocodeError,
  lastResolvedAddress,
  onSelectProperty,
  onReverseGeocodeCoords,
  onSearchAddress,
}) => {
  const [addressQuery, setAddressQuery] = useState('');
  const [locatingUser, setLocatingUser] = useState(false);

  const handleMapClick = useCallback(
    (ev: { detail: { latLng?: { lat: number; lng: number } | null } }) => {
      const latLng = ev.detail?.latLng;
      if (!latLng) return;
      void onReverseGeocodeCoords(latLng.lat, latLng.lng);
    },
    [onReverseGeocodeCoords]
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetQuery = addressQuery.trim() || 'Bangsar Baru';
    if (!addressQuery.trim()) {
      setAddressQuery(targetQuery);
    }
    void onSearchAddress(targetQuery);
  };

  const handleUseCurrentLocation = () => {
    const klccFallback = NEIGHBORHOOD_PRESETS[3] || NEIGHBORHOOD_PRESETS[0];
    if (!navigator.geolocation) {
      void onReverseGeocodeCoords(klccFallback.lat, klccFallback.lng);
      return;
    }
    setLocatingUser(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingUser(false);
        void onReverseGeocodeCoords(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setLocatingUser(false);
        void onReverseGeocodeCoords(klccFallback.lat, klccFallback.lng);
      },
      { timeout: 3500 }
    );
  };

  return (
    <div className="bg-white border border-[#e9eeeb] rounded-2xl overflow-hidden flex flex-col h-full">
      {/* Map Controls Header */}
      <div className="p-4 border-b border-[#e9eeeb] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#10365c]">
              Pinpoint & Reverse Geocode Address
            </h2>
            <p className="text-xs text-[#6b7a87] mt-0.5">
              Click anywhere on the map or drag the green pin to auto-fill Malaysian address fields.
            </p>
          </div>
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={locatingUser || isGeocoding}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#10365c] bg-[#f2f5f3] hover:bg-[#eaf4ee] hover:text-[#0b6b3a] rounded-[9px] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Crosshair className="w-3.5 h-3.5 text-[#0b6b3a]" aria-hidden="true" />
            <span>{locatingUser ? 'Locating...' : 'My Location'}</span>
          </button>
        </div>

        {/* Search Address / Landmark Bar */}
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="w-3.5 h-3.5 text-[#6b7a87] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Search street or landmark to locate on map"
              value={addressQuery}
              onChange={(e) => setAddressQuery(e.target.value)}
              placeholder="Jump to street, postcode, or landmark (e.g. Bangsar Baru)"
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#f6f8f7] border border-[#d6deda] rounded-[9px] text-[#10365c] placeholder:text-[#6b7a87] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
            />
          </div>
          <button
            type="submit"
            disabled={isGeocoding}
            className="px-3.5 py-1.5 text-xs font-bold text-white bg-[#10365c] hover:bg-[#0b2744] rounded-[9px] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            Locate
          </button>
        </form>

        {/* Quick Neighborhood Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-[#6b7a87] mr-1">Quick pin:</span>
          {NEIGHBORHOOD_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => void onReverseGeocodeCoords(preset.lat, preset.lng)}
              className="px-2.5 py-1 text-xs font-semibold text-[#33475b] hover:text-[#0b6b3a] bg-[#f2f5f3] hover:bg-[#eaf4ee] rounded-[7px] transition-colors whitespace-nowrap"
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Google Map Canvas */}
      <div className="relative w-full h-[360px] lg:h-auto lg:min-h-[450px] lg:flex-1 bg-[#f2f5f3]">
        {apiKey ? (
          <APIProvider apiKey={apiKey} language="en" region="MY">
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={draftCoords}
              defaultZoom={13}
              gestureHandling="greedy"
              disableDefaultUI={false}
              streetViewControl={false}
              mapTypeControl={false}
              onClick={handleMapClick}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              className="w-full h-full"
            >
              <MapViewportController target={draftCoords} />
              <MapStatusWatcher />

              {/* Existing Property Markers */}
              {properties.map((prop) => {
                const isSelected = prop.id === selectedPropertyId;
                return (
                  <AdvancedMarker
                    key={prop.id}
                    position={{ lat: prop.lat, lng: prop.lng }}
                    title={`${prop.title} — ${prop.streetAddress}`}
                    onClick={() => onSelectProperty(prop.id)}
                  >
                    <Pin
                      background={isSelected ? '#0b6b3a' : '#10365c'}
                      borderColor={isSelected ? '#074d29' : '#0a2440'}
                      glyphColor="#FFFFFF"
                    />
                  </AdvancedMarker>
                );
              })}

              {/* Draggable Reverse-Geocode Draft Pin */}
              <AdvancedMarker
                position={draftCoords}
                draggable
                title="Drag or click map to reverse geocode"
                onDragEnd={(ev) => {
                  const lat = ev.latLng?.lat();
                  const lng = ev.latLng?.lng();
                  if (typeof lat === 'number' && typeof lng === 'number') {
                    void onReverseGeocodeCoords(lat, lng);
                  }
                }}
              >
                <Pin
                  background="#2dcc70"
                  borderColor="#0b6b3a"
                  glyphColor="#10365c"
                />
              </AdvancedMarker>
            </GoogleMap>
          </APIProvider>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <MapPin className="w-7 h-7 text-[#0b6b3a] mb-2" aria-hidden="true" />
            <p className="text-sm font-bold text-[#10365c]">
              Loading Google Maps workspace...
            </p>
            <p className="text-xs text-[#6b7a87] mt-1">
              Use the quick area buttons above or search an address to reverse geocode.
            </p>
          </div>
        )}
      </div>

      {/* Live Reverse-Geocode Status Bar */}
      <div className="px-4 py-3 bg-[#f6f8f7] border-t border-[#e9eeeb] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          {isGeocoding ? (
            <>
              <Loader2 className="w-3.5 h-3.5 text-[#0b6b3a] animate-spin shrink-0" aria-hidden="true" />
              <span className="text-[#10365c] font-semibold">Reverse geocoding coordinates...</span>
            </>
          ) : geocodeError ? (
            <span className="text-[#d14343] font-semibold">{geocodeError}</span>
          ) : lastResolvedAddress ? (
            <span className="text-[#33475b] truncate">
              <strong className="font-bold text-[#0b6b3a]">Resolved:</strong>{' '}
              {lastResolvedAddress}
            </span>
          ) : (
            <span className="text-[#6b7a87]">
              Click map or select a quick pin to reverse geocode
            </span>
          )}
        </div>
        <div className="font-mono text-[#6b7a87] tabular-nums whitespace-nowrap shrink-0">
          {draftCoords.lat.toFixed(5)}, {draftCoords.lng.toFixed(5)}
        </div>
      </div>
    </div>
  );
};
