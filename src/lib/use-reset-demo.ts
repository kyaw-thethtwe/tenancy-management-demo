'use client';

import { useTransition } from 'react';
import { useNavigation } from './navigation';
import { useWorkspace } from './workspace-store';

/** Restores the sample data and returns to My Leads, ready for the next agent. */
export function useResetDemo(): () => void {
  const { resetWorkspace } = useWorkspace();
  const nav = useNavigation();
  const [, startTransition] = useTransition();
  // One transition, so the current screen never renders against cleared data before leaving.
  return () =>
    startTransition(() => {
      resetWorkspace();
      nav.navigate('/leads');
    });
}
