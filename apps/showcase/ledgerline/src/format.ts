const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const whole = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

/** $1,284.40 */
export function formatMoney(value: number): string {
  return money.format(value);
}

/** $1,284, for charts and summaries where cents are noise. */
export function formatWhole(value: number): string {
  return whole.format(value);
}

/** +$5,240.00 or −$86.32: a real minus sign, so the column of amounts lines up. */
export function formatSigned(value: number): string {
  return `${value < 0 ? '−' : '+'}${money.format(Math.abs(value))}`;
}

/** The whole-dollar part and the cents, so cents can be set smaller. */
export function splitMoney(value: number): { dollars: string; cents: string } {
  const [dollars = '', cents = '00'] = money.format(value).split('.');
  return { dollars, cents: `.${cents}` };
}

export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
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

/** An ISO date at noon, so no time zone moves it to the day before. */
function noon(iso: string): Date {
  return new Date(`${iso}T12:00:00`);
}

function toIso(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** The ISO date `days` after `iso`; negative for before. */
export function addDays(iso: string, days: number): string {
  const date = noon(iso);
  date.setDate(date.getDate() + days);
  return toIso(date);
}

/** "Sat 21 Nov" */
export function shortDay(iso: string): string {
  const date = noon(iso);
  return `${WEEKDAYS[date.getDay()]!.slice(0, 3)} ${date.getDate()} ${MONTHS[date.getMonth()]!.slice(0, 3)}`;
}

/** "21 Nov" */
export function dayMonth(iso: string): string {
  const date = noon(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]!.slice(0, 3)}`;
}

/** "Thursday 19 November" */
export function longDay(iso: string): string {
  const date = noon(iso);
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/** "November" */
export function monthName(iso: string): string {
  return MONTHS[noon(iso).getMonth()]!;
}

/** How far through its month a date is: the day, the month's length and the days after it. */
export function monthProgress(iso: string): { day: number; length: number; left: number } {
  const date = noon(iso);
  const length = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return { day: date.getDate(), length, left: length - date.getDate() };
}

/** "Today", "Yesterday" or "Mon 16 Nov", from an ISO date. */
export function dayHeading(iso: string, today: string): string {
  if (iso === today) return 'Today';
  if (iso === addDays(today, -1)) return 'Yesterday';
  return shortDay(iso);
}
