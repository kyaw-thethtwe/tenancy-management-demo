'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { MouseEvent, ReactNode } from 'react';
import { useNavigation } from '@/lib/navigation';
import { useResetDemo } from '@/lib/use-reset-demo';
import { Icon, type IconName } from './icon';
import { Brand, buttonClass, cn } from './ui';

type Tab = 'listings' | 'leads' | 'owners';

const TABS: { id: Tab; href: string; label: string; icon: IconName }[] = [
  { id: 'listings', href: '/listings', label: 'Listings', icon: 'home' },
  { id: 'leads', href: '/leads', label: 'Leads', icon: 'chat' },
  { id: 'owners', href: '/owners', label: 'Owners', icon: 'people' },
];

function activeTab(path: string): Tab {
  if (path.startsWith('/listings')) return 'listings';
  if (path.startsWith('/owners')) return 'owners';
  return 'leads';
}

/** The phone tab bar shows on lists and detail screens, not on forms and flows. */
const NO_TAB_BAR = new Set(['/leads/new', '/leads/request-details', '/listings/new']);
function showsTabBar(path: string): boolean {
  return /^\/(leads|listings|owners)(\/[^/]+)?$/.test(path) && !NO_TAB_BAR.has(path);
}

const DEMO_BADGE = 'CONCEPT DEMO · fictional data';

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const nav = useNavigation();
  const resetDemo = useResetDemo();
  const tab = activeTab(pathname);

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Phone: demo strip, then a sticky bar with the logo or a back button. */}
      <div className="flex min-h-[34px] items-center justify-between bg-ink pl-4 pr-2 text-[11.5px] font-semibold tracking-[0.02em] text-white wide:hidden">
        <span>{DEMO_BADGE}</span>
        <button type="button" onClick={resetDemo} className="min-h-[34px] px-2 text-xs font-bold underline">
          Reset demo
        </button>
      </div>
      <div className="sticky top-0 z-10 flex min-h-[54px] items-center border-b border-line bg-white px-2 wide:hidden">
        {nav.isRoot ? (
          <div className="pl-2">
            <Brand />
          </div>
        ) : (
          <BackLink className="flex min-h-11 px-2 text-[15px]" iconSize={20} />
        )}
      </div>

      {/* Laptop: one header with the tabs. */}
      <header className="sticky top-0 z-10 hidden h-[66px] items-center gap-9 border-b border-line bg-white px-10 wide:flex">
        <div className="flex items-center gap-1">
          <Brand large />
          <span className="ml-1 border-l border-line pl-2.5 text-[13px] font-semibold text-muted">Workspace</span>
        </div>
        <nav aria-label="Main" className="flex h-full">
          {TABS.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              aria-current={tab === item.id ? 'page' : undefined}
              className={cn(
                'flex h-full items-center border-b-[3px] px-4 text-[15px]',
                tab === item.id
                  ? 'border-brand font-extrabold text-brand'
                  : 'border-transparent font-semibold text-muted hover:text-ink',
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <span className="rounded-full bg-ink px-[11px] py-1.5 text-xs font-bold tracking-[0.04em] text-white">
            {DEMO_BADGE}
          </span>
          <button type="button" onClick={resetDemo} className={buttonClass('secondary', 'sm')}>
            <Icon name="reset" size={15} />
            Reset demo
          </button>
        </div>
      </header>

      <p role="status" className="sr-only">
        {nav.toast}
      </p>

      <main className="mx-auto box-border flex w-full flex-[1_0_auto] flex-col gap-4 px-4 pb-7 pt-4 wide:max-w-[1200px] wide:px-10 wide:pb-14 wide:pt-6">
        {!nav.isRoot && (
          <BackLink className="hidden min-h-9 self-start text-sm wide:flex" iconSize={18} />
        )}
        {nav.toast && (
          <div className="flex items-center gap-2.5 rounded-xl border border-success-line bg-success-soft py-2.5 pl-3.5 pr-2 text-sm font-semibold leading-[1.4] text-success-ink">
            <Icon name="check" size={18} strokeWidth={2.8} className="shrink-0 text-success" />
            <span className="min-w-0 flex-1">{nav.toast}</span>
            <button
              type="button"
              onClick={nav.dismissToast}
              aria-label="Dismiss"
              className="flex size-9 shrink-0 items-center justify-center rounded-md"
            >
              <Icon name="close" size={16} strokeWidth={2.4} />
            </button>
          </div>
        )}
        {children}
      </main>

      {showsTabBar(pathname) && (
        <nav
          aria-label="Main"
          className="sticky bottom-0 z-10 grid grid-cols-3 border-t border-line bg-white px-2 pb-[max(12px,env(safe-area-inset-bottom))] pt-1 wide:hidden"
        >
          {TABS.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              aria-current={tab === item.id ? 'page' : undefined}
              className={cn(
                'flex min-h-[52px] flex-col items-center justify-center gap-[3px] text-xs',
                tab === item.id ? 'font-extrabold text-brand' : 'font-semibold text-muted',
              )}
            >
              <Icon name={item.icon} size={22} strokeWidth={2} />
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}

function isPlainClick(event: MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

/**
 * "‹ Aisyah": a real link (so it can open in a new tab), but a plain click rewinds the trail.
 * `className` sets display and size, which differ between the phone bar and the laptop layout.
 */
function BackLink({ className, iconSize }: { className: string; iconSize: number }) {
  const nav = useNavigation();
  return (
    <Link
      href={nav.backHref}
      onClick={(event) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        nav.goBack();
      }}
      className={cn('min-w-0 max-w-full items-center gap-0.5 font-bold text-brand', className)}
    >
      <Icon name="back" size={iconSize} />
      <span className="truncate">{nav.backLabel}</span>
    </Link>
  );
}
