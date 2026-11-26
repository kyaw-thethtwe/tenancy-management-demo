import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  FileSignature,
  GripVertical,
  MapPin,
  Pencil,
  Plus,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { NEIGHBORHOOD_PRESETS } from '../data/seedData';
import type {
  Lead,
  ListingMode,
  Owner,
  PropertyListing,
  PropertyType,
  TenancyAgreementDraft,
} from '../types/zurely';
import { matchListingToLeads } from '../utils/matching';
import {
  buildTenancyAgreementDraft,
  computeLeaseEndDate,
  estimateStampDuty,
} from '../utils/taBuilder';
import { PropertyMap, type ReverseGeocodePayload } from './PropertyMap';

interface PropertiesPageProps {
  apiKey: string;
  properties: PropertyListing[];
  owners: Owner[];
  leads: Lead[];
  taDrafts: TenancyAgreementDraft[];
  selectedPropertyId: string | null;
  preselectedLeadId: string | null;
  preselectedOwnerId: string | null;
  focusTaSectionToken: number;
  onSelectPropertyId: (id: string | null) => void;
  onSaveProperty: (
    payload: Omit<PropertyListing, 'id' | 'createdAt'>,
    existingId: string | null
  ) => PropertyListing;
  onAddTaDraft: (draft: TenancyAgreementDraft) => void;
  onViewTaDraft: (draft: TenancyAgreementDraft) => void;
}

type PageViewMode = 'workspace' | 'listing-form';

const FEATURE_OPTIONS = [
  'Pet-friendly',
  'Balcony',
  'Near MRT',
  'Furnished',
  'Unfurnished',
  'Parking',
  'Pool & Gym',
  'River / Sea View',
  'Quiet Street',
  'Near Schools',
  'High Floor',
  'Garden',
];

const DEFAULT_FALLBACK_IMAGE = '/src/assets/images/prop_orchard_condo_1795674643102.jpg';

function resolveStaticReverseGeocode(lat: number, lng: number): ReverseGeocodePayload {
  let nearest = NEIGHBORHOOD_PRESETS[0];
  let bestDist = Infinity;
  for (const preset of NEIGHBORHOOD_PRESETS) {
    const dist = (preset.lat - lat) ** 2 + (preset.lng - lng) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      nearest = preset;
    }
  }
  const streetAddress =
    bestDist < 0.0004
      ? nearest.fallbackStreet
      : `Jalan ${nearest.name} (${lat.toFixed(4)}, ${lng.toFixed(4)})`;

  return {
    formattedAddress: `${streetAddress}, ${nearest.fallbackPostal} ${nearest.fallbackCity}, Malaysia`,
    streetAddress,
    district: nearest.name,
    city: nearest.fallbackCity,
    postalCode: nearest.fallbackPostal,
    country: 'Malaysia',
    placeId: `demo-pin-${nearest.name.toLowerCase().replace(/\s+/g, '-')}`,
    lat,
    lng,
  };
}

function resolveStaticForwardGeocode(
  query: string,
  properties: PropertyListing[]
): ReverseGeocodePayload {
  const q = query.trim().toLowerCase();
  const matchedPreset = NEIGHBORHOOD_PRESETS.find(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.fallbackStreet.toLowerCase().includes(q) ||
      p.fallbackPostal.includes(q)
  );
  if (matchedPreset) {
    return {
      formattedAddress: `${matchedPreset.fallbackStreet}, ${matchedPreset.fallbackPostal} ${matchedPreset.fallbackCity}, Malaysia`,
      streetAddress: matchedPreset.fallbackStreet,
      district: matchedPreset.name,
      city: matchedPreset.fallbackCity,
      postalCode: matchedPreset.fallbackPostal,
      country: 'Malaysia',
      placeId: `demo-search-${matchedPreset.name.toLowerCase().replace(/\s+/g, '-')}`,
      lat: matchedPreset.lat,
      lng: matchedPreset.lng,
    };
  }

  const matchedProp = properties.find(
    (p) =>
      p.title.toLowerCase().includes(q) ||
      p.streetAddress.toLowerCase().includes(q) ||
      p.district.toLowerCase().includes(q) ||
      p.postalCode.includes(q)
  );
  if (matchedProp) {
    return {
      formattedAddress: `${matchedProp.streetAddress}, ${matchedProp.postalCode} ${matchedProp.city}`,
      streetAddress: matchedProp.streetAddress,
      district: matchedProp.district,
      city: matchedProp.city,
      postalCode: matchedProp.postalCode,
      country: 'Malaysia',
      placeId: `demo-prop-${matchedProp.id}`,
      lat: matchedProp.lat,
      lng: matchedProp.lng,
    };
  }

  const fallbackPreset = NEIGHBORHOOD_PRESETS[1] || NEIGHBORHOOD_PRESETS[0];
  return {
    formattedAddress: `${query.trim()}, ${fallbackPreset.fallbackPostal} ${fallbackPreset.fallbackCity}, Malaysia`,
    streetAddress: query.trim(),
    district: fallbackPreset.name,
    city: fallbackPreset.fallbackCity,
    postalCode: fallbackPreset.fallbackPostal,
    country: 'Malaysia',
    placeId: 'demo-search-custom',
    lat: fallbackPreset.lat,
    lng: fallbackPreset.lng,
  };
}

