import Link from 'next/link';
import { Icon } from '@/components/icon';
import { buttonClass, PageHeading } from '@/components/ui';
import { AGENT } from '@/lib/mock-data';

/** What the agent's WhatsApp reply with the lead link looks like. */
export function RequestDetailsScreen() {
  return (
    <div className="mx-auto flex w-full flex-col gap-3.5 wide:max-w-[640px]">
      <PageHeading
        title="Request details via WhatsApp"
        subtitle="Reply to a new enquiry with your lead link. They fill in what they need, and it lands in My Leads with matches ready."
      />

      <figure aria-label="WhatsApp conversation preview" className="overflow-hidden rounded-2xl border border-line bg-chat">
        <div className="flex items-center gap-2.5 border-b border-line bg-white px-3.5 py-2.5">
          <span
            aria-hidden="true"
            className="flex size-9 items-center justify-center rounded-full bg-line text-[13px] font-extrabold text-muted"
          >
            +60
          </span>
          <span className="flex flex-col">
            <span className="text-[14.5px] font-extrabold">+60 11-000 2290</span>
            <span className="text-xs text-muted">New enquiry · message preview</span>
          </span>
        </div>
        <div className="flex flex-col gap-2.5 p-3.5">
          <div className="max-w-[82%] self-start rounded-[4px_12px_12px_12px] bg-white px-3 py-[9px] text-[14.5px] leading-[1.45]">
            Hi, any unit available around Bukit Jalil?
            <div className="mt-0.5 text-right text-[11px] text-muted">11:02 AM</div>
          </div>
          <div className="max-w-[86%] self-end rounded-[12px_4px_12px_12px] bg-chat-out px-3 py-[9px] text-[14.5px] leading-[1.45]">
            Hi! Thanks for reaching out. Tell me what you’re looking for here and I’ll send you units that fit:
            <div className="mt-2 rounded-[10px] bg-white p-2.5">
              <span className="flex min-w-0 flex-col">
                <span className="text-[13.5px] font-extrabold">Tell {AGENT.firstName} what you need</span>
                <span className="text-xs text-muted">{AGENT.leadLinkUrl} · 1-minute form</span>
              </span>
            </div>
            <div className="mt-1 text-right text-[11px] text-muted">11:03 AM</div>
          </div>
        </div>
      </figure>

      <Link href="/leads/request-details/form" className={buttonClass('primary', 'lg')}>
        Preview the form your lead sees
        <Icon name="arrow" size={16} strokeWidth={2.4} />
      </Link>
      <p className="text-center text-[12.5px] text-muted">
        Sending is simulated in this concept. No WhatsApp messages are sent.
      </p>
    </div>
  );
}
