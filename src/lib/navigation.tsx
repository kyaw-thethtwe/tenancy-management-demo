'use client';

import { usePathname, useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { firstName } from './format';
import { useWorkspace, type WorkspaceData } from './workspace-store';

// Tracks the in-app trail so the back button can say where it goes ("‹ Aisyah"),
// and carries one-shot messages (toast, "listing saved" banner) to the next screen.

export const ROOT_PATHS = new Set(['/leads', '/listings', '/owners']);

type Intent = 'replace' | 'back' | 'pop';

interface Flash {
  path: string;
  toast?: string;
  savedBanner?: boolean;
}

interface NavState {
  path: string;
  stack: string[];
  intent: Intent | null;
  flash: Flash | null;
}

interface FlashOptions {
  toast?: string;
  savedBanner?: boolean;
}

interface NavigationValue {
  isRoot: boolean;
  backHref: string;
  backLabel: string;
  /** Returns to the previous screen in the trail, or the parent screen if there is none. */
  goBack: (options?: FlashOptions) => void;
  navigate: (href: string, options?: FlashOptions & { replace?: boolean }) => void;
  toast: string | null;
  showToast: (text: string) => void;
  dismissToast: () => void;
  savedBanner: boolean;
}

/** Where back goes when there's no trail, e.g. after opening a deep link. */
export function parentPath(path: string): string {
  const segments = path.split('/').filter(Boolean);
  // /listings/:id/tenancy/:leadId has no page at /listings/:id/tenancy.
  if (segments[0] === 'listings' && segments[2] === 'tenancy') {
    return segments.length > 4 ? `/${segments.slice(0, 4).join('/')}` : `/listings/${segments[1]}`;
  }
  return segments.length > 1 ? `/${segments.slice(0, -1).join('/')}` : '/leads';
}

const STATIC_LABELS: Record<string, string> = {
  '/leads': 'Leads',
  '/listings': 'Listings',
  '/owners': 'Owners',
  '/leads/new': 'Add lead',
  '/listings/new': 'Add listing',
  '/leads/request-details': 'Request details',
  '/leads/request-details/form': 'Lead form',
};

function labelForPath(path: string, data: Pick<WorkspaceData, 'leads' | 'listings' | 'owners'>): string {
  if (STATIC_LABELS[path]) return STATIC_LABELS[path];
  const [section, id, ...rest] = path.split('/').filter(Boolean);
  if (id && rest.length === 0) {
    if (section === 'leads') {
      const lead = data.leads.find((item) => item.id === id);
      return lead ? firstName(lead.name) : 'Lead';
    }
    if (section === 'listings') return data.listings.find((item) => item.id === id)?.name ?? 'Listing';
    if (section === 'owners') return data.owners.find((item) => item.id === id)?.name ?? 'Owner';
  }
  if (section === 'listings' && rest[0] === 'tenancy' && rest.length === 2) return 'Tenancy agreement';
  return 'Back';
}

function nextStack(stack: string[], path: string, intent: Intent | null): string[] {
  if (ROOT_PATHS.has(path)) return [path];
  if (intent === 'replace') return [...stack.slice(0, -1), path];
  const index = stack.lastIndexOf(path);
  if (intent === 'back') return index >= 0 ? stack.slice(0, index + 1) : [path];
  // Browser back/forward: rewind to that screen if we've seen it, otherwise treat it as new.
  if (intent === 'pop' && index >= 0) return stack.slice(0, index + 1);
  return [...stack, path];
}

const NavigationContext = createContext<NavigationValue | null>(null);

export function NavigationProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { leads, listings, owners } = useWorkspace();
  const [state, setState] = useState<NavState>(() => ({
    path: pathname,
    stack: [pathname],
    intent: null,
    flash: null,
  }));

  // Update the trail in the same render the new screen appears, so the back label never lags.
  let current = state;
  if (state.path !== pathname) {
    current = {
      path: pathname,
      stack: nextStack(state.stack, pathname, state.intent),
      intent: null,
      flash: state.flash?.path === pathname ? state.flash : null,
    };
    setState(current);
  }

  useEffect(() => {
    const onPopState = () => setState((s) => (s.intent === 'back' ? s : { ...s, intent: 'pop' }));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const { stack, flash } = current;
  const hasTrail = stack.length > 1;
  const backHref = hasTrail ? stack[stack.length - 2] : parentPath(pathname);
  const flashHere = flash?.path === pathname ? flash : null;

  const value: NavigationValue = {
    isRoot: ROOT_PATHS.has(pathname),
    backHref,
    backLabel: labelForPath(backHref, { leads, listings, owners }),
    goBack: (options = {}) => {
      const next = options.toast || options.savedBanner ? { path: backHref, ...options } : null;
      setState((s) => ({ ...s, intent: 'back', flash: next }));
      if (hasTrail) router.back();
      else router.push(backHref);
    },
    navigate: (href, { replace = false, ...options } = {}) => {
      const next = options.toast || options.savedBanner ? { path: href, ...options } : null;
      if (href === pathname) {
        setState((s) => ({ ...s, flash: next }));
        return;
      }
      setState((s) => ({ ...s, intent: replace ? 'replace' : null, flash: next }));
      if (replace) router.replace(href);
      else router.push(href);
    },
    toast: flashHere?.toast ?? null,
    showToast: (text) =>
      setState((s) => ({
        ...s,
        flash: { ...(s.flash?.path === pathname ? s.flash : {}), path: pathname, toast: text },
      })),
    dismissToast: () => setState((s) => ({ ...s, flash: s.flash ? { ...s.flash, toast: undefined } : null })),
    savedBanner: !!flashHere?.savedBanner,
  };

  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

export function useNavigation(): NavigationValue {
  const value = useContext(NavigationContext);
  if (!value) throw new Error('useNavigation must be used inside <NavigationProvider>');
  return value;
}