export const PropertiesPage: React.FC<PropertiesPageProps> = ({
  apiKey,
  properties,
  owners,
  leads,
  taDrafts,
  selectedPropertyId,
  preselectedLeadId,
  preselectedOwnerId,
  focusTaSectionToken,
  onSelectPropertyId,
  onSaveProperty,
  onAddTaDraft,
  onViewTaDraft,
}) => {
  const taSectionRef = useRef<HTMLElement | null>(null);

  const activeProperty = useMemo(
    () => properties.find((p) => p.id === selectedPropertyId) || properties[0] || null,
    [properties, selectedPropertyId]
  );

  // Two-view flow: clean main Properties & TA workspace vs dedicated New / Edit Listing page
  const [viewMode, setViewMode] = useState<PageViewMode>(
    preselectedOwnerId ? 'listing-form' : 'workspace'
  );
  const [isNewMode, setIsNewMode] = useState(Boolean(preselectedOwnerId));

  const [title, setTitle] = useState(activeProperty?.title || '');
  const [listingMode, setListingMode] = useState<ListingMode>(
    activeProperty?.listingMode || 'Rent'
  );
  const [propertyType, setPropertyType] = useState<PropertyType>(
    activeProperty?.propertyType || 'Condo'
  );
  const [streetAddress, setStreetAddress] = useState(
    activeProperty?.streetAddress || ''
  );
  const [unitNumber, setUnitNumber] = useState(activeProperty?.unitNumber || '');
  const [district, setDistrict] = useState(activeProperty?.district || '');
  const [city, setCity] = useState(activeProperty?.city || 'Kuala Lumpur');
  const [postalCode, setPostalCode] = useState(activeProperty?.postalCode || '');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: activeProperty?.lat ?? 3.1124,
    lng: activeProperty?.lng ?? 101.6638,
  });
  const [price, setPrice] = useState(String(activeProperty?.price ?? 2800));
  const [bedrooms, setBedrooms] = useState(String(activeProperty?.bedrooms ?? 3));
  const [bathrooms, setBathrooms] = useState(String(activeProperty?.bathrooms ?? 2));
  const [areaSqft, setAreaSqft] = useState(String(activeProperty?.areaSqft ?? 1180));
  const [ownerId, setOwnerId] = useState<string>(
    preselectedOwnerId || activeProperty?.ownerId || ''
  );
  const [features, setFeatures] = useState<string[]>(
    activeProperty?.features || ['Near MRT', 'Balcony']
  );
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Reverse geocoding state
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [geocodeError, setGeocodeError] = useState<string | null>(null);
  const [lastResolvedAddress, setLastResolvedAddress] = useState<string | null>(null);

  // TA Builder state
  const [taOwnerId, setTaOwnerId] = useState<string>(
    activeProperty?.ownerId || owners[0]?.id || ''
  );
  const [taLeadId, setTaLeadId] = useState<string>(preselectedLeadId || '');
  const [taStartDate, setTaStartDate] = useState('2026-12-01');
  const [taDurationMonths, setTaDurationMonths] = useState(24);
  const [taMonthlyRent, setTaMonthlyRent] = useState(
    String(
      activeProperty?.listingMode === 'Rent' ? activeProperty.price : 2800
    )
  );
  const [taDepositMonths, setTaDepositMonths] = useState(2);
  const [taDiplomaticClause, setTaDiplomaticClause] = useState(true);
  const [taPetClause, setTaPetClause] = useState(false);
  const [taMinorRepairCap, setTaMinorRepairCap] = useState('250');
  const [taCustomRemarks, setTaCustomRemarks] = useState('');
  const [taError, setTaError] = useState<string | null>(null);
  const [dragHoverTarget, setDragHoverTarget] = useState<'owner' | 'lead' | null>(
    null
  );

  // Sync form fields from activeProperty when editing or viewing workspace
  useEffect(() => {
    if (isNewMode || !activeProperty) return;
    setTitle(activeProperty.title);
    setListingMode(activeProperty.listingMode);
    setPropertyType(activeProperty.propertyType);
    setStreetAddress(activeProperty.streetAddress);
    setUnitNumber(activeProperty.unitNumber);
    setDistrict(activeProperty.district);
    setCity(activeProperty.city);
    setPostalCode(activeProperty.postalCode);
    setCoords({ lat: activeProperty.lat, lng: activeProperty.lng });
    setPrice(String(activeProperty.price));
    setBedrooms(String(activeProperty.bedrooms));
    setBathrooms(String(activeProperty.bathrooms));
    setAreaSqft(String(activeProperty.areaSqft));
    setOwnerId(activeProperty.ownerId || '');
    setFeatures(activeProperty.features);

    setTaOwnerId(activeProperty.ownerId || owners[0]?.id || '');
    if (activeProperty.listingMode === 'Rent') {
      setTaMonthlyRent(String(activeProperty.price));
    }
  }, [activeProperty, isNewMode, owners]);

  useEffect(() => {
    if (preselectedOwnerId) {
      setIsNewMode(true);
      setViewMode('listing-form');
      setOwnerId(preselectedOwnerId);
      setTitle('');
      setStreetAddress('');
      setUnitNumber('');
      setDistrict('');
      setCity('Kuala Lumpur');
      setPostalCode('');
      setPrice('2800');
      setBedrooms('3');
      setBathrooms('2');
      setAreaSqft('1150');
      setFeatures(['Near MRT', 'Balcony', 'Furnished']);
      setFormError(null);
      setLastResolvedAddress(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [preselectedOwnerId]);

  useEffect(() => {
    if (preselectedLeadId) {
      setTaLeadId(preselectedLeadId);
    }
  }, [preselectedLeadId]);

  const prevFocusTokenRef = useRef(focusTaSectionToken);
  const didMountScrollRef = useRef(false);

  useEffect(() => {
    if (!didMountScrollRef.current) {
      didMountScrollRef.current = true;
      if (!preselectedOwnerId && focusTaSectionToken > 0) {
        setViewMode('workspace');
        setIsNewMode(false);
        window.setTimeout(() => {
          taSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
      return;
    }

    if (focusTaSectionToken !== prevFocusTokenRef.current) {
      prevFocusTokenRef.current = focusTaSectionToken;
      setViewMode('workspace');
      setIsNewMode(false);
      window.setTimeout(() => {
        taSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  }, [focusTaSectionToken, preselectedOwnerId]);

  const draftListingForMatching: PropertyListing = useMemo(
    () => ({
      id: isNewMode ? 'draft-new' : activeProperty?.id || 'draft-new',
      title: title || 'Draft Property',
      listingMode,
      propertyType,
      streetAddress,
      unitNumber,
      district,
      city,
      postalCode,
      lat: coords.lat,
      lng: coords.lng,
      price: Number(price) || 0,
      bedrooms: Number(bedrooms) || 1,
      bathrooms: Number(bathrooms) || 1,
      areaSqft: Number(areaSqft) || 800,
      features,
      ownerId: ownerId || null,
      imageUrl: activeProperty?.imageUrl || DEFAULT_FALLBACK_IMAGE,
      status: 'Available',
      createdAt: '',
    }),
    [
      isNewMode,
      activeProperty,
      title,
      listingMode,
      propertyType,
      streetAddress,
      unitNumber,
      district,
      city,
      postalCode,
      coords,
      price,
      bedrooms,
      bathrooms,
      areaSqft,
      features,
      ownerId,
    ]
  );

  const potentialLeads = useMemo(
    () =>
      matchListingToLeads(
        viewMode === 'workspace' && activeProperty
          ? activeProperty
          : draftListingForMatching,
        leads,
        25
      ),
    [viewMode, activeProperty, draftListingForMatching, leads]
  );

  // Auto-toggle pet addendum when selected lead's remarks mention pets
  useEffect(() => {
    const lead = leads.find((l) => l.id === taLeadId);
    if (lead && /\bpet|dog|cat\b/i.test(lead.remarks)) {
      setTaPetClause(true);
    }
  }, [taLeadId, leads]);

  const applyGeocodedPayload = (result: ReverseGeocodePayload) => {
    setStreetAddress(result.streetAddress);
    setDistrict(result.district);
    setCity(result.city);
    setPostalCode(result.postalCode);
    setCoords({ lat: result.lat, lng: result.lng });
    setLastResolvedAddress(result.formattedAddress);
    if (isNewMode && !title.trim() && result.streetAddress) {
      setTitle(`${result.district || 'Kuala Lumpur'} Residence at ${result.streetAddress}`);
    }
  };

  const handleReverseGeocodeCoords = async (lat: number, lng: number) => {
    setCoords({ lat, lng });
    setIsGeocoding(true);
    setGeocodeError(null);
    try {
      const res = await fetch(
        `/api/reverse-geocode?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`
      );
      const data = (await res.json()) as {
        result?: ReverseGeocodePayload;
        error?: { status?: string; message?: string };
      };
      if (res.status === 429 || data.error?.status === 'RESOURCE_EXHAUSTED') {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        applyGeocodedPayload(resolveStaticReverseGeocode(lat, lng));
        return;
      }
      if (!res.ok || !data.result) {
        applyGeocodedPayload(resolveStaticReverseGeocode(lat, lng));
        return;
      }
      applyGeocodedPayload(data.result);
    } catch {
      applyGeocodedPayload(resolveStaticReverseGeocode(lat, lng));
    } finally {
      setIsGeocoding(false);
    }
  };

  const handleSearchAddress = async (query: string) => {
    setIsGeocoding(true);
    setGeocodeError(null);
    try {
      const res = await fetch(
        `/api/geocode?address=${encodeURIComponent(query)}`
      );
      const data = (await res.json()) as {
        result?: ReverseGeocodePayload;
        error?: { status?: string; message?: string };
      };
      if (res.status === 429 || data.error?.status === 'RESOURCE_EXHAUSTED') {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        applyGeocodedPayload(resolveStaticForwardGeocode(query, properties));
        return;
      }
      if (!res.ok || !data.result) {
        applyGeocodedPayload(resolveStaticForwardGeocode(query, properties));
        return;
      }
      applyGeocodedPayload(data.result);
    } catch {
      applyGeocodedPayload(resolveStaticForwardGeocode(query, properties));
    } finally {
      setIsGeocoding(false);
    }
  };

  const openNewListingPage = () => {
    setIsNewMode(true);
    setViewMode('listing-form');
    setTitle('');
    setListingMode('Rent');
    setPropertyType('Condo');
    setStreetAddress('');
    setUnitNumber('');
    setDistrict('');
    setCity('Kuala Lumpur');
    setPostalCode('');
    setPrice('2800');
    setBedrooms('3');
    setBathrooms('2');
    setAreaSqft('1150');
    setOwnerId('');
    setFeatures(['Near MRT', 'Balcony', 'Furnished']);
    setFormError(null);
    setLastResolvedAddress(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditListingPage = (propertyId: string) => {
    setIsNewMode(false);
    onSelectPropertyId(propertyId);
    setFormError(null);
    setLastResolvedAddress(null);
    setViewMode('listing-form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const returnToWorkspace = () => {
    setIsNewMode(false);
    setViewMode('workspace');
    setFormError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleFeature = (feature: string) => {
    setFeatures((prev) =>
      prev.includes(feature) ? prev.filter((f) => f !== feature) : [...prev, feature]
    );
  };

  const handleSaveListing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !streetAddress.trim()) {
      setFormError(
        'Property title and street address are required (click the map or a Quick Pin to auto-fill address).'
      );
      return;
    }
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Enter a valid listing price.');
      return;
    }
    setFormError(null);
    const saved = onSaveProperty(
      {
        title: title.trim(),
        listingMode,
        propertyType,
        streetAddress: streetAddress.trim(),
        unitNumber: unitNumber.trim(),
        district: district.trim() || 'Kuala Lumpur',
        city: city.trim() || 'Kuala Lumpur',
        postalCode: postalCode.trim(),
        lat: coords.lat,
        lng: coords.lng,
        price: parsedPrice,
        bedrooms: Math.max(1, Number(bedrooms) || 1),
        bathrooms: Math.max(1, Number(bathrooms) || 1),
        areaSqft: Math.max(200, Number(areaSqft) || 800),
        features,
        ownerId: ownerId || null,
        imageUrl:
          (!isNewMode && activeProperty?.imageUrl) || DEFAULT_FALLBACK_IMAGE,
        status: 'Available',
      },
      isNewMode ? null : activeProperty?.id || null
    );
    setIsNewMode(false);
    onSelectPropertyId(saved.id);
    setViewMode('workspace');
    setSavedBanner(
      isNewMode
        ? `Added new listing "${saved.title}" and matched potential leads below.`
        : `Updated "${saved.title}".`
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Drag & Drop handlers for TA Composer
  const handleDropOnOwner = (e: React.DragEvent) => {
    e.preventDefault();
    setDragHoverTarget(null);
    const droppedOwnerId = e.dataTransfer.getData('application/x-zurely-owner');
    if (droppedOwnerId) {
      setTaOwnerId(droppedOwnerId);
    }
  };

  const handleDropOnLead = (e: React.DragEvent) => {
    e.preventDefault();
    setDragHoverTarget(null);
    const droppedLeadId = e.dataTransfer.getData('application/x-zurely-lead');
    if (droppedLeadId) {
      setTaLeadId(droppedLeadId);
    }
  };

  const selectedTaOwner = owners.find((o) => o.id === taOwnerId) || null;
  const selectedTaLead = leads.find((l) => l.id === taLeadId) || null;
  const taProperty = activeProperty || draftListingForMatching;

  const numericRent = Number(taMonthlyRent) || 0;
  const computedEndDate = computeLeaseEndDate(taStartDate, taDurationMonths);
  const computedDeposit = numericRent * taDepositMonths;
  const computedTotal = numericRent * taDurationMonths;
  const computedStampDuty = estimateStampDuty(numericRent, taDurationMonths);

  const handleGenerateTA = () => {
    if (!taProperty || !taProperty.streetAddress) {
      setTaError('Select or add a property listing first.');
      return;
    }
    if (!selectedTaOwner) {
      setTaError('Drag or select a Landlord / Owner for the Tenancy Agreement.');
      return;
    }
    if (!selectedTaLead) {
      setTaError('Drag or select a Tenant / Lead from the Potential Matches panel.');
      return;
    }
    if (numericRent <= 0) {
      setTaError('Enter a valid monthly rent amount.');
      return;
    }
    setTaError(null);

    const draft = buildTenancyAgreementDraft({
      property: taProperty,
      owner: selectedTaOwner,
      lead: selectedTaLead,
      startDate: taStartDate,
      durationMonths: taDurationMonths,
      monthlyRent: numericRent,
      depositMonths: taDepositMonths,
      includeDiplomaticClause: taDiplomaticClause,
      includePetClause: taPetClause,
      minorRepairCap: Number(taMinorRepairCap) || 250,
      customRemarks: taCustomRemarks,
    });
    onAddTaDraft(draft);
    onViewTaDraft(draft);
  };

  // Dedicated Page View: Add New Listing / Edit Listing (Map Reverse-Geocoding)
  if (viewMode === 'listing-form') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={returnToWorkspace}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0b6b3a] hover:text-[#10365c] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back to Properties &amp; TA
            </button>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#10365c]">
              {isNewMode
                ? 'Add New Property Listing'
                : `Edit Listing: ${activeProperty?.title || 'Property'}`}
            </h1>
            <p className="text-sm text-[#55677a] max-w-2xl">
              Click anywhere on the map or choose a Quick Pin to fill in the address automatically, link an owner, and save back to your inventory.
            </p>
          </div>
        </div>

        {/* Two-Column Spatial Map + Clean Listing Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6">
            <PropertyMap
              apiKey={apiKey}
              properties={properties}
              selectedPropertyId={isNewMode ? null : activeProperty?.id || null}
              draftCoords={coords}
              isGeocoding={isGeocoding}
              geocodeError={geocodeError}
              lastResolvedAddress={lastResolvedAddress}
              onSelectProperty={(id) => openEditListingPage(id)}
              onReverseGeocodeCoords={handleReverseGeocodeCoords}
              onSearchAddress={handleSearchAddress}
            />
          </div>

          <section
            aria-labelledby="property-form-heading"
            className="lg:col-span-6 bg-white border border-[#e9eeeb] rounded-2xl p-6 flex flex-col justify-between"
          >
            <form onSubmit={handleSaveListing} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#e9eeeb]">
                <div>
                  <h2 id="property-form-heading" className="font-display text-base font-bold text-[#10365c]">
                    Listing Details
                  </h2>
                  <p className="text-xs text-[#6b7a87] mt-0.5">
                    Address fields auto-populate from the map pin on the left.
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#f2f5f3] rounded-[9px]">
                  {(['Rent', 'Sale'] as ListingMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setListingMode(mode)}
                      className={`px-3 py-1 text-xs font-semibold rounded-[7px] transition-colors whitespace-nowrap shrink-0 ${
                        listingMode === mode
                          ? 'bg-white text-[#10365c] shadow-xs'
                          : 'text-[#55677a] hover:text-[#10365c]'
                      }`}
                    >
                      For {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label htmlFor="prop-title" className="block text-xs font-semibold text-[#33475b] mb-1">
                    Listing Title
                  </label>
                  <input
                    id="prop-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Pantai Panorama Residence"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                  />
                </div>

                <div>
                  <label htmlFor="prop-street" className="block text-xs font-semibold text-[#33475b] mb-1">
                    Street Address (From Map)
                  </label>
                  <input
                    id="prop-street"
                    type="text"
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    placeholder="Click the map to auto-fill street address..."
                    className="w-full px-3 py-2 text-sm bg-[#f6f8f7] border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                  />
                </div>

                <div>
                  <label htmlFor="prop-unit" className="block text-xs font-semibold text-[#33475b] mb-1">
                    Unit / Floor #
                  </label>
                  <input
                    id="prop-unit"
                    type="text"
                    value={unitNumber}
                    onChange={(e) => setUnitNumber(e.target.value)}
                    placeholder="e.g. B-12-03"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] font-mono focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                  />
                </div>

                <div>
                  <label htmlFor="prop-district" className="block text-xs font-semibold text-[#33475b] mb-1">
                    Area / District
                  </label>
                  <input
                    id="prop-district"
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="e.g. Pantai Dalam"
                    className="w-full px-3 py-2 text-sm bg-[#f6f8f7] border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                  />
                </div>

                <div>
                  <label htmlFor="prop-postal" className="block text-xs font-semibold text-[#33475b] mb-1">
                    Postcode
                  </label>
                  <input
                    id="prop-postal"
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="e.g. 59200"
                    className="w-full px-3 py-2 text-sm bg-[#f6f8f7] border border-[#d6deda] rounded-[9px] text-[#10365c] font-mono focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                  />
                </div>

                <div>
                  <label htmlFor="prop-owner" className="block text-xs font-semibold text-[#33475b] mb-1">
                    Linked Owner
                  </label>
                  <select
                    id="prop-owner"
                    value={ownerId}
                    onChange={(e) => setOwnerId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                  >
                    <option value="">Unassigned Owner</option>
                    {owners.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name} ({o.ownershipType})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prop-type" className="block text-xs font-semibold text-[#33475b] mb-1">
                    Property Type
                  </label>
                  <select
                    id="prop-type"
                    value={propertyType}
                    onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                  >
                    <option value="Condo">Condo</option>
                    <option value="Loft">Loft</option>
                    <option value="Apartment">Apartment</option>
                    <option value="Landed">Landed</option>
                    <option value="Penthouse">Penthouse</option>
                    <option value="Commercial">Commercial</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label htmlFor="prop-price" className="block text-xs font-semibold text-[#33475b] mb-1">
                    {listingMode === 'Rent' ? 'Rent (RM/mo)' : 'Price (RM)'}
                  </label>
                  <input
                    id="prop-price"
                    type="number"
                    min={1}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] font-mono focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                  />
                </div>
                <div>
                  <label htmlFor="prop-beds" className="block text-xs font-semibold text-[#33475b] mb-1">
                    Bedrooms
                  </label>
                  <input
                    id="prop-beds"
                    type="number"
                    min={1}
                    max={15}
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] font-mono focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                  />
                </div>
                <div>
                  <label htmlFor="prop-baths" className="block text-xs font-semibold text-[#33475b] mb-1">
                    Bathrooms
                  </label>
                  <input
                    id="prop-baths"
                    type="number"
                    min={1}
                    max={15}
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] font-mono focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                  />
                </div>
                <div>
                  <label htmlFor="prop-sqft" className="block text-xs font-semibold text-[#33475b] mb-1">
                    Area (sqft)
                  </label>
                  <input
                    id="prop-sqft"
                    type="number"
                    min={100}
                    value={areaSqft}
                    onChange={(e) => setAreaSqft(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] font-mono focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#33475b] mb-2">
                  Property Features (Used in Lead Matching)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {FEATURE_OPTIONS.map((feat) => {
                    const active = features.includes(feat);
                    return (
                      <button
                        key={feat}
                        type="button"
                        onClick={() => toggleFeature(feat)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-[7px] border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#eaf4ee] border-[#2dcc70] text-[#0b6b3a]'
                            : 'bg-white border-[#e9eeeb] text-[#55677a] hover:bg-[#f6f8f7]'
                        }`}
                      >
                        {feat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <p role="alert" className="text-xs font-semibold text-[#d14343]">
                  {formError}
                </p>
              )}

              <div className="pt-3 border-t border-[#e9eeeb] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={returnToWorkspace}
                  className="px-4 py-2 text-sm font-semibold text-[#55677a] bg-[#f2f5f3] hover:bg-[#e9eeeb] rounded-[9px] transition-colors whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-bold text-[#10365c] bg-[#2dcc70] hover:bg-[#28b463] rounded-[9px] transition-colors whitespace-nowrap"
                >
                  {isNewMode ? 'Save Listing & Return' : 'Save Changes & Return'}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    );
  }

  // Main Clean Workspace: Select Property -> Match Leads -> Create TA
  return (
    <div className="space-y-7">
      <h1 className="sr-only">Properties &amp; Tenancy Agreements</h1>

      {savedBanner && (
        <div
          role="status"
          className="px-4 py-3 bg-[#eaf4ee] border border-[#2dcc70]/50 rounded-xl flex items-center justify-between gap-3 text-xs font-semibold text-[#0b6b3a]"
        >
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            {savedBanner}
          </span>
          <button
            type="button"
            onClick={() => setSavedBanner(null)}
            className="text-[#0b6b3a] hover:text-[#10365c] font-bold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Step 1: Property Inventory Selector Strip */}
      <section aria-label="Agent property inventory" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="font-display text-sm font-bold text-[#10365c]">
              1. Select a Listing ({properties.length})
            </h2>
            <span className="text-xs text-[#6b7a87]">
              Click a card to match leads &amp; compose TA
            </span>
          </div>

          <button
            type="button"
            onClick={openNewListingPage}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-[#10365c] bg-[#2dcc70] hover:bg-[#28b463] rounded-[9px] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New Listing
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {properties.map((prop) => {
            const isSelected = activeProperty?.id === prop.id;
            const linkedOwner = owners.find((o) => o.id === prop.ownerId);
            const matchCount = matchListingToLeads(prop, leads, 25).length;
            return (
              <div
                key={prop.id}
                className={`bg-white rounded-2xl overflow-hidden border transition-colors flex flex-col ${
                  isSelected
                    ? 'border-[#0b6b3a] ring-2 ring-[#2dcc70]/60'
                    : 'border-[#e9eeeb] hover:border-[#d6deda]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsNewMode(false);
                    onSelectPropertyId(prop.id);
                    setSavedBanner(null);
                  }}
                  className="text-left flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2dcc70]"
                >
                  <div className="h-28 w-full bg-[#f2f5f3] relative overflow-hidden">
                    <img
                      src={prop.imageUrl}
                      alt={prop.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#10365c]/80 via-[#10365c]/20 to-transparent" />
                    <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-white">
                      <span className="font-mono text-xs font-bold tabular-nums">
                        RM {prop.price.toLocaleString('en-US')}
                        {prop.listingMode === 'Rent' ? '/mo' : ''}
                      </span>
                      <span className="text-xs font-semibold text-[#9ff0be]">
                        {matchCount} lead{matchCount === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
                  <div className="p-3.5 pb-2">
                    <div className="font-display text-sm font-bold text-[#10365c] truncate">
                      {prop.title}
                    </div>
                    <div className="text-xs text-[#6b7a87] mt-0.5 truncate">
                      {prop.district}
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      {prop.bedrooms} Bed
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      {linkedOwner ? linkedOwner.name : 'Unassigned Owner'}
                    </div>
                  </div>
                </button>

                <div className="px-3.5 py-2 border-t border-[#e9eeeb] bg-[#f6f8f7]/60 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#6b7a87] truncate">
                    {prop.streetAddress}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditListingPage(prop.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0b6b3a] hover:text-[#10365c] whitespace-nowrap shrink-0"
                  >
                    <Pencil className="w-3 h-3" aria-hidden="true" />
                    Edit / Map
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Step 2: Matched Leads + Drag-and-Drop TA Builder */}
      <section
        ref={taSectionRef}
        id="ta-composer-section"
        aria-labelledby="ta-workspace-heading"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left: Potential Leads + Draggable Owners */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#e9eeeb] rounded-2xl p-5 space-y-4">
            <div>
              <h2 id="ta-workspace-heading" className="font-display text-base font-bold text-[#10365c]">
                2. Potential Matching Leads ({potentialLeads.length})
              </h2>
              <p className="text-xs text-[#6b7a87] mt-0.5">
                Drag a lead card onto the Tenancy Agreement panel or click Select for TA.
              </p>
            </div>

            {potentialLeads.length === 0 ? (
              <div className="p-5 border border-dashed border-[#d6deda] rounded-[9px] text-xs text-[#6b7a87] text-center">
                No current leads match this listing yet. Edit the listing details or add a matching lead under Leads.
              </div>
            ) : (
              <div className="space-y-3">
                {potentialLeads.map(({ lead, score, reasons }) => {
                  const isSelected = taLeadId === lead.id;
                  const isCddReady = lead.cddStatus === 'CDD Ready';
                  return (
                    <div
                      key={lead.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/x-zurely-lead', lead.id);
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      className={`p-3.5 rounded-xl border transition-colors cursor-grab active:cursor-grabbing ${
                        isSelected
                          ? 'border-[#2dcc70] bg-[#eaf4ee]/60'
                          : 'border-[#e9eeeb] bg-white hover:border-[#d6deda]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <GripVertical className="w-4 h-4 text-[#6b7a87] shrink-0" aria-hidden="true" />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-display text-sm font-bold text-[#10365c] truncate">
                                {lead.name}
                              </span>
                              {isCddReady && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold text-[#0b6b3a] bg-[#eaf4ee] border border-[#2dcc70]/50 rounded whitespace-nowrap">
                                  <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                                  CDD Ready
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#6b7a87] tabular-nums">
                              <span>{lead.role}</span>
                              <span aria-hidden="true" className="mx-1.5">·</span>
                              <span className="font-mono text-[#0b6b3a] font-bold">
                                {score}% match
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setTaLeadId(lead.id)}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-[7px] transition-colors whitespace-nowrap shrink-0 ${
                            isSelected
                              ? 'bg-[#2dcc70] text-[#10365c] font-bold'
                              : 'bg-[#f2f5f3] text-[#10365c] hover:bg-[#eaf4ee] hover:text-[#0b6b3a]'
                          }`}
                        >
                          {isSelected ? 'Selected' : 'Select for TA'}
                        </button>
                      </div>

                      <p className="text-xs text-[#55677a] mt-2 line-clamp-2">
                        {lead.remarks}
                      </p>
                      {lead.occupationCompany && (
                        <div className="text-[11px] text-[#6b7a87] mt-1 truncate">
                          {lead.occupationCompany}
                          {lead.nricOrPassport ? ` · ID ${lead.nricOrPassport}` : ''}
                        </div>
                      )}
                      {reasons.length > 0 && (
                        <div className="text-xs font-medium text-[#0b6b3a] mt-1.5">
                          Matches: {reasons.slice(0, 3).join(' · ')}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Draggable / Selectable Owners Quick List */}
          <div className="bg-white border border-[#e9eeeb] rounded-2xl p-5 space-y-3">
            <div>
              <h3 className="font-display text-sm font-bold text-[#10365c]">
                Registered Owners (Drag or Select)
              </h3>
              <p className="text-xs text-[#6b7a87] mt-0.5">
                Auto-selected from listing, or drag any landlord into the TA Owner slot.
              </p>
            </div>
            <div className="space-y-2">
              {owners.map((owner) => {
                const isSelected = taOwnerId === owner.id;
                return (
                  <div
                    key={owner.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('application/x-zurely-owner', owner.id);
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border cursor-grab active:cursor-grabbing ${
                      isSelected
                        ? 'border-[#2dcc70] bg-[#eaf4ee]/60'
                        : 'border-[#e9eeeb] hover:border-[#d6deda]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <GripVertical className="w-3.5 h-3.5 text-[#6b7a87] shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#10365c] truncate">
                          {owner.name}
                        </div>
                        <div className="text-xs text-[#6b7a87]">
                          {owner.ownershipType} · {owner.payoutMethod}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTaOwnerId(owner.id)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-[7px] transition-colors whitespace-nowrap shrink-0 ${
                        isSelected
                          ? 'bg-[#2dcc70] text-[#10365c] font-bold'
                          : 'bg-[#f2f5f3] text-[#10365c] hover:bg-[#eaf4ee] hover:text-[#0b6b3a]'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Select'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Create TA Composer */}
        <div className="lg:col-span-7 bg-white border border-[#e9eeeb] rounded-2xl p-4 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#e9eeeb]">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#10365c]">
                3. Create Tenancy Agreement (TA)
              </h2>
              <p className="text-xs text-[#6b7a87] mt-0.5">
                Drag a Lead and Owner into the slots below, or pick them from the dropdowns to draft a Tenancy Agreement.
              </p>
            </div>
            {activeProperty && (
              <button
                type="button"
                onClick={() => openEditListingPage(activeProperty.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#10365c] bg-[#f2f5f3] hover:bg-[#eaf4ee] hover:text-[#0b6b3a] rounded-[9px] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                <MapPin className="w-3.5 h-3.5 text-[#0b6b3a]" aria-hidden="true" />
                Edit / Re-pin Property
              </button>
            )}
          </div>

          {/* 3 Party Slots (Property Summary + Drag/Select Owner + Drag/Select Lead) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Property Banner */}
            <div className="md:col-span-2 p-3.5 bg-[#f2f5f3] border border-[#e9eeeb] rounded-xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Building2 className="w-5 h-5 text-[#0b6b3a] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#6b7a87]">Selected Property</div>
                  <div className="text-sm font-bold text-[#10365c] truncate">
                    {taProperty.title} {taProperty.unitNumber}
                  </div>
                  <div className="text-xs text-[#55677a] truncate">
                    {taProperty.streetAddress}, {taProperty.district}
                  </div>
                </div>
              </div>
              <div className="text-right font-mono text-xs font-semibold text-[#10365c] whitespace-nowrap shrink-0">
                {taProperty.bedrooms}BR · {taProperty.areaSqft} sqft
              </div>
            </div>

            {/* Landlord / Owner Dropzone */}
            <div
              data-testid="ta-owner-dropzone"
              onDragOver={(e) => {
                e.preventDefault();
                setDragHoverTarget('owner');
              }}
              onDragLeave={() => setDragHoverTarget(null)}
              onDrop={handleDropOnOwner}
              className={`p-4 rounded-xl border-2 border-dashed transition-colors ${
                dragHoverTarget === 'owner'
                  ? 'border-[#2dcc70] bg-[#eaf4ee]'
                  : selectedTaOwner
                  ? 'border-[#d6deda] bg-white'
                  : 'border-[#d6deda] bg-[#f6f8f7]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-[#33475b] flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[#0b6b3a]" aria-hidden="true" />
                  Landlord / Owner Slot
                </span>
                <span className="text-xs text-[#6b7a87]">Drop or choose</span>
              </div>
              <select
                aria-label="Select Landlord or Owner for TA"
                value={taOwnerId}
                onChange={(e) => setTaOwnerId(e.target.value)}
                className="w-full px-2.5 py-2 text-xs bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
              >
                <option value="">Choose owner...</option>
                {owners.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.ownershipType})
                  </option>
                ))}
              </select>
              {selectedTaOwner && (
                <div className="mt-2 text-xs text-[#6b7a87] truncate">
                  {selectedTaOwner.email} · {selectedTaOwner.payoutMethod}
                </div>
              )}
            </div>

            {/* Tenant / Lead Dropzone */}
            <div
              data-testid="ta-lead-dropzone"
              onDragOver={(e) => {
                e.preventDefault();
                setDragHoverTarget('lead');
              }}
              onDragLeave={() => setDragHoverTarget(null)}
              onDrop={handleDropOnLead}
              className={`p-4 rounded-xl border-2 border-dashed transition-colors ${
                dragHoverTarget === 'lead'
                  ? 'border-[#2dcc70] bg-[#eaf4ee]'
                  : selectedTaLead
                  ? 'border-[#d6deda] bg-white'
                  : 'border-[#d6deda] bg-[#f6f8f7]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-[#33475b] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#0b6b3a]" aria-hidden="true" />
                  Tenant / Lead Slot
                </span>
                <span className="text-xs text-[#6b7a87]">Drop or choose</span>
              </div>
              <select
                aria-label="Select Tenant or Lead for TA"
                value={taLeadId}
                onChange={(e) => setTaLeadId(e.target.value)}
                className="w-full px-2.5 py-2 text-xs bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
              >
                <option value="">Choose tenant or buyer...</option>
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.role})
                  </option>
                ))}
              </select>
              {selectedTaLead && (
                <div className="mt-2 text-xs text-[#6b7a87] truncate">
                  {selectedTaLead.phone} · Target {selectedTaLead.targetMoveIn}
                  {selectedTaLead.cddStatus === 'CDD Ready' ? ' · CDD Ready' : ''}
                </div>
              )}
            </div>
          </div>

          {/* Lease Terms Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label htmlFor="ta-start" className="block text-xs font-semibold text-[#33475b] mb-1">
                Commencement
              </label>
              <input
                id="ta-start"
                type="date"
                value={taStartDate}
                onChange={(e) => setTaStartDate(e.target.value)}
                className="w-full px-2.5 py-2 text-xs bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] font-mono focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
              />
            </div>

            <div>
              <label htmlFor="ta-duration" className="block text-xs font-semibold text-[#33475b] mb-1">
                Lease Term
              </label>
              <select
                id="ta-duration"
                value={taDurationMonths}
                onChange={(e) => setTaDurationMonths(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-xs bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
              >
                <option value={12}>12 months</option>
                <option value={24}>24 months</option>
                <option value={36}>36 months</option>
              </select>
            </div>

            <div>
              <label htmlFor="ta-rent" className="block text-xs font-semibold text-[#33475b] mb-1">
                Agreed Rent (RM/mo)
              </label>
              <input
                id="ta-rent"
                type="number"
                min={100}
                value={taMonthlyRent}
                onChange={(e) => setTaMonthlyRent(e.target.value)}
                className="w-full px-2.5 py-2 text-xs bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] font-mono focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
              />
            </div>

            <div>
              <label htmlFor="ta-deposit" className="block text-xs font-semibold text-[#33475b] mb-1">
                Deposit &amp; Repair Cap
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Security deposit months"
                  value={taDepositMonths}
                  onChange={(e) => setTaDepositMonths(Number(e.target.value))}
                  className="w-1/2 px-2 py-2 text-xs bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                >
                  <option value={1}>1 mo</option>
                  <option value={2}>2 mo</option>
                </select>
                <input
                  id="ta-deposit"
                  aria-label="Minor repair cap in RM"
                  type="number"
                  min={0}
                  value={taMinorRepairCap}
                  onChange={(e) => setTaMinorRepairCap(e.target.value)}
                  className="w-1/2 px-2 py-2 text-xs bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] font-mono focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                />
              </div>
            </div>
          </div>

          {/* Standard & Auto-Detected Clauses */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs text-[#33475b] cursor-pointer">
                <input
                  type="checkbox"
                  checked={taDiplomaticClause}
                  onChange={(e) => setTaDiplomaticClause(e.target.checked)}
                  className="rounded border-[#d6deda] text-[#0b6b3a] focus:ring-[#2dcc70]"
                />
                <span>Include Diplomatic Clause (after 12 months)</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs text-[#33475b] cursor-pointer">
                <input
                  type="checkbox"
                  checked={taPetClause}
                  onChange={(e) => setTaPetClause(e.target.checked)}
                  className="rounded border-[#d6deda] text-[#0b6b3a] focus:ring-[#2dcc70]"
                />
                <span>Include Pet Addendum</span>
              </label>
            </div>

            <div>
              <label htmlFor="ta-custom-clauses" className="block text-xs font-semibold text-[#33475b] mb-1">
                Additional Special Provisions
              </label>
              <input
                id="ta-custom-clauses"
                type="text"
                value={taCustomRemarks}
                onChange={(e) => setTaCustomRemarks(e.target.value)}
                placeholder="e.g. Air-conditioning servicing every 3 months; curtains dry-cleaned upon handover."
                className="w-full px-3 py-2 text-xs bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] placeholder:text-[#6b7a87] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
              />
            </div>
          </div>

          {/* Financial Schedule Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#f2f5f3] border border-[#e9eeeb] rounded-2xl">
            <div>
              <div className="text-xs text-[#6b7a87]">Lease Expiry</div>
              <div className="font-mono text-sm font-bold text-[#10365c] tabular-nums mt-0.5">
                {computedEndDate}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6b7a87]">Security Deposit</div>
              <div className="font-mono text-sm font-bold text-[#10365c] tabular-nums mt-0.5">
                RM {computedDeposit.toLocaleString('en-US')}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6b7a87]">Total Lease Value</div>
              <div className="font-mono text-sm font-bold text-[#10365c] tabular-nums mt-0.5">
                RM {computedTotal.toLocaleString('en-US')}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6b7a87]">Est. LHDN Stamp Duty</div>
              <div className="font-mono text-sm font-bold text-[#0b6b3a] tabular-nums mt-0.5">
                RM {computedStampDuty.toLocaleString('en-US')}
              </div>
            </div>
          </div>

          {taError && (
            <p role="alert" className="text-xs font-semibold text-[#d14343]">
              {taError}
            </p>
          )}

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={handleGenerateTA}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-[#10365c] bg-[#2dcc70] hover:bg-[#28b463] rounded-[9px] transition-colors whitespace-nowrap"
            >
              <FileSignature className="w-4 h-4" aria-hidden="true" />
              Generate Tenancy Agreement
            </button>
          </div>

          {/* Recent Saved TA Drafts */}
          {taDrafts.length > 0 && (
            <div className="pt-4 border-t border-[#e9eeeb] space-y-2">
              <div className="text-xs font-semibold text-[#33475b]">
                Recent Tenancy Agreement Drafts ({taDrafts.length})
              </div>
              <div className="space-y-1.5">
                {taDrafts.slice(0, 3).map((draft) => (
                  <button
                    key={draft.id}
                    type="button"
                    onClick={() => onViewTaDraft(draft)}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2 text-left text-xs bg-[#f6f8f7] hover:bg-[#eaf4ee] border border-[#e9eeeb] rounded-[9px] transition-colors"
                  >
                    <span className="truncate font-semibold text-[#10365c]">
                      <span className="font-mono text-[#0b6b3a] mr-2">{draft.referenceCode}</span>
                      {draft.propertyTitle} — {draft.leadName} &amp; {draft.ownerName}
                    </span>
                    <span className="font-mono font-semibold text-[#55677a] whitespace-nowrap shrink-0">
                      RM {draft.monthlyRent.toLocaleString('en-US')}/mo
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
