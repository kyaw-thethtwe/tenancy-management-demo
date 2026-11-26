import { useEffect, useState } from 'react';
import { LeadsPage } from './components/LeadsPage';
import { OwnersPage } from './components/OwnersPage';
import { PropertiesPage } from './components/PropertiesPage';
import { TenancyAgreementModal } from './components/TenancyAgreementModal';
import { TopNav } from './components/TopNav';
import { SEED_LEADS, SEED_OWNERS, SEED_PROPERTIES } from './data/seedData';
import type {
  ActivePage,
  Lead,
  Owner,
  PropertyListing,
  TenancyAgreementDraft,
} from './types/zurely';

const STORAGE_KEY = 'zurely_workspace_v4';

interface PersistedWorkspace {
  leads: Lead[];
  owners: Owner[];
  properties: PropertyListing[];
  taDrafts: TenancyAgreementDraft[];
}

function loadWorkspace(): PersistedWorkspace {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        leads: SEED_LEADS,
        owners: SEED_OWNERS,
        properties: SEED_PROPERTIES,
        taDrafts: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
    return {
      leads: Array.isArray(parsed.leads) ? parsed.leads : SEED_LEADS,
      owners: Array.isArray(parsed.owners) ? parsed.owners : SEED_OWNERS,
      properties: Array.isArray(parsed.properties)
        ? parsed.properties
        : SEED_PROPERTIES,
      taDrafts: Array.isArray(parsed.taDrafts) ? parsed.taDrafts : [],
    };
  } catch {
    return {
      leads: SEED_LEADS,
      owners: SEED_OWNERS,
      properties: SEED_PROPERTIES,
      taDrafts: [],
    };
  }
}

