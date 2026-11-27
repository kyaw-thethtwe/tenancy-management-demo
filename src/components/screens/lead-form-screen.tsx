'use client';

import { useState } from 'react';
import { cn, Field, inputClass, MissingRecord, PageHeading, SelectField } from '@/components/ui';
import { monthLabel } from '@/lib/format';
import {
  addLeadDefaults,
  BEDROOM_OPTIONS,
  formFromLead,
  leadFromForm,
  leadLinkDefaults,
  MOVE_IN_OPTIONS,
  PARKING_OPTIONS,
  PET_OPTIONS,
  type LeadFormValues,
} from '@/lib/forms';
import { AGENT } from '@/lib/mock-data';
import { useNavigation } from '@/lib/navigation';
import { AREAS, type Lead } from '@/lib/types';
import { useWorkspace } from '@/lib/workspace-store';

/**
 * - `add`: the agent types in a lead from a WhatsApp message.
 * - `edit`: the agent corrects an existing lead's requirements.
 * - `link`: preview of the form a lead opens from the agent's lead link.
 */
export type LeadFormMode = 'add' | 'edit' | 'link';

export function LeadFormScreen({ mode, leadId }: { mode: LeadFormMode; leadId?: string }) {
  const { leads } = useWorkspace();
  if (mode !== 'edit') return <LeadForm mode={mode} initial={mode === 'link' ? leadLinkDefaults() : addLeadDefaults()} />;

  const lead = leads.find((item) => item.id === leadId);
  if (!lead) return <MissingRecord kind="lead" href="/leads" linkLabel="Back to My Leads" />;
  return <LeadForm mode="edit" initial={formFromLead(lead)} lead={lead} />;
}

const CTA: Record<LeadFormMode, string> = {
  add: 'Save lead & find matches',
  edit: 'Save & re-check matches',
  link: `Send to ${AGENT.firstName}`,
};

function LeadForm({ mode, initial, lead }: { mode: LeadFormMode; initial: LeadFormValues; lead?: Lead }) {
  const { addLead, updateLead } = useWorkspace();
  const nav = useNavigation();
  const [values, setValues] = useState(initial);
  const set = <K extends keyof LeadFormValues>(key: K, value: LeadFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const toggleArea = (area: (typeof AREAS)[number]) =>
    set('areas', values.areas.includes(area) ? values.areas.filter((item) => item !== area) : [...values.areas, area]);

  // Keep an existing lead's month selectable even if it's outside the usual range.
  const moveInOptions = [...new Set([...MOVE_IN_OPTIONS, values.moveIn])]
    .sort()
    .map((month) => ({ value: month, label: monthLabel(month) }));

  const submit = () => {
    if (mode === 'edit' && lead) {
      updateLead(lead.id, leadFromForm(values, lead));
      nav.goBack({ toast: 'Requirements saved. Matches re-checked against all your listings.' });
      return;
    }
    const created = leadFromForm(values, {
      id: `lead-${Date.now()}`,
      source: mode === 'link' ? 'lead-form' : 'agent',
      enquiredLabel: 'Just now',
      status: 'looking',
      enquiry: mode === 'add' ? values.message.trim() : '',
    });
    addLead(created);
    nav.navigate(mode === 'link' ? '/leads/request-details/submitted' : `/leads/${created.id}`, { replace: true });
  };

  return (
    <form
      className="mx-auto flex w-full flex-col gap-3.5 wide:max-w-[640px]"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {mode === 'link' ? (
        <>
          <p className="rounded-xl bg-warn-soft px-3 py-2.5 text-[13px] font-semibold leading-[1.4] text-warn-ink">
            Preview: this is the page your lead opens from the WhatsApp link.
          </p>
          <div className="rounded-2xl border border-line bg-white p-4">
            <h1 className="text-[19px] font-extrabold">Tell {AGENT.firstName} what you need</h1>
            <p className="mt-0.5 text-[13.5px] leading-[1.4] text-muted">
              {AGENT.name} will WhatsApp you units that fit. Takes about a minute.
            </p>
          </div>
        </>
      ) : (
        <PageHeading
          title={mode === 'edit' ? 'Edit requirements' : 'Add a lead'}
          subtitle={
            mode === 'edit' ? 'Matches update as soon as you save.' : 'Paste what they sent, then fill in what they need.'
          }
        />
      )}

      <div className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-4">
        {mode === 'add' && (
          <Field label="Their message (paste from WhatsApp)">
            <textarea
              value={values.message}
              onChange={(event) => set('message', event.target.value)}
              rows={3}
              className={cn(inputClass, 'resize-y py-2.5 leading-[1.45]')}
            />
          </Field>
        )}

        {mode !== 'edit' && (
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Name">
              <input
                value={values.name}
                onChange={(event) => set('name', event.target.value)}
                autoComplete={mode === 'link' ? 'name' : 'off'}
                className={inputClass}
              />
            </Field>
            <Field label="WhatsApp number">
              <input
                type="tel"
                value={values.phone}
                onChange={(event) => set('phone', event.target.value)}
                autoComplete={mode === 'link' ? 'tel' : 'off'}
                className={inputClass}
              />
            </Field>
          </div>
        )}

        <fieldset>
          <legend className="mb-2 text-[13px] font-bold text-ink-soft">
            {mode === 'link' ? 'Where do you want to live?' : 'Areas'}
          </legend>
          <div className="flex flex-wrap gap-2">
            {AREAS.map((area) => {
              const on = values.areas.includes(area);
              return (
                <button
                  key={area}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleArea(area)}
                  className={cn(
                    'min-h-10 rounded-full border-[1.5px] px-3.5 text-sm font-bold',
                    on ? 'border-brand bg-brand-soft text-brand' : 'border-field bg-white text-ink-soft',
                  )}
                >
                  {area}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Max rent (RM / month)">
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={values.budget}
              onChange={(event) => set('budget', event.target.value)}
              className={inputClass}
            />
          </Field>
          <SelectField label="Move-in" value={values.moveIn} options={moveInOptions} onChange={(v) => set('moveIn', v)} />
          <Field label="People moving in">
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={values.people}
              onChange={(event) => set('people', event.target.value)}
              className={inputClass}
            />
          </Field>
          <SelectField label="Bedrooms" value={values.beds} options={BEDROOM_OPTIONS} onChange={(v) => set('beds', v)} />
          <SelectField label="Pets" value={values.pet} options={PET_OPTIONS} onChange={(v) => set('pet', v)} />
          <SelectField
            label="Parking bays"
            value={values.parking}
            options={PARKING_OPTIONS}
            onChange={(v) => set('parking', v)}
          />
        </div>

        {mode !== 'edit' && (
          <Field label="Occupation">
            <input
              value={values.occupation}
              onChange={(event) => set('occupation', event.target.value)}
              className={inputClass}
            />
          </Field>
        )}

        {mode === 'link' && (
          <p className="rounded-[10px] bg-canvas px-3 py-2.5 text-[12.5px] leading-[1.45] text-muted">
            No IC, passport or documents needed here. Identity checks happen later, only if you go ahead with a tenancy
            agreement.
          </p>
        )}
      </div>

      <button
        type="submit"
        className="min-h-[50px] rounded-[10px] bg-brand text-base font-extrabold text-white hover:bg-brand-strong"
      >
        {CTA[mode]}
      </button>
    </form>
  );
}
