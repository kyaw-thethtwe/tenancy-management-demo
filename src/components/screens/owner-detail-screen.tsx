'use client';

import { OwnerPropertyRow } from '@/components/cards';
import { Icon } from '@/components/icon';
import { Avatar, buttonClass, Fact, MissingRecord, SectionLabel } from '@/components/ui';
import { pluralize } from '@/lib/format';
import { leadsForListing } from '@/lib/matching';
import { useNavigation } from '@/lib/navigation';
import { useWorkspace } from '@/lib/workspace-store';

export function OwnerDetailScreen({ ownerId }: { ownerId: string }) {
  const { owners, listings, leads } = useWorkspace();
  const nav = useNavigation();
  const owner = owners.find((item) => item.id === ownerId);
  if (!owner) return <MissingRecord kind="owner" href="/owners" linkLabel="Back to Owners" />;

  const properties = listings.filter((listing) => listing.ownerId === owner.id);

  return (
    <div className="mx-auto flex w-full flex-col gap-3.5 wide:max-w-[640px]">
      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-[18px]">
        <div className="flex items-center gap-3.5">
          <Avatar name={owner.name} size="xl" tone="owner" />
          <div>
            <SectionLabel>Owner</SectionLabel>
            <h1 className="mt-0.5 text-[22px] font-extrabold">{owner.name}</h1>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Fact label="Phone">{owner.phone}</Fact>
          <Fact label="Email" valueClassName="[overflow-wrap:anywhere]">
            {owner.email}
          </Fact>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => nav.showToast(`Opens a WhatsApp chat with ${owner.name}. (Simulated in this demo.)`)}
            className={buttonClass('primary', 'md', 'flex-1')}
          >
            <Icon name="chat" size={16} strokeWidth={2.1} />
            WhatsApp
          </button>
          <button
            type="button"
            onClick={() => nav.showToast(`Calls ${owner.name}. (Simulated in this demo.)`)}
            className={buttonClass('secondary', 'md', 'flex-1')}
          >
            <Icon name="phone" size={16} strokeWidth={2.1} />
            Call
          </button>
        </div>
      </section>

      <h2 className="mt-1 text-[17px] font-extrabold">
        {pluralize(properties.length, 'linked property', 'linked properties')}
      </h2>
      <ul className="flex flex-col gap-3.5">
        {properties.map((listing) => (
          <li key={listing.id}>
            <OwnerPropertyRow listing={listing} leadCount={leadsForListing(listing, leads, owners).length} detailed />
          </li>
        ))}
      </ul>
    </div>
  );
}
