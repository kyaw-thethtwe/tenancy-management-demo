'use client';

import { Icon } from '@/components/icon';
import { buttonClass } from '@/components/ui';
import { firstName } from '@/lib/format';
import { AGENT } from '@/lib/mock-data';
import { useNavigation } from '@/lib/navigation';
import { useWorkspace } from '@/lib/workspace-store';

export function LeadLinkSubmittedScreen() {
  const { leads, newLeadId } = useWorkspace();
  const nav = useNavigation();
  const lead = leads.find((item) => item.id === newLeadId);
  const name = lead?.name ?? 'Farid Hakim';

  return (
    <div className="mx-auto flex w-full flex-col gap-3.5 wide:max-w-[640px]">
      <p className="rounded-xl bg-warn-soft px-3 py-2.5 text-[13px] font-semibold text-warn-ink">
        Preview: what your lead sees after submitting.
      </p>
      <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-line bg-white px-5 py-7 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-success-soft">
          <Icon name="check" size={28} strokeWidth={2.8} className="text-success" />
        </span>
        <h1 className="text-[21px] font-extrabold">Thanks, {firstName(name)}!</h1>
        <p className="max-w-[320px] text-[14.5px] leading-[1.5] text-muted">
          {AGENT.firstName} has your requirements and will WhatsApp you units that fit.
        </p>
      </div>
      <button
        type="button"
        onClick={() => nav.navigate('/leads', { toast: `New lead from your lead form: ${name}. Open it to see matches.` })}
        className={buttonClass('dark', 'lg')}
      >
        Back to the agent’s workspace
        <Icon name="arrow" size={16} strokeWidth={2.4} />
      </button>
    </div>
  );
}
