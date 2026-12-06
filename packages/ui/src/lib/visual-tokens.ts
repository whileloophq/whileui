import { useContext } from 'react';
import { useCSSVariable, useUniwind } from 'uniwind';
import {
  VISUAL_TOKEN_SPECS,
  VISUAL_TOKEN_VARIABLES,
  type VisualTokenSpec,
  type VisualTokens,
} from '../core/visual-token-contract';
import { ThemeTokenContext } from './theme-token-context';
export type { VisualTokens } from '../core/visual-token-contract';

function parseNumber(value: string | number | undefined, fallback: number): number {
  if (value === undefined || value === null) return fallback;
  const parsed = Number.parseFloat(String(value));
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parsePixel(value: string | number | undefined, fallback: number): number {
  return Math.max(0, Math.round(parseNumber(value, fallback)));
}

function parseRatio(
  value: string | number | undefined,
  fallback: number,
  min = 0,
  max = 1
): number {
  const parsed = parseNumber(value, fallback);
  return Math.min(max, Math.max(min, parsed));
}

function resolveVisualToken(
  spec: VisualTokenSpec,
  value: string | number | undefined
): number | boolean {
  if (spec.kind === 'boolean') {
    return parseNumber(value, spec.fallback) > 0;
  }

  if (spec.kind === 'pixel') {
    return parsePixel(value, spec.fallback);
  }

  if (spec.kind === 'scalar') {
    return Math.max(0, parseNumber(value, spec.fallback));
  }

  if (spec.kind === 'number') {
    return parseNumber(value, spec.fallback);
  }

  return parseRatio(value, spec.fallback, spec.min ?? 0, spec.max ?? 1);
}

// Resolved once per distinct CSS snapshot and shared, as `useThemeColors` is: every
// component parses the tokens on every render, and a stable object lets callers memoise.
const resolvedVisualTokens = new Map<string, VisualTokens>();
const RESOLVED_VISUAL_LIMIT = 8;
const NO_NAMES: string[] = [];

export function useVisualTokens(): VisualTokens {
  const { theme } = useUniwind();
  const shared = useContext(ThemeTokenContext);
  return useReadVisualTokens(shared?.theme === theme ? shared.visual : undefined);
}

export function useReadVisualTokens(shared?: VisualTokens): VisualTokens {
  const values = useCSSVariable(shared ? NO_NAMES : VISUAL_TOKEN_VARIABLES);
  if (shared) return shared;
  const key = values.join('\u0001');
  const cached = resolvedVisualTokens.get(key);
  if (cached) return cached;

  const resolved: Partial<VisualTokens> = {};
  VISUAL_TOKEN_SPECS.forEach((spec, index) => {
    (resolved as Record<string, number | boolean>)[spec.key] = resolveVisualToken(
      spec,
      values[index]
    );
  });
  if (resolvedVisualTokens.size >= RESOLVED_VISUAL_LIMIT) {
    resolvedVisualTokens.delete(resolvedVisualTokens.keys().next().value as string);
  }
  resolvedVisualTokens.set(key, resolved as VisualTokens);
  return resolved as VisualTokens;
}
