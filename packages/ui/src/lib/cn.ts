import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Joins class names, conditional ones included, and lets the later of two conflicting
 * Tailwind classes win.
 *
 * @example
 * cn('px-4 py-2', 'px-8') // => 'py-2 px-8'
 * cn('bg-primary', isActive && 'bg-secondary') // conditional
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