export default function App() {
  const [initial] = useState<PersistedWorkspace>(() => loadWorkspace());
  const [leads, setLeads] = useState<Lead[]>(initial.leads);
  const [owners, setOwners] = useState<Owner[]>(initial.owners);
  const [properties, setProperties] = useState<PropertyListing[]>(initial.properties);
  const [taDrafts, setTaDrafts] = useState<TenancyAgreementDraft[]>(initial.taDrafts);

  const [activePage, setActivePage] = useState<ActivePage>('leads');
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(
    initial.properties[0]?.id || null
  );
  const [preselectedLeadId, setPreselectedLeadId] = useState<string | null>(null);
  const [preselectedOwnerId, setPreselectedOwnerId] = useState<string | null>(null);
  const [focusTaSectionToken, setFocusTaSectionToken] = useState(0);
  const [activeTaModalDraft, setActiveTaModalDraft] =
    useState<TenancyAgreementDraft | null>(null);

  const [mapsApiKey, setMapsApiKey] = useState<string>(
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
  );
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  // Persist workspace to localStorage
  useEffect(() => {
    try {
      const payload: PersistedWorkspace = { leads, owners, properties, taDrafts };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [leads, owners, properties, taDrafts]);

  // Retrieve Google Maps client key if not already exposed via Vite env
  useEffect(() => {
    if (mapsApiKey) return;
    let cancelled = false;
    fetch('/api/maps-config')
      .then((res) => res.json())
      .then((data: { apiKey?: string }) => {
        if (!cancelled && data.apiKey) {
          setMapsApiKey(data.apiKey);
        }
      })
      .catch(() => {
        // Ignore if server key not yet configured
      });
    return () => {
      cancelled = true;
    };
  }, [mapsApiKey]);

  // Listen for Case A Google Maps quota exceeded event
  useEffect(() => {
    const handleQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  const handleAddLead = (leadInput: Omit<Lead, 'id' | 'createdAt'>): string => {
    const id = `lead-${Date.now()}`;
    const newLead: Lead = {
      ...leadInput,
      id,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setLeads((prev) => [newLead, ...prev]);
    return id;
  };

  const handleUpdateLeadRemarks = (leadId: string, remarks: string) => {
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, remarks } : l))
    );
  };

  const handleDeleteLead = (leadId: string) => {
    setLeads((prev) => prev.filter((l) => l.id !== leadId));
  };

  const handleAddOwner = (ownerInput: Omit<Owner, 'id' | 'createdAt'>) => {
    const newOwner: Owner = {
      ...ownerInput,
      id: `own-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setOwners((prev) => [newOwner, ...prev]);
  };

  const handleDeleteOwner = (ownerId: string) => {
    setOwners((prev) => prev.filter((o) => o.id !== ownerId));
    setProperties((prev) =>
      prev.map((p) => (p.ownerId === ownerId ? { ...p, ownerId: null } : p))
    );
  };

  const handleSaveProperty = (
    payload: Omit<PropertyListing, 'id' | 'createdAt'>,
    existingId: string | null
  ): PropertyListing => {
    if (existingId) {
      let updatedListing: PropertyListing | null = null;
      setProperties((prev) =>
        prev.map((p) => {
          if (p.id === existingId) {
            updatedListing = { ...p, ...payload };
            return updatedListing;
          }
          return p;
        })
      );
      return (
        updatedListing || {
          ...payload,
          id: existingId,
          createdAt: new Date().toISOString().slice(0, 10),
        }
      );
    }

    const created: PropertyListing = {
      ...payload,
      id: `prop-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setProperties((prev) => [created, ...prev]);
    setPreselectedOwnerId(null);
    return created;
  };

  const handleOpenPropertyWithLead = (propertyId: string, leadId: string) => {
    setSelectedPropertyId(propertyId);
    setPreselectedLeadId(leadId);
    setPreselectedOwnerId(null);
    setActivePage('properties');
    setFocusTaSectionToken((t) => t + 1);
  };

  const handleCreateListingForOwner = (ownerId: string) => {
    setPreselectedOwnerId(ownerId);
    setActivePage('properties');
  };

  const handleQuickCreateTA = () => {
    setPreselectedOwnerId(null);
    setActivePage('properties');
    setFocusTaSectionToken((t) => t + 1);
  };

  const handleAddTaDraft = (draft: TenancyAgreementDraft) => {
    setTaDrafts((prev) => [draft, ...prev]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8f7] text-[#55677a]">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <TopNav
        activePage={activePage}
        onNavigate={(page) => {
          setPreselectedOwnerId(null);
          setActivePage(page);
        }}
        onQuickCreateTA={handleQuickCreateTA}
        counts={{
          leads: leads.length,
          owners: owners.length,
          properties: properties.length,
        }}
      />

      <main
        className={`flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-8 ${
          activeTaModalDraft ? 'no-print' : ''
        }`}
      >
        {activePage === 'leads' && (
          <LeadsPage
            leads={leads}
            properties={properties}
            onAddLead={handleAddLead}
            onUpdateLeadRemarks={handleUpdateLeadRemarks}
            onDeleteLead={handleDeleteLead}
            onOpenPropertyWithLead={handleOpenPropertyWithLead}
          />
        )}

        {activePage === 'owners' && (
          <OwnersPage
            owners={owners}
            properties={properties}
            onAddOwner={handleAddOwner}
            onDeleteOwner={handleDeleteOwner}
            onCreateListingForOwner={handleCreateListingForOwner}
          />
        )}

        {activePage === 'properties' && (
          <PropertiesPage
            apiKey={mapsApiKey}
            properties={properties}
            owners={owners}
            leads={leads}
            taDrafts={taDrafts}
            selectedPropertyId={selectedPropertyId}
            preselectedLeadId={preselectedLeadId}
            preselectedOwnerId={preselectedOwnerId}
            focusTaSectionToken={focusTaSectionToken}
            onSelectPropertyId={setSelectedPropertyId}
            onSaveProperty={handleSaveProperty}
            onAddTaDraft={handleAddTaDraft}
            onViewTaDraft={setActiveTaModalDraft}
          />
        )}
      </main>

      <TenancyAgreementModal
        draft={activeTaModalDraft}
        onClose={() => setActiveTaModalDraft(null)}
      />
    </div>
  );
}
