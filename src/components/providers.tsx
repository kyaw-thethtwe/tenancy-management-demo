'use client';

import type { ReactNode } from 'react';
import { NavigationProvider } from '@/lib/navigation';
import { WorkspaceProvider } from '@/lib/workspace-store';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <WorkspaceProvider>
      <NavigationProvider>{children}</NavigationProvider>
    </WorkspaceProvider>
  );
}
