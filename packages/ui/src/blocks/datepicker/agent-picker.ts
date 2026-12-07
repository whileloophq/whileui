// How an agent sets a picker: the value it wants, checked the way the picker would check
// a person's choice. The calendar and the wheels stay a person's way to it.
import { useAgentControl } from '../../lib/agent-control';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** A real calendar date in `YYYY-MM-DD`, inside the picker's bounds. */
export function agentDate(input: unknown, name: string, minDate?: string, maxDate?: string) {
  const date = String(input);
  const [year, month, day] = date.split('-').map(Number);
  const real =
    DATE.test(date) && new Date(Date.UTC(year, month - 1, day)).toISOString().startsWith(date);
  if (!real) throw new Error(`"${name}" takes a date as YYYY-MM-DD.`);
  if ((minDate && date < minDate) || (maxDate && date > maxDate)) {
    throw new Error(`"${name}" takes ${minDate ?? 'any date'} to ${maxDate ?? 'any date'}.`);
  }
  return date;
}

/** A range of two such dates, the end on or after the start. */
export function agentDateRange(
  start: unknown,
  end: unknown,
  name: string,
  minDate?: string,
  maxDate?: string
) {
  const range = {
    start: agentDate(start, name, minDate, maxDate),
    end: agentDate(end, name, minDate, maxDate),
  };
  if (range.end < range.start) throw new Error(`"${name}" ends before it starts.`);
  return range;
}

/** A 24-hour `HH:MM` on the picker's minute step. */
export function agentTime(input: unknown, name: string, minuteStep: number) {
  const time = String(input);
  const match = TIME.exec(time);
  if (!match) throw new Error(`"${name}" takes a time as HH:MM, 24-hour.`);
  if (Number(match[2]) % minuteStep !== 0) {
    throw new Error(`"${name}" takes minutes in steps of ${minuteStep}.`);
  }
  return time;
}

/**
 * Registers an open picker's draft inside its sheet, where an agent can reach it: setting
 * it is a person's tap on a day or a turn of the wheels, and the sheet's confirm button
 * keeps it. Renders nothing.
 */
export function AgentPickerDraft<T>(props: AgentPickerOptions<T>) {
  useAgentPicker(props);
  return null;
}

export interface AgentPickerOptions<T> {
  kind: string;
  label: string;
  value: T | null | undefined;
  onValueChange?: (value: T | null) => void;
  parse: (args: unknown[]) => T;
  /** Whether `set(null)` clears the value. False for an open draft that always holds a value. @default true */
  nullable?: boolean;
}

/**
 * Registers a picker as a field an agent sets with `set(...)`, or clears with `set(null)`.
 * `parse` turns the step's arguments into the value, refusing what the picker would.
 */
export function useAgentPicker<T>({
  kind,
  label,
  value,
  onValueChange,
  parse,
  nullable = true,
}: AgentPickerOptions<T>) {
  useAgentControl({
    kind,
    label,
    read: () => ({ value: value ?? null }),
    actions: onValueChange
      ? {
          set: (...args) => {
            if (args[0] === null) {
              if (!nullable) throw new Error(`"${label}" cannot be cleared while picking.`);
              onValueChange(null);
              return;
            }
            onValueChange(parse(args));
          },
        }
      : {},
  });
}
