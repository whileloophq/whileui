import type { ThemeKey } from '../../themes/palette';
import { useCatalogTheme } from '../theme';
import { atelierShell } from './atelier';
import { bloomShell } from './bloom';
import { duskShell } from './dusk';
import { grainShell } from './grain';
import { monoShell } from './mono';
import { paperShell } from './paper';
import { tungstenShell } from './tungsten';
import type { LookShell } from './types';

export type { ChromeAction, LookShell } from './types';

/** Every look's shell: its own picture treatment, chrome, navigation, cover and frames. */
const SHELLS: Record<ThemeKey, LookShell> = {
  paper: paperShell,
  atelier: atelierShell,
  dusk: duskShell,
  tungsten: tungstenShell,
  grain: grainShell,
  mono: monoShell,
  bloom: bloomShell,
};

export function useLookShell(): LookShell {
  return SHELLS[useCatalogTheme().palette.key];
}
