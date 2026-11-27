'use client';

import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react';
import { SEED_LEADS, SEED_LISTINGS, SEED_OWNERS } from './mock-data';
import type { Lead, Listing, Owner } from './types';

// In-memory demo state. It resets on page reload or "Reset demo"; nothing is saved.

export interface WorkspaceData {
  owners: Owner[];
  listings: Listing[];
  leads: Lead[];
  /** Listing ids the agent has shortlisted, per lead id. */
  shortlists: Record<string, string[]>;
  /** The most recently added lead, highlighted in My Leads. */
  newLeadId: string | null;
}

type WorkspaceAction =
  | { type: 'reset' }
  | { type: 'addListing'; listing: Listing }
  | { type: 'updateListing'; id: string; patch: Partial<Listing> }
  | { type: 'addLead'; lead: Lead }
  | { type: 'updateLead'; id: string; patch: Partial<Lead> }
  | { type: 'toggleShortlist'; leadId: string; listingId: string }
  | { type: 'clearShortlist'; leadId: string };

function seedData(): WorkspaceData {
  return {
    owners: [...SEED_OWNERS],
    listings: [...SEED_LISTINGS],
    leads: [...SEED_LEADS],
    shortlists: {},
    newLeadId: null,
  };
}

function reducer(state: WorkspaceData, action: WorkspaceAction): WorkspaceData {
  switch (action.type) {
    case 'reset':
      return seedData();
    case 'addListing':
      return { ...state, listings: [action.listing, ...state.listings] };
    case 'updateListing':
      return {
        ...state,
        listings: state.listings.map((item) => (item.id === action.id ? { ...item, ...action.patch } : item)),
      };
    case 'addLead':
      return { ...state, leads: [action.lead, ...state.leads], newLeadId: action.lead.id };
    case 'updateLead':
      return {
        ...state,
        leads: state.leads.map((item) => (item.id === action.id ? { ...item, ...action.patch } : item)),
      };
    case 'toggleShortlist': {
      const current = state.shortlists[action.leadId] ?? [];
      const next = current.includes(action.listingId)
        ? current.filter((id) => id !== action.listingId)
        : [...current, action.listingId];
      return { ...state, shortlists: { ...state.shortlists, [action.leadId]: next } };
    }
    case 'clearShortlist':
      return { ...state, shortlists: { ...state.shortlists, [action.leadId]: [] } };
  }
}

interface WorkspaceActions {
  resetWorkspace: () => void;
  addListing: (listing: Listing) => void;
  updateListing: (id: string, patch: Partial<Listing>) => void;
  addLead: (lead: Lead) => void;
  updateLead: (id: string, patch: Partial<Lead>) => void;
  toggleShortlist: (leadId: string, listingId: string) => void;
  clearShortlist: (leadId: string) => void;
}

type WorkspaceContextValue = WorkspaceData & WorkspaceActions;

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, seedData);

  const actions = useMemo<WorkspaceActions>(
    () => ({
      resetWorkspace: () => dispatch({ type: 'reset' }),
      addListing: (listing) => dispatch({ type: 'addListing', listing }),
      updateListing: (id, patch) => dispatch({ type: 'updateListing', id, patch }),
      addLead: (lead) => dispatch({ type: 'addLead', lead }),
      updateLead: (id, patch) => dispatch({ type: 'updateLead', id, patch }),
      toggleShortlist: (leadId, listingId) => dispatch({ type: 'toggleShortlist', leadId, listingId }),
      clearShortlist: (leadId) => dispatch({ type: 'clearShortlist', leadId }),
    }),
    [],
  );

  const value = useMemo(() => ({ ...state, ...actions }), [state, actions]);
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('useWorkspace must be used inside <WorkspaceProvider>');
  return value;
}
