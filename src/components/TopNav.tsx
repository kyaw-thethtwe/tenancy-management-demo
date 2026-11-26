import React from 'react';
import type { ActivePage } from '../types/zurely';

interface TopNavProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  onQuickCreateTA: () => void;
  counts: {
    leads: number;
    owners: number;
    properties: number;
  };
}

export const TopNav: React.FC<TopNavProps> = ({
  activePage,
  onNavigate,
  onQuickCreateTA,
  counts,
}) => {
  const navItems: Array<{ id: ActivePage; label: string; mobileLabel: string; count: number }> = [
    { id: 'leads', label: 'Leads', mobileLabel: 'Leads', count: counts.leads },
    { id: 'owners', label: 'Owners', mobileLabel: 'Owners', count: counts.owners },
    { id: 'properties', label: 'Properties & TA', mobileLabel: 'Listings', count: counts.properties },
  ];

  return (
    <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#e9eeeb]">
      <div className="max-w-[1400px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-8">
        {/* Zone 1: Zurely brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('leads')}
          className="flex items-center text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b6b3a] rounded-[9px] px-1 py-0.5"
        >
          <span className="font-display text-lg font-extrabold tracking-tight text-[#10365c]">
            Zurely
          </span>
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav aria-label="Workspace sections" className="flex items-center gap-3 sm:gap-7">
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-5 text-xs sm:text-sm whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b6b3a] ${
                  isActive
                    ? 'font-bold text-[#10365c]'
                    : 'font-semibold text-[#33475b] hover:text-[#10365c]'
                }`}
              >
                <span className="sm:hidden">{item.mobileLabel}</span>
                <span className="hidden sm:inline">{item.label}</span>
                <span className="hidden sm:inline ml-1.5 font-mono text-xs text-[#6b7a87] tabular-nums">
                  {item.count}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#2dcc70]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary Zurely emerald CTA */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onQuickCreateTA}
            className="px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold text-[#10365c] bg-[#2dcc70] hover:bg-[#28b463] rounded-[9px] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b6b3a] focus-visible:ring-offset-2"
          >
            Create TA
          </button>
        </div>
      </div>
    </header>
  );
};
