import { createContext } from 'react';
import type { ThemeColors } from '../core/theme-contract';
import type { VisualTokens } from '../core/visual-token-contract';

export const ThemeTokenContext = createContext<{
  theme: string;
  colors: ThemeColors;
  visual: VisualTokens;
} | null>(null);
