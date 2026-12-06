// The core: what needs no renderer, so a build script, a test or another renderer can use
// it with nothing else loaded. It imports only itself (`docs/architecture.md`). Each export
// is named, so a helper added to a core module is not public until it is listed.
export {
  THEME_TOKEN_GROUPS,
  THEME_TOKEN_SPECS,
  THEME_TOKEN_VARIABLES,
  WHILEUI_DARK_THEME_COLORS,
  WHILEUI_LIGHT_THEME_COLORS,
  type ThemeColors,
  type ThemeTokenGroup,
  type ThemeTokenKey,
  type ThemeTokenSpec,
} from './theme-contract';
export {
  VISUAL_TOKEN_GROUPS,
  VISUAL_TOKEN_SPECS,
  VISUAL_TOKEN_VARIABLES,
  type VisualTokenGroup,
  type VisualTokenKey,
  type VisualTokenKind,
  type VisualTokens,
  type VisualTokenSpec,
} from './visual-token-contract';
export {
  WHILEUI_PRESET_ATELIER,
  WHILEUI_PRESET_SOFT,
  WHILEUI_THEME_PRESETS,
  createThemePreset,
  themePresetToCss,
  themePresetToCssVariables,
  themePresetsToCss,
  type ThemePreset,
} from './theme-presets';
export { THEME_BASE_TOKEN_KEYS, deriveThemeColors, type ThemeBaseColors } from './theme-derive';
export { lightOnEdge, shadowOffset, type Edge } from './light';
export {
  checkThemeContrast,
  themeFromSeeds,
  type ContrastCheck,
  type ThemeSeeds,
} from './theme-seeds';
export {
  blendOver,
  contrastRatio,
  formatHex,
  formatRgb,
  parseColor,
  toOklch,
  type Color,
  type Oklch,
  type Rgb,
} from './color';
export { colorSchemeOf, type ColorScheme } from './color-scheme';
export {
  agentAct,
  agentQuery,
  agentRead,
  agentSnapshot,
  agentSubscribe,
  enableAgentControls,
  isAgentActing,
  isAgentRunning,
  noteAgentChange,
  openAgentLayer,
  registerAgentControl,
  reportAgentStatus,
  setAgentGuard,
  subscribeAgentRunning,
  type AgentAction,
  type AgentActOptions,
  type AgentActResult,
  type AgentChange,
  type AgentControl,
  type AgentControlSnapshot,
  type AgentGuard,
  type AgentGuardRequest,
  type AgentMove,
  type AgentPlace,
  type AgentPlaces,
  type AgentReadOptions,
  type AgentReadResult,
  type AgentStatus,
  type AgentStep,
  type AgentStepResult,
  type AgentTextLine,
  type AgentTextSection,
} from './agent-registry';
export { agentTools, type AgentTool } from './agent-tools';
export { acceptAmountText, amountToMinor, currencyDecimals } from './amount';
