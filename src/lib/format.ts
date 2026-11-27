/** The mock data is written relative to this date. */
export const DEMO_TODAY = '2026-11-27';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatNumber(value: number): string {
  return value.toLocaleString('en-MY');
}

/** Rent as shown on cards: `RM 2,300`. */
export function formatPrice(value: number): string {
  return `RM ${formatNumber(value)}`;
}

/** Ringgit inside a sentence: `RM2,300`. */
export function formatRinggit(value: number): string {
  return `RM${formatNumber(value)}`;
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

export function firstName(name: string): string {
  return name.split(' ')[0] ?? '';
}

/** `2027-01` → `January` */
export function monthName(yearMonth: string): string {
  return MONTHS[Number(yearMonth.split('-')[1]) - 1] ?? '';
}

/** `2027-01` → `January 2027` */
export function monthLabel(yearMonth: string): string {
  return `${monthName(yearMonth)} ${yearMonth.split('-')[0]}`;
}

/** `2027-01-01` → `1 Jan 2027` */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${SHORT_MONTHS[month - 1]} ${year}`;
}

/** `2026-12-15` → `15 Dec`; keeps the year when it's outside this year and next. */
export function formatShortDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  const demoYear = Number(DEMO_TODAY.slice(0, 4));
  const showYear = year !== demoYear && year !== demoYear + 1;
  return `${day} ${SHORT_MONTHS[month - 1]}${showYear ? ` ${year}` : ''}`;
}

/** `2027-02` → `2027-02-28` */
export function monthEnd(yearMonth: string): string {
  const [year, month] = yearMonth.split('-').map(Number);
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function lowerFirst(text: string): string {
  return text ? text[0].toLowerCase() + text.slice(1) : text;
}

/** `pluralize(2, 'bay')` → `2 bays` */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
