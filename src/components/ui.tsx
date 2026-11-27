import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { initials } from '@/lib/format';
import type { Tone } from '@/lib/status';

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

// ---------- Buttons ----------

const BUTTON_VARIANTS = {
  primary: 'bg-brand text-white hover:bg-brand-strong',
  secondary: 'border-[1.5px] border-line-strong bg-white text-ink hover:bg-canvas',
  dark: 'bg-ink text-white hover:bg-ink-strong',
} as const;

const BUTTON_SIZES = {
  sm: 'min-h-10 rounded-[9px] px-3.5 text-sm font-bold',
  md: 'min-h-11 rounded-[9px] px-4 text-[14.5px] font-bold',
  lg: 'min-h-[50px] rounded-[10px] px-4 text-base font-extrabold',
} as const;

/**
 * `className` may only add layout (e.g. `flex-1`, `w-full`): Tailwind can't override
 * a size or colour class from here, since CSS order decides, not class order.
 */
export function buttonClass(
  variant: keyof typeof BUTTON_VARIANTS,
  size: keyof typeof BUTTON_SIZES = 'md',
  className?: string,
): string {
  return cn(
    'inline-flex items-center justify-center gap-1.5 text-center transition-colors',
    BUTTON_VARIANTS[variant],
    BUTTON_SIZES[size],
    className,
  );
}

export const textButtonClass =
  'inline-flex min-h-9 items-center gap-1 px-1 text-sm font-bold text-brand hover:underline';

// ---------- Text ----------

export function PageHeading({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-[-0.01em]">{title}</h1>
      {subtitle && <p className="mt-[3px] text-[13.5px] leading-[1.45] text-muted">{subtitle}</p>}
    </div>
  );
}

export function SectionLabel({ children, as: Tag = 'div', id }: { children: ReactNode; as?: 'div' | 'h2'; id?: string }) {
  return (
    <Tag id={id} className="text-xs font-bold uppercase tracking-[0.06em] text-muted">
      {children}
    </Tag>
  );
}

/** A small label above a value, as in "Bedrooms / 3". */
export function Fact({ label, children, valueClassName }: { label: string; children: ReactNode; valueClassName?: string }) {
  return (
    <div className="min-w-0">
      <div className="text-xs font-semibold text-muted">{label}</div>
      <div className={cn('text-[15px] font-bold', valueClassName)}>{children}</div>
    </div>
  );
}

// ---------- Badges & avatars ----------

export const TONE_BADGE: Record<Tone, string> = {
  success: 'bg-success-soft text-success-ink',
  warn: 'bg-warn-soft text-warn-ink',
  neutral: 'bg-neutral-soft text-muted',
  brand: 'bg-brand-soft text-brand',
};

export const TONE_TEXT: Record<Tone, string> = {
  success: 'text-success-ink',
  warn: 'text-warn-ink',
  neutral: 'text-muted',
  brand: 'text-brand',
};

export function Chip({ tone, children, size = 'sm' }: { tone: Tone; children: ReactNode; size?: 'sm' | 'md' }) {
  return (
    <span
      className={cn(
        'rounded-full font-bold',
        // Larger chips hold longer text ("Available from 1 Jan 2027") and may wrap on phones.
        size === 'sm' ? 'inline-flex items-center whitespace-nowrap px-2 py-1 text-xs' : 'inline-block px-2.5 py-[5px] text-[13px] leading-[1.35]',
        TONE_BADGE[tone],
      )}
    >
      {children}
    </span>
  );
}

const AVATAR_SIZES = {
  md: 'size-[42px] text-[15px]',
  lg: 'size-[50px] text-[17px]',
  xl: 'size-14 text-[19px]',
} as const;

/** Initials only; the name is always written next to it, so it's hidden from screen readers. */
export function Avatar({
  name,
  size = 'md',
  tone = 'brand',
}: {
  name: string;
  size?: keyof typeof AVATAR_SIZES;
  tone?: 'brand' | 'owner';
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-extrabold',
        AVATAR_SIZES[size],
        tone === 'brand' ? 'bg-brand-soft text-brand' : 'bg-owner text-ink',
      )}
    >
      {initials(name)}
    </span>
  );
}

// ---------- Media ----------

/** A cover-cropped photo filling a box; size the box with `className`. */
export function Photo({
  src,
  alt = '',
  sizes,
  className,
  preload,
}: {
  src: string;
  alt?: string;
  sizes: string;
  className?: string;
  preload?: boolean;
}) {
  return (
    <div className={cn('relative shrink-0 overflow-hidden', className)}>
      <Image src={src} alt={alt} fill sizes={sizes} preload={preload} className="object-cover" />
    </div>
  );
}

export function Brand({ large = false }: { large?: boolean }) {
  return (
    <Link
      href="/leads"
      className={cn('rounded-md font-extrabold tracking-[-0.03em] text-brand', large ? 'text-[22px]' : 'text-xl')}
    >
      Zurely
    </Link>
  );
}

// ---------- Forms ----------

const INPUT_SHAPE =
  'box-border min-h-[46px] w-full rounded-[10px] border-[1.5px] bg-white text-ink outline-none focus:border-brand focus:ring-3 focus:ring-brand/15';

export const inputClass = cn(INPUT_SHAPE, 'border-field px-3 text-[15px]');
export const selectClass = cn(INPUT_SHAPE, 'border-field px-2.5 text-[15px]');
/** The one field the agent came to change, e.g. rent while editing a listing. */
export const emphasisInputClass = cn(INPUT_SHAPE, 'border-brand px-3 text-[17px] font-bold');

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('flex flex-col gap-1.5 text-[13px] font-bold text-ink-soft', className)}>
      {label}
      {children}
    </label>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <Field label={label}>
      <select value={value} onChange={(event) => onChange(event.target.value as T)} className={selectClass}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

// ---------- States ----------

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line-strong bg-white p-[22px] text-center text-sm leading-[1.5] text-muted">
      {children}
    </div>
  );
}

/** Shown when a URL points at a record that isn't in the demo data (e.g. after Reset demo). */
export function MissingRecord({ kind, href, linkLabel }: { kind: string; href: string; linkLabel: string }) {
  return (
    <EmptyState>
      <p>This {kind} isn’t in the demo data. Reset demo clears anything added during the demo.</p>
      <Link href={href} className={cn(textButtonClass, 'mt-2')}>
        {linkLabel}
      </Link>
    </EmptyState>
  );
}
