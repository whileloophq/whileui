# WhileUI reference

Every component and block with its API, plus setup, theming and layout details. The
component list is in [components.md](components.md). The API tables are generated from the
props types, so they match the installed version.

## Installation

In an Expo app on SDK 58:

```bash
npx @thewhileloop/whileui init --brand '#0f766e'
```

`init` installs WhileUI and its peers at your SDK's versions, writes `metro.config.js`,
adds the imports below to `global.css` (creating it if needed) and generates a light and
dark theme around your brand colour. It never changes or removes existing content. It ends
by checking the app and naming what is left, usually the two lines of step 3 below.

`npx @thewhileloop/whileui doctor` runs that check on any app and exits non-zero on a
problem: a missing peer, a peer older than WhileUI's range (Bun installs one silently), a
Metro config without `withWhileUIMetro`, a stylesheet that never imports WhileUI's
classes, a theme missing colour tokens, a stylesheet nothing imports, and no `PortalHost`.
It warns about a theme missing visual tokens (each keeps its default). Run it after every
upgrade.

### Manual setup

```bash
npx expo install @thewhileloop/whileui react-native-gesture-handler react-native-reanimated react-native-worklets react-native-safe-area-context react-native-screens expo-image uniwind tailwindcss
# Only if you import @thewhileloop/whileui/markdown:
npx expo install markdown-it
# Only if you import @thewhileloop/whileui/charts:
npx expo install react-native-svg
# Only if you import @thewhileloop/whileui/datepicker:
npx expo install react-native-calendars
```

Then three files.

1. **metro.config.js** (wrap with `withWhileUIMetro`):

```js
const { getDefaultConfig } = require('expo/metro-config');
const { withWhileUIMetro } = require('@thewhileloop/whileui/metro');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

module.exports = withWhileUIMetro(config, {
  cssEntryFile: './global.css',
});
```

> `withWhileUIMetro` calls Uniwind's `withUniwindConfig(config, options)` for you (same
> options, `cssEntryFile` a relative path) and keeps `expo-asset`, `expo-font` and
> `@expo/vector-icons` on the real `react-native`; otherwise every icon glyph is silently
> missing on iOS and Android. Pass `exemptFromUniwindRewrite: ['pkg']` for any other
> package that imports a `react-native` export Uniwind's wrapper lacks. It must be the
> outermost wrapper.

2. **global.css** at app root, imported from `App.tsx`:

```css
@import 'tailwindcss';
@import 'uniwind';
/* Points Tailwind at WhileUI's components; without it every component renders unstyled. */
@import '@thewhileloop/whileui/whileui.css';
/* Your theme, generated: see Theming. */
@import './theme.css';
```

3. **App.tsx**:

```tsx
import './global.css';
import { WhileUIProvider } from '@thewhileloop/whileui';

export default function App() {
  return <WhileUIProvider>{/* Your app content */}</WhileUIProvider>;
}
```

`WhileUIProvider` renders the `PortalHost` that Select, Popover, Tooltip and HoverCard
draw in, the toast container, and the motion policy (following the system's reduce-motion
setting). Inside a Dialog, Sheet, menu or picker, those parts use that overlay's own layer,
and Android back or Escape closes the innermost layer first. Pass `fonts` for your font
families, and `portalHost` only to target a host you placed yourself, such as in a modal
screen your navigator presents.

## Layout primitives (Stack, Row)

Use `Stack` for vertical layouts and `Row` for horizontal ones. Both take `gap`, `align`
and `justify`; `Stack`'s table is under [Stack](#stack).

```tsx
import { Stack, Row } from '@thewhileloop/whileui';

<Stack gap="lg">
  <Text>Title</Text>
  <Row gap="md" justify="between">
    <Button>
      <ButtonText>Cancel</ButtonText>
    </Button>
    <Button>
      <ButtonText>Save</ButtonText>
    </Button>
  </Row>
</Stack>;
```

<!-- api:Row -->

| Prop      | Type                                                                | Default    | Description |
| --------- | ------------------------------------------------------------------- | ---------- | ----------- |
| className | `string`                                                            | —          |             |
| gap       | `'none' \| 'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl' \| '2xl'`           | `'md'`     |             |
| align     | `'start' \| 'center' \| 'end' \| 'stretch' \| 'baseline'`           | `'center'` |             |
| justify   | `'start' \| 'center' \| 'end' \| 'between' \| 'around' \| 'evenly'` | `'start'`  |             |

Also accepts the props of `ViewProps`.
<!-- /api:Row -->

### Container

Caps content width and centres it, so a phone-first layout stays readable on a wide
screen.

```tsx
<Container size="lg">{children}</Container>
```

<!-- api:Container -->

| Prop      | Type                                     | Default | Description |
| --------- | ---------------------------------------- | ------- | ----------- |
| className | `string`                                 | —       |             |
| size      | `'sm' \| 'md' \| 'lg' \| 'xl' \| 'full'` | `'md'`  |             |
| fill      | `boolean`                                | `false` |             |

Also accepts the props of `ViewProps`.
<!-- /api:Container -->

On iOS and Android it renders as a full-width `View`. For a scroll view, put the column on
the content container so the scrollbar stays at the window edge:

```tsx
<ScrollView contentContainerClassName="w-full max-w-5xl self-center" />
```

## Full-screen composition

Standard pattern: `AppShell` with `header`, scrollable `children`, and `bottomNav`.

```tsx
import { AppShell, Header, BottomNav, ScrollView } from '@thewhileloop/whileui';

<AppShell
  header={<Header title="Home" rightActions={headerActions} />}
  bottomNav={
    <BottomNav aria-label="Main navigation" items={tabs} value={tab} onValueChange={setTab} />
  }
>
  <ScrollView className="flex-1 p-4">{/* Screen content */}</ScrollView>
</AppShell>;
```

### Flow patterns

| Flow       | Blocks                                                                             |
| ---------- | ---------------------------------------------------------------------------------- |
| Auth       | SignInForm → SignUpForm → ForgotPasswordForm → VerifyEmailForm → ResetPasswordForm |
| Forms      | FormModalRoute/FormModalScreen + LabeledField or FormField + Input/AmountInput     |
| Settings   | ProfileHeader + SettingsSection + SettingsItem (+ FormModalScreen for edits)       |
| E-commerce | ProductCard list → CheckoutSummary + ActionBar                                     |
| Chat       | Chat, or ChatConversation + SmartInput for custom message/tool/source compositions |
| App shell  | AppShell + Header + BottomNav + content                                            |
| Loading    | AppShell (`loading`) + PageSkeleton/ScreenSkeleton (keep header mounted)           |
| Confirm    | ConfirmActionSheet for a reversal or removal; AlertDialog for a decision to read   |

### Choosing a confirmation

Ask once, in proportion to what is lost, the same way everywhere in the app:

- **A write the person can correct** (add, edit, archive): no confirmation. When the
  result leaves the screen, a toast says so with Undo or View; when it stays in view,
  nothing.
- **A reversal or a removal** (void, remove a member, discard changes):
  `ConfirmActionSheet`, its description saying what changes for whom ("Priya loses access
  to the Spring glazes board"). Give it an async `onConfirm`: the sheet waits, and a
  failure stays on screen.
- **An assertion the person must check** (mark an invoice as paid): no second step. The
  button states it in full, "Mark invoice 1042 (£240.00) as paid", and takes
  `agentConfirm`, so an agent waits for a person.
- **A decision that needs reading** (more than a line, or more than two ways out):
  `AlertDialog`.

Do not draw an inline "Are you sure?" row: nothing waits for the request. A form's open
state on a tab's first screen belongs in a modal route or a `Sheet`, not in that screen's
state, which survives leaving the tab.

### Component-level loading

Many blocks take a `loading` prop that renders a skeleton in the block's own shape. The
other required props still need values; they are not drawn while loading.

```tsx
<>
  <ProductCard loading title="" price="" />
  <ListItem loading title="" />
  <MetricCard loading label="Revenue" value="" />
</>
```

Blocks that take `loading`: ProductCard, ListItem, NotificationItem, MetricCard,
SubscriptionCard, PricingCard, AppShell, Chat, FormModalScreen and CheckoutSummary.

## Quick reference

- **Full-screen:** `AppShell` with `Header` in `header`, `BottomNav` in `bottomNav` and
  the content in `children`.
- **Text fields:** a field never moves itself out from under the keyboard; its scroll
  view does. Any screen holding an `Input`, `Textarea`, `NumericInput`, `OTPInput` or
  `SearchField` scrolls in `KeyboardAwareScrollView`, never a plain `ScrollView`; a docked
  composer uses `KeyboardAwareScreen` + `DockedInput`.
- **Loading without a jump:** keep `AppShell` mounted and set `loading` and `skeleton`
  (such as `PageSkeleton` or `ScreenSkeleton`).
- **Layout:** `Stack` (vertical) and `Row` (horizontal), both with `gap`, `align` and
  `justify`.
- **Auth callbacks:** the auth templates pass one object, such as
  `onSubmit({ email, password })`. Copy them from
  [`templates/auth/`](../templates/auth).
- **Root and Metro:** see [Installation](#installation); `npx @thewhileloop/whileui doctor`
  checks the setup.
- **Motion:** `useMotionPolicy()` gives semantic durations, the responsive spring and
  reduced-motion behaviour.
- **Async handlers:** an action handler that returns a promise (`onSave`, `onConfirm`,
  `onSend`, `onRetry`, `onUpgrade`, `onCheckout`) keeps its button busy until it settles,
  so a second tap does nothing; a rejection is caught and the button is ready again, so
  show why it failed.
- **States:** `LoadingState`, `EmptyState` and `ErrorState` share one shape; `ErrorState`
  takes `onRetry`, and `secondaryAction` for a way out when retrying may not help.
  `Text variant="eyebrow"` is the muted section label above a title.
- **Templates:** copy-paste auth and profile screens are in
  [`templates`](../templates).

### Composition grammar

- **These are defaults for a screen with no design to match.** Given a mockup, screenshot
  or design file, match it, and use the rules below only where it is silent.
- A class on a WhileUI component beats the theme's value for the same property, so
  `rounded-full`, `h-[78px]`, `bg-…` or `text-[60px]` apply as written.
- A class for one platform or one state (`web:`, `ios:`, `active:`) does not, because the
  theme's value is still needed elsewhere. Pass `style` instead; it always comes last.
- Start with one page canvas and flat sections. Add a `Surface` only when grouping or
  elevation communicates something; do not wrap every section in a card.
- Use `level="base"` for grouped content, `raised` for selectable or floating regions,
  and `overlay` for content above the page. Avoid nesting more than one surfaced level.
- Express hierarchy through `Text` variants before custom font-size classes. Keep one
  primary action per region and constrain long-form content with `Container`.
- Forms use `FormField`; its disabled and invalid state flows into `Input`, `Textarea`,
  `NumericInput`, and `Select`. Pass a control prop only to override that inherited state.
- Chat mechanics belong to `ChatConversation` + `SmartInput`. Message payloads, tools,
  reasoning, approvals, sources, and action rows are application-owned compositions.
- Import Markdown and code rendering from their optional subpaths.

## Bundle size

Without tree shaking, Metro bundles every module an import reaches, so an app importing
from the root entry carries all of WhileUI. Two ways to carry only what you use:

- **Expo's tree shaking** (experimental): set `EXPO_UNSTABLE_TREE_SHAKING=1` and
  `EXPO_UNSTABLE_METRO_OPTIMIZE_GRAPH=1` for production exports; Metro needs no change.
  WhileUI ships ES modules
  with `"sideEffects": false`, so unused components drop out with no import changes. Test
  the production build on a device before shipping with it.
- **Per-component imports**: `@thewhileloop/whileui/components/button` reaches only the
  modules a button needs. Blocks have the same form (`@thewhileloop/whileui/blocks/layout`),
  one path per group, so a block path brings its whole group. Take `WhileUIProvider` from
  `@thewhileloop/whileui/provider`, which reaches only the root and its toasts. Every other
  name, the hooks included, comes from the root entry, and one import from it brings all
  of WhileUI unless tree shaking is on.

Both can be mixed; nothing loads twice. Measure a bundle with `EXPO_ATLAS=true npx expo export`, then `npx expo-atlas
.expo/atlas.jsonl`.

## Theme reads on the web

Components read theme CSS variables through Uniwind's `useCSSVariable` once per render.
On the web, Uniwind 1.14 answers each read with a computed-style lookup across the themed
section, so a screen that re-renders many components at once (a slider restyling a page
of cards) drops frames.

`WhileUIProvider` shares color and visual token reads across the app by default
(`shareThemeTokens`). A nested `ScopedTheme` with a different name reads its own tokens.
Pass `shareThemeTokens={false}` if the tree uses `ScopedVariables` inside a theme: Uniwind's
public theme hook reports only the theme name, so WhileUI cannot detect variable-only overrides.

WhileUI ships an optional patch for `uniwind@1.14.0` that caches each section's reads
until a theme, colour scheme or direction change, a stylesheet load,
`Uniwind.updateCSSVariables` or a media query switch. It changes nothing on iOS or
Android. With Bun, pin Uniwind exactly and copy the file from the installed package:

```bash
mkdir -p patches
cp node_modules/@thewhileloop/whileui/patches/uniwind@1.14.0.patch patches/
```

```json
{
  "dependencies": { "uniwind": "1.14.0" },
  "patchedDependencies": { "uniwind@1.14.0": "patches/uniwind@1.14.0.patch" }
}
```

Then run `bun install`. The file is a plain diff other package managers can read, but only
Bun is tested. Drop the patch when WhileUI requires a Uniwind release that caches these
reads itself.

## Vite and React Native Web

A plain Vite app runs WhileUI in `vite build` and `vite dev`, motion included. The WhileUI
Vite helper does what Metro does for an Expo app:

- picks the `.web` file of a platform pair, in a build and in the dev prebundle;
- runs Reanimated's worklet Babel plugin over WhileUI's files and the app's own that use
  Reanimated, Worklets or Gesture Handler; without it animated styles do not update.
  Another package that animates with Reanimated gets no such pass;
- transforms dependencies that publish raw JSX;
- defines `__DEV__`, `global` and `process.env.EXPO_OS`;
- for `./charts`, hands react-native-svg React Native Web's asset registry and keeps its
  Android-only sound module out;
- stops the build, naming the lines to add, when Tailwind's or Uniwind's plugin is
  missing (without Uniwind every component draws unstyled).

1. Install Vite, React Native Web, Tailwind, Uniwind, Reanimated and Babel:

```bash
bun add react-dom react-native-web uniwind tailwindcss react-native-reanimated react-native-worklets
bun add -d vite @vitejs/plugin-react @tailwindcss/vite @babel/core
```

2. `vite.config.ts`:

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { uniwind } from 'uniwind/vite';
import { withWhileUIViteCompat } from '@thewhileloop/whileui/vite';

export default defineConfig(
  withWhileUIViteCompat({
    plugins: [react(), tailwindcss(), uniwind({ cssEntryFile: './src/global.css' })],
  })
);
```

3. `src/global.css`, with a theme from `npx @thewhileloop/whileui theme --out src/theme.css`,
   imported first in the app's entry (`import './global.css';`):

```css
@import 'tailwindcss';
@import 'uniwind';
@import '@thewhileloop/whileui/whileui.css';
@import './theme.css';
```

The helper merges into the config you pass: plugins, aliases, extensions, prebundled
packages and `build.commonjsOptions.ignore` add up, and any other key you set wins,
`optimizeDeps.esbuildOptions.jsx` included, except
`build.commonjsOptions.transformMixedEsModules`, which stays `true` for react-native-svg.

4. Render the app inside `WhileUIProvider`, as on native. It brings a safe-area provider
   when none is above it.

Troubleshooting:

| Symptom                                                  | Likely cause                                              | Fix                                                                                                 |
| -------------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `Unexpected token <` from `@rn-primitives/*/dist/*.mjs`  | rn-primitives ships raw JSX in dist for some packages     | Use `withWhileUIViteCompat(...)` in `vite.config.ts`                                                |
| `className` rejected on RN primitives in consumer TS app | RN `className` augmentation not loaded from package entry | Import components from `@thewhileloop/whileui` (or side-effect import the package entry before use) |
| Theme token resolves differently on native/web           | Missing `--app-color-*` fallback for non-RN-native values | Add `--app-color-*` fallbacks in `global.css` for any `oklch(...)` token used by native APIs        |

## Theming

A theme is a set of OKLCH CSS variables in `global.css`, with a `light` and a `dark`
variant. Generate the CSS with `themePresetToCss`, which writes every token: a
hand-written block that leaves one out falls back to an unstyled value at runtime, with no
build error. You choose only the 25 base colours, or three seeds; `createThemePreset` and
`themeFromSeeds` derive the rest.

### Generate a theme

From the command line, around one brand colour, with any contrast failures listed:

```bash
npx @thewhileloop/whileui theme --brand '#0f766e' --out theme.css
```

In code, `themeFromSeeds` builds a light and dark theme from three colours, and
`themePresetToCss` writes every token, including the hex fallbacks React Native APIs need:

```ts
import { checkThemeContrast, themeFromSeeds, themePresetToCss } from '@thewhileloop/whileui/core';

const theme = themeFromSeeds({
  name: 'studio',
  description: 'Bone paper and burnt amber',
  light: { background: '#f0ede9', foreground: '#13161c', primary: '#b65400' },
  // optional: `dark` seeds (otherwise a dark page with the brand lifted to read on it),
  // `overrides` for any base colour, `visual` for radius and density tokens
});

checkThemeContrast(theme.light).filter((c) => !c.pass);
// [{ pair: 'primary on background', ratio: 4.23, min: 4.5, pass: false }, …]
const css = themePresetToCss(theme); // paste into global.css
```

Seeds are kept as given; the derived colours (muted text, text on each fill, status
colours) are tuned to WCAG AA. `checkThemeContrast` checks any palette: every text pairing
at 4.5:1 and the focus ring at 3:1, each colour measured as drawn, clipped to sRGB.
`ratio` is rounded to two places; `pass` compares the exact ratio, so 4.496:1 fails 4.5.
A failing seed is reported, never changed. The built-in presets, `WHILEUI_PRESET_SOFT`
and `WHILEUI_PRESET_ATELIER`, go through `themePresetToCss` the same way.

A light-only design calls `Uniwind.setTheme('light')` once at startup; otherwise a device
in dark mode switches WhileUI's surfaces to the dark tokens while your own colours stay
light.

Switch at runtime with `Uniwind.setTheme('dark')` (or `'light'`, `'system'`), or let
`useThemeBridge` hold the choice. It returns the chosen `mode`, the `resolvedTheme` on
screen, `setMode`, `toggleTheme` and `cycleMode`. `toggleTheme` always flips what is on
screen, for a sun/moon button; `cycleMode` steps light → dark → system, for a control that
shows all three. Pass an `adapter` to keep the choice across launches:

```tsx
const { resolvedTheme, toggleTheme } = useThemeBridge({
  adapter: {
    loadThemeMode: () => storage.getItem('theme') as ThemeMode | null,
    saveThemeMode: (mode) => storage.setItem('theme', mode),
  },
});
```

If `loadThemeMode` fails, the bridge starts in `initialMode`; if `saveThemeMode` fails, the
mode on screen stands and nothing is thrown.

A named extra theme is registered with `extraThemes: ['name']` in `metro.config.js` and
defined with `@variant name`. Pass named looks (`paper-light`, `paper-dark`) and the bridge
shows the one for the chosen scheme, following the device in `system`:

```tsx
<ThemeBridge mode={mode} themes={{ light: `${look}-light`, dark: `${look}-dark` }} />
```

A choice made by scheme rather than colour, such as an image for dark screens, reads
`colorSchemeOf(theme)`: `dark` for a theme named `dark` or ending in `-dark`, else `light`.

`themePresetsToCss` writes those looks into one file. Each preset becomes `<name>-light`
and `<name>-dark`, and the default (the first, or `default`) also fills the built-in
`light` and `dark`. List every name in `extraThemes`:

```ts
import { themePresetsToCss } from '@thewhileloop/whileui/core';

writeFileSync('theme.generated.css', themePresetsToCss([paper, dusk], { default: 'paper' }));
// metro.config.js: extraThemes: ['paper-light', 'paper-dark', 'dusk-light', 'dusk-dark']
```

The full token list, with each default, is in `theme-contract.ts`, and agents can read it
from the MCP server's `get_theme_tokens`.

### Build a preset in code

Use `createThemePreset` rather than a `ThemePreset` literal. It takes the 25 base colours
per scheme and derives the rest:

```ts
import { createThemePreset, themePresetToCss } from '@thewhileloop/whileui/core';

const preset = createThemePreset({
  name: 'acme',
  description: 'Acme brand palette.',
  light: { background: '...', foreground: '...', primary: '...' /* 25 base keys */ },
  dark: { background: '...', foreground: '...', primary: '...' },
  visual: { radiusLg: 12 }, // optional, partial
  darkVisual: { shadowOpacityMd: 0.4 }, // optional: values that differ in dark mode
});

writeFileSync('theme.generated.css', themePresetToCss(preset));
```

The generated `@theme` block also sets Tailwind's `--radius-sm/md/lg/xl` and a `control`
spacing size from the preset, so your own classes match the components: `rounded-md` is
the preset's medium radius, and `h-control-sm`, `h-control` and `h-control-lg` (or
`min-h-*`) are its control heights. A `darkVisual` radius or control height moves these
in dark mode too. To keep a different class scale, define those variables after importing
the generated file.

A preset's `trackRadius` (`--ui-track-radius`) is the corner of every track (`Switch`,
`Progress`, `UsageBar`, `Slider`): 999, the default, draws a pill and 0 squares them. A
Switch's thumb follows it; a Slider's handle stays round.

A `ThemePreset` literal needs all 52 colours per scheme, which would duplicate what
`deriveThemeColors` computes. Override a derived value by assigning to the result.

`WHILEUI_PRESET_SOFT` is the airy default. `WHILEUI_PRESET_ATELIER` has tighter geometry,
opaque surfaces, firmer borders, real shadows, and no blur.

### Tokens without a renderer

`@thewhileloop/whileui/core` imports no React, React Native or Uniwind, so a theme script,
a test or another renderer can use it. It runs anywhere once bundled, and under Bun as
built; plain Node cannot load it (the build omits file extensions). It holds:

- the theme and visual contracts, the presets, `themeFromSeeds` and the colour maths;
- `lightOnEdge(angle, edge)` and `shadowOffset(angle, distance)`, the maths behind
  `--ui-light-angle`, for art of your own that should agree with the shadows and lit edges;
- `deriveThemeColors(base, scheme)`, which returns all 52 colours from the 25 base ones.
  `useThemeColors()` uses it too, so a missing `--color-primary-soft` derives from the
  app's own primary;
- (experimental) the agent registry and its tools;
- (experimental) the money rules: `currencyDecimals`, `amountToMinor` and
  `acceptAmountText(raw, decimals, signed)`, which returns the text an amount field keeps,
  or `null` for a keystroke it refuses. `amountToMinor(text, decimals)` returns `null` for
  text with no digit yet (`-`, `.`) and for more decimals than the currency has (`1.234`
  in euros); a trailing point reads as the whole amount, so `12.` is 1200 cents.

### Frosted surfaces

Cards and overlays take `frosted`, `blurIntensity` and `blurTintToken`
(`'surfaceElevated' | 'surfaceTranslucent' | 'card' | 'popover'`). Without a blur view
they tint only; register `expo-blur` once for real blur:

```tsx
import { BlurView } from 'expo-blur';
import { registerFrostedBlurView } from '@thewhileloop/whileui';

registerFrostedBlurView(BlurView);
```

`--ui-light-angle` sets where the interface's one light comes from (0 above, 90 from the
right). Every shadow falls away from it, and a frosted surface lights each edge as much as
it faces it, so the default lights only the top.

For a frosted look across a theme, make `surface-elevated`, `surface-border` and
`surface-highlight` translucent. The tuning tokens:

| Token                                                                     | Default      | Effect                                                         |
| ------------------------------------------------------------------------- | ------------ | -------------------------------------------------------------- |
| `--ui-blur-intensity-subtle` / `-medium` / `-strong`                      | 18 / 26 / 34 | The three blur presets                                         |
| `--ui-frosted-android-tint-alpha-scale`                                   | 1.18         | Android needs denser tint; `1` matches iOS and web             |
| `--ui-frosted-android-experimental-blur`                                  | 1            | Uses `expo-blur`'s experimental Android blur; `0` turns it off |
| `--ui-frosted-highlight-height`                                           | 2            | Lit-edge sheen in px; `0` removes it                           |
| `--ui-light-angle`                                                        | 0            | Where the light comes from, in degrees clockwise from the top  |
| `--ui-blur-saturation-pct`                                                | 145          | Web saturation multiplier                                      |
| `--ui-frosted-backdrop-blur-intensity`, `-scale`                          | 22, 0.72     | Backdrop blur, and its ratio when a component overrides blur   |
| `--ui-drawer-frosted-inset`, `-radius`, `--ui-drawer-content-top-padding` | 10, 34, 0    | Frosted drawer shell                                           |

### Colours for React Native APIs

Icons, `ActivityIndicator` and other native APIs need hex or rgb, not OKLCH.
`useThemeColors()` returns the whole palette as React Native colours, falling back to the
`--app-color-*` tokens a generated theme includes; `useIconColors()` is the subset icons
use, with `muted` mapped to `mutedForeground`.

```tsx
const icons = useIconColors();
<Feather name="heart" size={20} color={icons.muted} />;
```

`colorWithOpacity(color, opacity)` returns a theme colour (`oklch` included) at an opacity
as `rgba()`, for a fade or a tint; a value it cannot parse comes back unchanged.

```tsx
const colors = useThemeColors();
const scrim = [colorWithOpacity(colors.background, 0), colors.background];
```

Input, Textarea, NumericInput and SmartInput pick theme colours when you omit
`placeholderTextColor`, and Spinner, LoadingState and LoadingScreen when you omit the
spinner's `color`.

### Interaction and motion

Press and disabled opacity, motion durations, the responsive spring and the drawer
durations are package constants on `INTERACTION_TOKENS`, not CSS variables, so a theme
does not change them. `Pressable`'s `feedback` and `disabledFeedback` apply them;
`useInteractionTokens()` reads them.

`WhileUIProvider` sets the motion policy through its `motion` prop (`'system'` by
default). It renders `MotionProvider` itself; do not wrap the app in both.

- `system` follows the device's reduced-motion setting while the app runs.
- `reduced` keeps non-spatial feedback and asks Reanimated to skip motion.
- `disabled` also resolves semantic durations to zero, for animation-free tests and
  previews.

Without either provider, `useMotionPolicy` reports `INTERACTION_TOKENS` and the
reduced-motion setting as it was at app start, which is what Reanimated reads.

```tsx
import { WhileUIProvider, useMotionPolicy } from '@thewhileloop/whileui';

<WhileUIProvider motion="system">{/* application */}</WhileUIProvider>;

function Bounce() {
  const motion = useMotionPolicy();
  // motion.durations.normal, motion.springs.responsive
}
```

## Focus rings

Every interactive component draws a `:focus-visible` ring on web, coloured by the
`--color-ring` token; restyle it in the theme, not per component.

Your own controls get the same ring by rendering through WhileUI's `Pressable`, which adds
it whenever the control has a press handler (`focusIndicator="inset"` inside a track). The
classes below are for a control that cannot be a `Pressable`.

| Export           | Use for                                                                         |
| ---------------- | ------------------------------------------------------------------------------- |
| `focusRing`      | Standalone controls — buttons, inputs, cards, nav items                         |
| `focusRingInset` | Controls flush inside a track, where an offset ring would clip (segments, tabs) |

Keyboard behaviour follows the WAI-ARIA patterns. A radio group, `SegmentedControl`,
single-choice `ToggleGroup` and tab list are one Tab stop with the arrow keys moving
inside; Space toggles a checkbox, switch or toggle and selects a radio or tab; Enter
presses a button. A `Pressable` with the `checkbox`, `switch`, `radio` or `tab` role
answers Space by itself.

Do not use a bare `outline-none`: it leaves keyboard users no indicator (WCAG 2.4.7).
`focusRing` replaces the default in the same class. The one exemption is a visually
hidden input whose visible proxy shows focus, as `OTPInput`'s cursor does.

## Component API

Each component's usage and props. The [component index](components.md) lists them by
category.

## Pressable

```tsx
import { Pressable, Text } from '@thewhileloop/whileui';

<Pressable feedback="strong" onPress={openOrder}>
  <Text>Open order</Text>
</Pressable>;
```

The base every WhileUI control renders through; build custom controls on it rather than
React Native's `Pressable`. Its handlers decide whether it is a control:

- With `onPress`, `onLongPress`, `onPressIn` or `onPressOut` it is a `button` unless you
  pass another role. On web it is also a Tab stop with a focus ring, and at least 24px,
  since `hitSlop` does nothing there.
- Without a handler it is plain content: no role, no feedback and no Tab stop.

Express state with `aria-checked`, `aria-selected` or `aria-expanded`; both platforms map
them to accessibility state. It keeps React Native's event, ref, accessibility and
function-style `style` contracts. Feedback changes opacity only, with a
motion-policy-aware transition on web.

<!-- api:Pressable -->

| Prop             | Type                | Default     | Description                                                                                                                                                                                                                            |
| ---------------- | ------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| className        | `string`            | —           | Additional classes.                                                                                                                                                                                                                    |
| feedback         | `PressedVariant`    | `'none'`    | Semantic press feedback. `none` preserves a plain React Native Pressable.                                                                                                                                                              |
| disabledFeedback | `DisabledVariant`   | `'default'` | Opacity used while the control is unavailable.                                                                                                                                                                                         |
| loading          | `boolean`           | `false`     | Loading controls are busy and non-interactive, just like disabled controls.                                                                                                                                                            |
| focusIndicator   | `FocusIndicator`    | `'ring'`    | Web only: the keyboard focus style. `inset` inside a track, `none` when a proxy draws it. No effect on iOS or Android, where the platform draws focus itself.                                                                          |
| agentConfirm     | `string \| boolean` | —           | What a person must approve before an agent presses this, as a short sentence such as `Delete the project`; `true` uses its label. The bridge's guard sees it, and without a guard the press is refused. No effect on a person's press. |

Also accepts the props of React Native's `PressableProps`.
<!-- /api:Pressable -->

### A group of your own: one Tab stop

A row of tabs or toolbar buttons is one Tab stop on web, with the arrow keys moving
inside. For a group no WhileUI component draws, such as an icon-only tab bar, put
`useRovingFocus` on the container and `rovingTabIndex` on each item: the arrows move
focus, a press selects. For one choice among several, use `ToggleGroup type="single"` or
`RadioGroup`, which also select on the arrow keys.

```tsx
import { Pressable, rovingTabIndex, useRovingFocus, View } from '@thewhileloop/whileui';

function TabBar({ value, onValueChange }: { value: Tab; onValueChange: (tab: Tab) => void }) {
  const { ref, keyboardProps } = useRovingFocus('[role="tab"]', 'horizontal');
  return (
    <View ref={ref} role="tablist" className="flex-row rounded-full bg-black" {...keyboardProps}>
      {TABS.map((tab) => (
        <Pressable
          key={tab.key}
          role="tab"
          aria-selected={tab.key === value}
          accessibilityLabel={tab.label}
          tabIndex={rovingTabIndex(tab.key === value)}
          onPress={() => onValueChange(tab.key)}
          className="h-14 flex-1 items-center justify-center"
        >
          {tab.icon}
        </Pressable>
      ))}
    </View>
  );
}
```

Both do nothing on iOS and Android.

## useMultiSelection

Experimental behaviour for a custom multi-select, such as a card picker or filter chips.
Pass every choice as `items`, spread `getGroupProps()` onto the container (`role="group"`
and `aria-label`), then spread `getItemProps(id)` onto each WhileUI `Pressable`: it
supplies the checkbox role, checked and disabled state, and activation. Each item is named
by its own words, so a description beside the label is heard too. `selected` gives the
chosen items for a summary or filters. Your layout draws the checked state and a touch
target of at least 48dp.

```tsx
import { cn, Pressable, Text, useMultiSelection, View } from '@thewhileloop/whileui';

const TOPICS = [
  { id: 'local', label: 'Local events' },
  { id: 'studio', label: 'Studio stories' },
  { id: 'offers', label: 'Member offers', disabled: true },
];

function Topics() {
  const { getGroupProps, getItemProps } = useMultiSelection({
    items: TOPICS,
    label: 'Digest topics',
    defaultValue: ['local'],
  });
  return (
    <View {...getGroupProps()} className="flex-row flex-wrap gap-2">
      {TOPICS.map(({ id, label }) => {
        const item = getItemProps(id);
        return (
          <Pressable
            key={id}
            {...item}
            className={cn(
              'min-h-12 justify-center rounded-full border px-4 active:opacity-70',
              item['aria-checked'] ? 'border-primary bg-primary' : 'border-border'
            )}
          >
            <Text className={item['aria-checked'] ? 'text-primary-foreground' : undefined}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
```

Each item is its own focus stop. Keep an item's ID when it moves or is relabelled.
Filtering or disabling an item does not clear its selection. List items not yet on screen,
such as cards in a closed sheet, so an agent can still choose them.

<!-- api:UseMultiSelection -->

| Prop             | Type                            | Default | Description                                                                            |
| ---------------- | ------------------------------- | ------- | -------------------------------------------------------------------------------------- |
| items (required) | `readonly MultiSelectionItem[]` | —       | Every item the user can choose from, including ones not on screen yet.                 |
| label            | `string`                        | —       | Names the group for agents that read the screen through `@thewhileloop/whileui/agent`. |
| value            | `readonly string[]`             | —       | Selected IDs supplied by the caller. Omit for uncontrolled selection.                  |
| defaultValue     | `readonly string[]`             | `[]`    | Initial selected IDs in uncontrolled mode.                                             |
| onValueChange    | `(value: string[]) => void`     | —       | Called with the next selection, ordered by when items were selected.                   |

<!-- /api:UseMultiSelection -->

## useSingleSelection

Experimental behaviour for a custom one-of-many control: plan cards, a segmented picker or
a tab bar. Spread `getGroupProps()` on the container and `getItemProps(id)` on each
WhileUI `Pressable`. Items are radios (`role: 'radio'`, the default) or tabs
(`role: 'tab'`); the group is one Tab stop on the web with arrow keys between items.
`TabBar`, `BottomNav` and `FloatingBottomNav` are built on it.

```tsx
function PlanPicker() {
  const plan = useSingleSelection({
    items: PLANS,
    label: 'Membership plan',
    defaultValue: 'monthly',
  });
  return (
    <View {...plan.getGroupProps()}>
      {PLANS.map(({ id, label }) => {
        const item = plan.getItemProps(id);
        return (
          <Pressable
            key={id}
            {...item}
            className={cn('rounded-lg border p-3', item['aria-checked'] && 'border-primary')}
          >
            <Text>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
```

<!-- api:UseSingleSelection -->

| Prop             | Type                             | Default        | Description                                                                                                                                                                                                                                |
| ---------------- | -------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| items (required) | `readonly SingleSelectionItem[]` | —              | Every item the user can choose from.                                                                                                                                                                                                       |
| role             | `'radio' \| 'tab'`               | `'radio'`      | `radio` for a choice among options, `tab` for switching between views: the roles a screen reader announces, and the state each carries (`checked`, `selected`).                                                                            |
| orientation      | `'horizontal' \| 'vertical'`     | `'horizontal'` | Which arrow keys move between items on the web.                                                                                                                                                                                            |
| label            | `string`                         | —              | Names the group for screen readers and for agents.                                                                                                                                                                                         |
| value            | `string`                         | —              | The chosen ID, supplied by the caller. Omit for uncontrolled selection.                                                                                                                                                                    |
| defaultValue     | `string`                         | —              | The chosen ID at first, in uncontrolled mode.                                                                                                                                                                                              |
| onValueChange    | `(value: string) => void`        | —              | Called with the ID a press or an agent chose.                                                                                                                                                                                              |
| reselect         | `boolean`                        | `false`        | A press on the chosen item is an action of its own, as on a navigation bar, where it returns the tab's stack to the top. An agent's `select` of it then calls `onValueChange` as the press does, instead of succeeding at once as a no-op. |

<!-- /api:UseSingleSelection -->

## useToggle

Experimental on/off behaviour for a custom checkbox, switch or toggle button. Spread
`getToggleProps()` on a WhileUI `Pressable` and draw the state from `checked`. With
`role: 'button'` the state is pressed on the web and selected on native. `Checkbox`,
`Switch` and `Toggle` are built on it.

```tsx
function RenewSwitch() {
  const renew = useToggle({ role: 'switch', label: 'Renew each month', defaultChecked: true });
  return (
    <Pressable {...renew.getToggleProps()} className="flex-row items-center justify-between">
      <Text>Renew each month</Text>
      <View className={cn('h-7 w-12 rounded-full', renew.checked ? 'bg-primary' : 'bg-muted')} />
    </Pressable>
  );
}
```

<!-- api:UseToggle -->

| Prop            | Type                                 | Default      | Description                                                                                                                                                          |
| --------------- | ------------------------------------ | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| role            | `'checkbox' \| 'switch' \| 'button'` | `'checkbox'` | `checkbox`, `switch`, or `button` for a toggle button: the role a screen reader announces, and how the state is exposed (`checked`, or `pressed`).                   |
| checked         | `boolean`                            | —            | The state, supplied by the caller. Omit for an uncontrolled control.                                                                                                 |
| defaultChecked  | `boolean`                            | `false`      | The state at first, in uncontrolled mode.                                                                                                                            |
| onCheckedChange | `(checked: boolean) => void`         | —            | Called with the next state on every press or agent step.                                                                                                             |
| disabled        | `boolean`                            | `false`      | Refuses presses and agent steps.                                                                                                                                     |
| label           | `string`                             | —            | Names the control for agents. Its accessible name still comes from its visible words or the caller's `aria-label`, so a description beside the label is still heard. |

<!-- /api:UseToggle -->

## useDisclosure

Experimental show/hide behaviour for a custom disclosure. Spread `getTriggerProps()` on a
WhileUI `Pressable`, which then reports expanded state, and render the content while
`open`. `Collapsible` is built on it.

```tsx
function PlanIncludes() {
  const included = useDisclosure({ label: 'What the plan includes' });
  return (
    <View>
      <Pressable {...included.getTriggerProps()}>
        <Text>What the plan includes</Text>
      </Pressable>
      {included.open ? <Text>A shelf, glaze and firing, and a guest pass.</Text> : null}
    </View>
  );
}
```

<!-- api:UseDisclosure -->

| Prop         | Type                                    | Default | Description                                                                                                                                                                |
| ------------ | --------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| open         | `boolean`                               | —       | Whether the content shows, supplied by the caller. Omit for uncontrolled.                                                                                                  |
| defaultOpen  | `boolean`                               | `false` | Whether it shows at first, in uncontrolled mode.                                                                                                                           |
| onOpenChange | `(open: boolean) => void`               | —       | Called with the next state on every press or agent step.                                                                                                                   |
| disabled     | `boolean`                               | `false` | Refuses presses and agent steps.                                                                                                                                           |
| label        | `string \| (() => string \| undefined)` | —       | Names the disclosure for agents, read when one asks, so it may be a function of what the trigger later renders. Its accessible name comes from the trigger's words.        |
| inPlace      | `boolean`                               | `false` | The content opens where it is, under the trigger, not in an overlay: an agent step may open it to look for a control inside, and puts it back if the control is not there. |

<!-- /api:UseDisclosure -->

## useHoldToRepeat

Experimental. A press that steps once, then keeps stepping while held, faster after about
a second. Spread the result on a WhileUI `Pressable`. Each repeat calls the latest
`onStep`, so it reads the last rendered value. Pass `disabled` at a bound to stop the
hold there. A screen reader or keyboard presses once per step. `NumericInput`'s steppers
are built on it.

```tsx
function AddGuest({ guests, setGuests }: GuestProps) {
  const more = useHoldToRepeat({ onStep: () => setGuests((n) => n + 1), disabled: guests >= 8 });
  return (
    <Pressable {...more} aria-label="Add a guest" disabled={guests >= 8}>
      <Text>+</Text>
    </Pressable>
  );
}
```

<!-- api:UseHoldToRepeat -->

| Prop              | Type         | Default | Description                                                                        |
| ----------------- | ------------ | ------- | ---------------------------------------------------------------------------------- |
| onStep (required) | `() => void` | —       | One step, such as adding one; called once per press, and over and over while held. |
| disabled          | `boolean`    | `false` | Stops a hold under way and refuses new ones, as at a bound.                        |

<!-- /api:UseHoldToRepeat -->

## useStepper

Experimental. Tactile numeric stepper behaviour for quantity pills, guest counters and
similar controls that need minus/plus stepping without a full text keyboard field
(`NumericInput`). Reuses `useHoldToRepeat` on the minus and plus buttons, clamps and steps
without floating-point noise, exposes one `adjustable` control for iOS VoiceOver swipes and
Web `ArrowUp`/`ArrowDown`/`Home`/`End` keys, and registers a `stepper` agent control with
`set(n)`.

```tsx
import type { ViewProps } from 'react-native';
import { Pressable, Text, useStepper, View } from '@thewhileloop/whileui';

function QuantityPill() {
  const qty = useStepper({
    label: 'Quantity',
    min: 1,
    max: 10,
    defaultValue: 1,
    formatValue: (n) => `${n} items`,
  });
  return (
    <View {...(qty.getGroupProps() as ViewProps)} className="flex-row items-center gap-2">
      <Pressable {...qty.getDecrementProps()}>
        <Text>-</Text>
      </Pressable>
      <Text>{qty.value}</Text>
      <Pressable {...qty.getIncrementProps()}>
        <Text>+</Text>
      </Pressable>
    </View>
  );
}
```

<!-- api:UseStepper -->

| Prop             | Type                        | Default | Description                                                                           |
| ---------------- | --------------------------- | ------- | ------------------------------------------------------------------------------------- |
| value            | `number`                    | —       | Current value, supplied by the caller. Omit for uncontrolled mode.                    |
| defaultValue     | `number`                    | —       | Starting value in uncontrolled mode. Defaults to `min` (0 when omitted).              |
| onValueChange    | `(value: number) => void`   | —       | Called with the next clamped value after a tap, hold, key, swipe or agent step.       |
| min              | `number`                    | `0`     | Lowest allowed value.                                                                 |
| max              | `number`                    | —       | Highest allowed value. Omit for no upper bound.                                       |
| step             | `number`                    | `1`     | Amount added or subtracted per step.                                                  |
| label (required) | `string`                    | —       | Names the stepper for screen readers and agents, such as "Guests" or "Quantity".      |
| formatValue      | `(value: number) => string` | —       | Spoken value text for screen readers (`aria-valuetext`). Defaults to `String(value)`. |
| disabled         | `boolean`                   | `false` | Disables both buttons, keyboard/swipe adjustments and agent steps.                    |

<!-- /api:UseStepper -->

## useSteps

Experimental. Multi-step wizard and progress tracker behaviour. Tracks the current step ID,
zero-based `index`, `progress` (`0` to `1`), `isFirst`/`isLast`, `statusOf(id)`
(`complete`, `current`, `upcoming`), `next()`/`back()`/`go(id)` (skipping disabled steps),
`aria-current="step"` on web, and a `steps` agent control. Pass `interactive={false}` for a
read-only order or delivery tracker.

```tsx
import { Button, ButtonText, Pressable, Text, useSteps, View } from '@thewhileloop/whileui';

const STEPS = [
  { id: 'details', label: 'Details' },
  { id: 'payment', label: 'Payment' },
  { id: 'confirm', label: 'Confirm' },
];

function CheckoutSteps() {
  const flow = useSteps({ steps: STEPS, label: 'Checkout steps' });
  return (
    <View className="gap-3">
      <View {...flow.getGroupProps()} className="flex-row gap-2">
        {STEPS.map((step) => (
          <Pressable key={step.id} {...flow.getStepProps(step.id)}>
            <Text>{step.label}</Text>
          </Pressable>
        ))}
      </View>
      <Button disabled={flow.isLast} onPress={flow.next}>
        <ButtonText>Continue</ButtonText>
      </Button>
    </View>
  );
}
```

<!-- api:UseSteps -->

| Prop             | Type                   | Default | Description                                                                                                                                                                         |
| ---------------- | ---------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| steps (required) | `readonly StepItem[]`  | —       | Ordered steps in the flow.                                                                                                                                                          |
| label (required) | `string`               | —       | Names the step list for screen readers and agents, such as "Checkout steps".                                                                                                        |
| value            | `string`               | —       | Current step ID, supplied by the caller. Omit for uncontrolled mode.                                                                                                                |
| defaultValue     | `string`               | —       | Initial step ID in uncontrolled mode. Defaults to the first step's ID.                                                                                                              |
| onValueChange    | `(id: string) => void` | —       | Called with the next step ID when moving forward, back or jumping directly.                                                                                                         |
| interactive      | `boolean`              | `true`  | Whether users and agents may jump directly to steps by pressing them. Set `false` for a read-only progress tracker whose state moves via `next()` / `back()` or controlled `value`. |

<!-- /api:UseSteps -->

## Writing a behaviour

Experimental. When no hook fits, write the behaviour the way the hooks above are written,
so the control works for touch, keyboard, screen readers and agents:

1. **Reuse first.** A press, an on/off, one of many, several of many and show/hide are
   `Pressable`, `useToggle`, `useSingleSelection`, `useMultiSelection` and
   `useDisclosure`. Compose them before writing a new one.
2. **State.** `value` / `onValueChange`, with `defaultValue` for uncontrolled use.
3. **Props, not pixels.** Return the props a control needs (role, `aria-*` state, name,
   disabled, activation) for the caller to spread on WhileUI's `Pressable` or a `View`.
4. **`useAgentControl`.** Give it a `kind`, the `label` a screen reader says, a `read()`
   of what a person can see, and `actions` that state the result wanted (`set(4)`, not
   "up one"). Throw to refuse, saying what the control takes. Return `'unchanged'` when
   the control already holds what was asked in another form (`'5'` for a field holding
   5), so the step succeeds as a no-op. Overlay reach, `AgentHidden`, the guard, label
   lookup and waiting for renders are handled for you.
5. **A test.** Drive it with `agentAct` from `@thewhileloop/whileui/agent` outside React's
   `act()`, and assert what the screen shows.

Call a behaviour hook in the component that draws its control: a hook registers with
agents when it runs, so one called above a condition that hides its control offers agents
a control nobody can see.

```tsx
import { Pressable, Text, useAgentControl, View } from '@thewhileloop/whileui';

function useRating({ label, value, onValueChange, max = 5 }: RatingProps) {
  useAgentControl({
    kind: 'rating',
    label,
    read: () => ({ value, max }),
    actions: {
      set: (input) => {
        const next = Number(input);
        if (!Number.isInteger(next) || next < 1 || next > max) {
          throw new Error(`"${label}" takes a whole number from 1 to ${max}.`);
        }
        onValueChange(next);
      },
    },
  });
  return {
    // One adjustable control to a screen reader, which swipes it up and down.
    getGroupProps: () => ({
      accessible: true,
      accessibilityRole: 'adjustable' as const,
      'aria-label': label,
      'aria-valuemin': 1,
      'aria-valuemax': max,
      'aria-valuenow': value,
      accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
      onAccessibilityAction: (event: { nativeEvent: { actionName: string } }) =>
        onValueChange(
          Math.min(
            max,
            Math.max(1, value + (event.nativeEvent.actionName === 'increment' ? 1 : -1))
          )
        ),
    }),
    // The stars are for touch; the group above is what assistive technology moves.
    getStarProps: (star: number) => ({ onPress: () => onValueChange(star) }),
  };
}

// In a test: the bridge renders between steps, so run it outside `act()`.
globalThis.IS_REACT_ACT_ENVIRONMENT = false;
const outcome = await agentAct([{ label: 'Your rating', action: 'set', args: [4] }]);
```

## Agent bridge

Experimental. `@thewhileloop/whileui/agent` lets an agent read and operate a screen
through the actions WhileUI's controls declare. Install it in development, before the
first render:

```tsx
import { installAgentBridge } from '@thewhileloop/whileui/agent';

if (__DEV__) installAgentBridge();
```

Every library control registers itself once agents are turned on. `installAgentBridge`
turns them on; an app whose own assistant drives its screens in a release build calls
`enableAgentControls()` instead, also before the first render (a control mounted earlier
is not registered). Until then nothing registers.

| Kind                                                                     | Registered by                                                                                                  | Actions                           | State                                             |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | --------------------------------- | ------------------------------------------------- |
| `button`, `link`, `menuitem`                                             | Every `Pressable` with an `onPress`: `Button`, menu items, rows, cards                                         | `press()`                         | `disabled`, `busy` while `loading`                |
| `checkbox`, `switch`, `toggle`, `disclosure`                             | `Checkbox`, `Switch`, `Toggle`, `Collapsible`, `useToggle`, `useDisclosure`                                    | `set(true \| false)`              | `checked`, `pressed` or `open`                    |
| `radio-group`, `segmented-control`, `tabs`, `toggle-group`, `navigation` | Those components, `TabBar`, `BottomNav`, `FloatingBottomNav`, `DrawerMenu` (even closed), `useSingleSelection` | `select(id)`                      | `value`, `items` with `selected`                  |
| `toggle-group` (`multiple`), `multi-selection`, `accordion`              | `ToggleGroup`, `useMultiSelection`, `Accordion`                                                                | `toggle(id)`                      | `value`, `items` with `selected`                  |
| `select`, `option`                                                       | `SelectTrigger` (and `SelectField`), each open `SelectItem`                                                    | `press()`                         | `value`, `expanded`; `selected`                   |
| `context-menu`                                                           | `ContextMenuTrigger`                                                                                           | `open()`, `press()`               | `expanded`, `disabled`                            |
| `text-field`                                                             | `Input`, `SearchField`, `Textarea`, `SmartInput` (including in `Chat`)                                         | `set(text)`                       | `value`; `secret` for a password                  |
| `number-field`, `code-field`                                             | `NumericInput`, `OTPInput`                                                                                     | `set(value)`                      | `value`, bounds; a secure code's `filled`         |
| `date-field`, `date-range-field`, `time-field`                           | `DatePickerModal`, `DatePickerInline`, `DateRangePickerModal`, `TimePickerModal`                               | `set(value)`, `set(null)`         | `value`                                           |
| `chart`                                                                  | `LineChart`, `BarChart`, `Sparkline`, `DonutChart`, unless labelled `""`                                       | none: read-only                   | `summary`, `values` with `label`, `value`, `text` |
| `slider`                                                                 | `Slider`, `RangeSlider`, `useSlider`                                                                           | `set(value)`, `set(low, high)`    | `value`, `text`, `min`, `max`, `step`             |
| `token-input`                                                            | `TokenInput`                                                                                                   | `set(...tokens)`                  | `tokens`, `suggestions`, `maxTokens`              |
| `amount-field`                                                           | `AmountInput`, `useAmountInput`                                                                                | `set(text)`                       | `value`, `minor`, `currency`, `decimals`          |
| `combobox`                                                               | `Autocomplete`, `useCombobox`                                                                                  | `set(text)`, `select(id)`         | `text`, `value`, `suggestions`, `expanded`        |
| `swipe-row`                                                              | `SwipeRow`, `useSwipeActions`                                                                                  | each action's `id`, and `press`   | `open`, `actions`                                 |
| `reorderable-list`                                                       | `ReorderableList`, `useReorder`                                                                                | `move(id, index)`                 | `order`                                           |
| `carousel`                                                               | `Carousel`, `useCarousel`                                                                                      | `go(index)`                       | `index`, `count`, `slides`                        |
| `rating`                                                                 | `Rating`, `useRating`                                                                                          | `set(stars)`; none when read-only | `value`, `max`, `readOnly`                        |
| `stepper`                                                                | `useStepper`                                                                                                   | `set(value)`                      | `value`, `min`, `max`, `step`, `disabled`         |
| `steps`                                                                  | `useSteps`                                                                                                     | `select(id)`; none when read-only | `value`, `items` with `selected`                  |
| `status`                                                                 | A visible `Toast`, on every layer                                                                              | `dismiss()`, `action()`           | `description`, `variant`, `action`                |

A `Pressable` that carries state (`aria-checked`, `aria-pressed`, `aria-expanded`,
`aria-selected`, `aria-current`) or a role with its own meaning is left to the component
that owns the state, so a checkbox registers once. Your own `Pressable` that sets
`aria-expanded` or `aria-checked` by hand is therefore invisible to agents: take the state
from `useDisclosure`, `useToggle` or `useSingleSelection`, which register it.

A control's `label` is what a screen reader would call it: the caller's `aria-label` or
`accessibilityLabel`, then a field's `FormLabel`, then its words, then a placeholder.

- A pressable's words are read from its own children, not from inside a child component,
  so a card that draws its text in its own component reaches agents unnamed, by `ref`.
  Give it an `accessibilityLabel` only if that label contains every word the card shows
  (WCAG 2.5.3).
- A group without a name has none; find it with `query` by an item's label.
- A `DrawerMenu` without a `label` is `Menu`.

When two controls share a label (an `Email` field in two forms, a `Mute` button on every
row), a step puts the control's `section` in front: `Sign in > Email`. `section` lists the
named parts of the screen it sits in, outermost first; the nearest is enough. A label that
names several controls fails with each one's full name.

```tsx
import { AgentSection } from '@thewhileloop/whileui';

<AgentSection label="Sign in">
  <SignInForm />
</AgentSection>;
```

Name a section after the heading a person sees over it. `SectionedList` names each run of
rows after its heading, and `ListItem` names its `action` slot's control after the row's
`title` (`Ama Mensah > Mute`). A tab's panel, an accordion section and a collapsible's
content are sections named after their group and trigger: `Settings > Billing > Card
name`. A name known only after mount takes a function as `label`, read each time an agent
asks; keep it stable with `useCallback`. An overlay starts its sections afresh.

`snapshot()` lists every reachable control with a `ref`, `label`, `section`, `state` and
the `actions` it accepts. When the screen has closed tabs, accordion sections or
collapsibles, its last entry, of kind `closed`, names them in `state.places`. `query(text)`
returns the controls whose label, section, or items' labels or ids contain `text`, and the
closed places whose names do. `act(steps)` runs `{ ref | label, action, args }` steps in
order, each after the previous one has rendered, so one call can open a screen, fill the
fields it mounts and save:

```json
[
  { "label": "Menu", "action": "select", "args": ["forms"] },
  { "label": "Edit profile", "action": "press" },
  { "label": "Display name", "action": "set", "args": ["Ana Lima"] },
  { "label": "Save", "action": "press" },
  { "label": "Display name", "action": "expect", "args": [{ "value": "Ana Lima" }] }
]
```

`expect`, which every control takes, passes when the control's state holds the given
values (only the keys named), waiting up to 1.5 seconds. It never runs the guard.

A step waits up to 1.5 seconds for its control to mount. `act` stops at the first step
refused and returns each step's state as rendered. It refuses, with a message the agent
can act on:

- an undeclared action, or a disabled or busy control;
- an unknown item (the message lists the known ones), a number out of range, a code that
  is not digits, or text past `maxLength`;
- a read-only field, or a controlled field with no `onChangeText`;
- a label that names two controls, unless only one of them takes the action;
- a `set`, `select`, `toggle`, `move` or `go` that leaves the state as it was because the
  app's `onValueChange` ignored it. A `press` may change nothing.

A step asking for what the control already holds succeeds at once and runs nothing, not
even the guard; its result carries `unchanged: true`, so repeating a call is safe. Setting
an on/off control states the wanted state rather than flipping it.

Fields:

- A picker registers itself as a field, so its trigger button is left out. It is set to
  `YYYY-MM-DD` (two for a range) or a 24-hour `HH:MM`, checked against its bounds and
  minute step. While a picker is open, an agent sets its draft, as a tap on a day would,
  and its confirm button keeps it.
- A controlled field changes through its `onChangeText`, so the form validates the text as
  a person's. An uncontrolled one holds the agent's text and keeps taking keystrokes.
- A password's or a secure code's text is never read.

A navigator keeps a tab's screen mounted after you leave it, so its controls stay
registered. With expo-router, pass `focusedScreenLayout` from
[`@thewhileloop/whileui/expo-router`](#expo-router) as each navigator's `screenLayout`.
Elsewhere, wrap each screen in `AgentHidden` with `hidden` set while it is out of view; an
outer `AgentHidden` still wins.

An agent reaches what a person can. While a modal overlay (a sheet, a dialog, an open
drawer, a select, a menu) is open, only its controls are in the snapshot, and a step aimed
behind it is refused as "behind an open overlay". An overlay's controls leave the moment
it starts closing. Menus and selects work as for a person: press the trigger, then the
item; a select's options are listed only while it is open. A toast is readable on every
layer.

The open overlay is the first control listed, of kind `dialog`: its `label` is its title
and its `state` holds its `description`. Where a person can dismiss it (Android back or
Escape), it takes `dismiss`, which closes it the same way, so a sheet guarding unsaved
changes still asks. A `Dialog`, `AlertDialog`, `Sheet` or `FormModalScreen` reports its
title and description parts; give an overlay without a title a `label`.

Each step's result lists the toasts it raised, in order, as `statuses` (`kind`, `label`
and `state`, without a `ref`), absent when there are none. A toast raised after the step's
render, such as by a save that resolves later, is not listed; a snapshot finds it. Toast
timers pause from the start of an `act` call to its answer, then restart in full. A toast
waiting for a closing `FormModalRoute` is listed before it shows: take its `ref` from a
later snapshot to press its action.

```json
{
  "ref": "c12",
  "action": "press",
  "ok": true,
  "state": {},
  "statuses": [{ "kind": "status", "label": "Invoice sent", "state": { "action": "View" } }]
}
```

`<AgentHidden>` keeps everything inside it out of the snapshot while a person uses it as
usual: for a payment form, an admin tool, anything an agent must neither read nor operate.

A control that needs a person's approval sets `agentConfirm` on its `Pressable` (and so on
`Button` and `AlertDialogAction`): a short sentence saying what the person approves, or
`true` for its label. A `destructive` `Button` or `AlertDialogAction` sets it to `true`;
pass `agentConfirm={false}` for one an agent may press freely, such as a trigger that
only opens a confirming dialog. The snapshot shows it as `confirm`. Without a guard, a
step on such a control is refused and every other step runs.

A guard runs before every step with the control's `kind`, `label`, `state`, `confirm`, the
`action` and its `args`, and `look` when the step only opens a closed place to look
(below). `true` lets the step run, `false` or a message refuses it, and a promise can wait
for a person; a throw or rejection refuses with its message. A guard that returns `true`
without reading `confirm` approves for the person:

```tsx
installAgentBridge({
  guard: ({ confirm }) => (confirm ? askPerson(confirm) : true),
});
```

A handler can tell an agent's change from a person's with `isAgentActing()`, true while a
step runs (to log it, or offer an undo). Read it before the handler's first `await`.

`act` calls run one at a time, in order. Each takes an `AbortSignal` as `{ signal }`: a
cancelled call that has not started never runs, and a running one stops before its next
step, or at once while its guard waits for a person.

`subscribe(listener)` calls `listener` after each frame that changed the snapshot, with
`added` (controls that came within reach), `changed` (label, state or actions) and
`removed` (refs that left), and returns an unsubscribe function. Changes out of reach are
not reported; reaching or leaving reach is. In the app's own code the call is
`agentSubscribe`, from `@thewhileloop/whileui/agent`.

A control whose state moves on its own many times a second (a playhead, a timer, upload
progress) passes `live: true` to `useAgentControl`. Subscribers then hear of it at most
twice a second, always ending on the latest, and the snapshot marks it `live`.

A step that names a closed place in front of its label (`Settings > Billing > Card name`,
or `Billing > Card name`) opens that place; one whose label names nothing on screen looks
for it. A step that still finds nothing fails with up to five on-screen names sharing a
word with it. The search looks behind the screen's closed places: closed tabs of a
`Tabs`, closed sections of an `Accordion`, a closed `Collapsible`, and one level inside
each, at most 24 places or 3 seconds. It waits for the screen to settle first; an `expect`
step never looks. Each place opened to look is a step for the guard, under the control's
own action (`select`, `toggle` or `set`) with `look: true`; a refused or disabled place
stays closed. Every place is put back; when exactly one holds the control, it opens again,
the step runs there, and the result lists it: `"opened": ["Settings > Billing"]`. That
last opening asks the guard again without `look`, so a guard may let looks through and
still ask a person. When several places hold the control, the step fails and names each.
Subscribers hear only the place left open. Navigation, selects, menus and anything that
opens an overlay are never opened to look. A caller-drawn disclosure takes part with
`useDisclosure({ inPlace: true })`.

Limits of a look:

- It waits one frame after opening a place, so content that mounts later (a tab that
  fetches first) is not found; open it with a step of its own.
- Opening and putting back run the control's own handlers. A handler with side effects,
  such as analytics, can skip them while `isAgentActing()` is true. Another client's
  `snapshot` or `read` during a look sees the place open.
- A person who moves a place while it is open to look keeps what they chose: the look
  stops, puts nothing back, and the step fails asking the agent to read the screen again.
- A place that cannot close again, such as an `Accordion` section with
  `collapsible={false}` when none was open before, stays open.
- Opening another tab unmounts the open one for a moment, so a field there that keeps its
  own state loses what was typed. A step that names its place (`Show fees > Fee note`)
  looks only there first; keep a form's values in its owner's state when an agent fills
  it across tabs.

`read()` returns the text a person can see: the open overlay's when one is open, otherwise
the screen's, grouped by section in order of first appearance, top to bottom, with
headings marked. Every `Text`, `Label` and `ButtonText` reports its words while the bridge
is installed; text inside `AgentHidden` or marked `aria-hidden` does not. A `Text` holding
only strings and other texts is one line; one holding anything else gives its own words
and leaves each text inside to give its own. A screen longer than about a thousand words
stops at the first line that does not fit and ends with `more`, the lines left out; a
single longer line is shortened. `read({ section: 'Billing' })` reads one part. Text keeps
the place it had when first drawn, so a banner that mounts later at the top is read after
what was already there.

```json
{
  "sections": [
    { "lines": [{ "text": "Account", "heading": true }] },
    { "section": "Balance", "lines": [{ "text": "You have 3 payments waiting." }] }
  ]
}
```

Text drawn with React Native's own `Text`, as a third-party chart may do, is not read.
Wrap it in `AgentText` with the words a person sees; WhileUI texts inside defer to it:

```tsx
import { AgentText } from '@thewhileloop/whileui';

<AgentText text={`Revenue rose ${change}% this quarter`}>
  <ThirdPartyChart data={revenue} />
</AgentText>;
```

- **iOS, Android and web (dev server):** in development, all three platforms join the Expo
  dev server's plugin channel, `AGENT_PLUGIN_NAME` (`whileui-agent`), discovered from the
  bundle or page URL. On the web, `window.__agent` is also set directly.
- **CLI & MCP:** run `npx @thewhileloop/whileui agent` (`snapshot`, `query`, `read`, `act`,
  `watch`, `audit` — with `--server`, `--platform ios|android|web`, `--all`), or use the
  live tools in `@thewhileloop/whileui-mcp` (`app_snapshot`, `app_audit`, `app_read`,
  `app_act`). `audit` reports unnamed controls, shared names within a section, and trapped
  screens, exiting non-zero on any.

An app's own assistant drives its screens the same way, with no dev server. `agentTools`
describes `snapshot`, `query`, `read` and `act` as model tools (`name`, `description`,
JSON Schema `inputSchema`). Send them with the conversation; when the model calls one, run
it in the app and send back the result. Set the guard with `setAgentGuard`, which
`installAgentBridge` calls for you:

```tsx
import {
  agentAct,
  agentQuery,
  agentRead,
  agentSnapshot,
  agentTools,
  setAgentGuard,
  type AgentStep,
} from '@thewhileloop/whileui/agent';

setAgentGuard(({ confirm }) => (confirm ? askPerson(confirm) : true));

function runTool(name: string, input: { text?: string; section?: string; steps?: AgentStep[] }) {
  if (name === 'snapshot') return agentSnapshot();
  if (name === 'query') return agentQuery(input.text ?? '');
  if (name === 'read') return agentRead({ section: input.section });
  if (name === 'act') return agentAct(input.steps ?? []);
  throw new Error(`No tool "${name}".`);
}
```

The Meridian showcase app does this in
[`agent-run.tsx`](../apps/showcase/meridian/src/agent-run.tsx), stopping at an
`agentConfirm` button so the last tap is the person's.

Actions change state as a press or keystroke does without touching the screen, so they
prove nothing about gestures, focus, the keyboard or the OS accessibility tree. Test those
on a device or in a browser.

### The registry, for a renderer of its own

`useAgentControl` and the overlays are built on the registry `@thewhileloop/whileui/core`
exports, which needs no React Native:

- `registerAgentControl(control)` adds an `AgentControl` and returns its remover; nothing
  is kept until `enableAgentControls` runs.
- `openAgentLayer(name)` marks a modal overlay open until the function it returns runs. An
  agent sees only the newest layer.
- `noteAgentChange()` says a control rendered, mounted or unmounted, or a layer opened or
  shut. Subscribers' check runs once after the frame, only while something subscribes.
- `reportAgentStatus(status)` adds a status, such as a toast, to the running step.
- `isAgentRunning()` is true from the start of an `act` call to its answer, and
  `subscribeAgentRunning(listener)` hears it change.

## Button

```tsx
import { Button, ButtonText, ButtonIcon } from '@thewhileloop/whileui';

<Button onPress={saveDraft}>
  <ButtonIcon>
    <Icon />
  </ButtonIcon>
  <ButtonText>Save draft</ButtonText>
  {/* Placement is child order — a trailing ButtonIcon renders after the label. */}
  <ButtonIcon>
    <Icon />
  </ButtonIcon>
</Button>;
```

`size="icon"` is a square at the default control height; `size="icon-sm"` a square at the
small one, for inside a field or a dense row, reaching 48dp through `hitSlop`. Name an
icon button with `accessibilityLabel`.

<!-- api:Button -->

| Prop             | Type                                                                          | Default     | Description                                                                                                                                                                                                                            |
| ---------------- | ----------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| children         | `React.ReactNode`                                                             | —           |                                                                                                                                                                                                                                        |
| className        | `string`                                                                      | —           | Additional classes.                                                                                                                                                                                                                    |
| disabled         | `boolean`                                                                     | `false`     | Disable the button.                                                                                                                                                                                                                    |
| loading          | `boolean`                                                                     | `false`     | Shows a centered spinner over the hidden children, exposes busy state, and prevents interaction. The button keeps the name its children gave it, unless `aria-label` or `accessibilityLabel` names it.                                 |
| disabledFeedback | `DisabledVariant`                                                             | —           | Opacity used while the control is unavailable.                                                                                                                                                                                         |
| focusIndicator   | `FocusIndicator`                                                              | `'ring'`    | Web only: the keyboard focus style. `inset` inside a track, `none` when a proxy draws it. No effect on iOS or Android, where the platform draws focus itself.                                                                          |
| agentConfirm     | `string \| boolean`                                                           | —           | What a person must approve before an agent presses this, as a short sentence such as `Delete the project`; `true` uses its label. The bridge's guard sees it, and without a guard the press is refused. No effect on a person's press. |
| size             | `'sm' \| 'lg' \| 'default' \| 'icon' \| 'icon-sm'`                            | `'default'` |                                                                                                                                                                                                                                        |
| variant          | `'default' \| 'destructive' \| 'outline' \| 'secondary' \| 'ghost' \| 'link'` | `'default'` |                                                                                                                                                                                                                                        |

Also accepts the props of `PressableProps`.
<!-- /api:Button -->

## FAB

One primary action, raised above the content. Pass the glyph as children, coloured from
`useIconColors()`.

```tsx
import { FAB, useIconColors } from '@thewhileloop/whileui';
import { Feather } from '@expo/vector-icons';

function NewPiece({ create }: { create: () => void }) {
  const icons = useIconColors();
  return (
    <FAB label="New piece" onPress={create}>
      <Feather name="plus" size={24} color={icons.primaryForeground} />
    </FAB>
  );
}
```

<!-- api:Fab -->

| Prop             | Type                                                     | Default      | Description                                                                                                                                                                                                                                                     |
| ---------------- | -------------------------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| label (required) | `string`                                                 | —            | What the action does, for screen readers. Required: a FAB is an icon with no text, so without this it announces as an unlabelled button.                                                                                                                        |
| children         | `React.ReactNode`                                        | —            | The glyph. Icon libraries need a concrete colour, so read it from `useIconColors`.                                                                                                                                                                              |
| safeArea         | `boolean`                                                | `false`      | Add the safe-area insets to the floating position, for a FAB over a full-screen view; without them it sits in the home indicator and the curved corner. Leave it off above a tab bar: the tab bar already clears the inset, though the screen still reports it. |
| className        | `string`                                                 | —            | Additional classes.                                                                                                                                                                                                                                             |
| feedback         | `PressedVariant`                                         | —            | Semantic press feedback. `none` preserves a plain React Native Pressable.                                                                                                                                                                                       |
| loading          | `boolean`                                                | —            | Loading controls are busy and non-interactive, just like disabled controls.                                                                                                                                                                                     |
| disabledFeedback | `DisabledVariant`                                        | —            | Opacity used while the control is unavailable.                                                                                                                                                                                                                  |
| focusIndicator   | `FocusIndicator`                                         | `'ring'`     | Web only: the keyboard focus style. `inset` inside a track, `none` when a proxy draws it. No effect on iOS or Android, where the platform draws focus itself.                                                                                                   |
| agentConfirm     | `string \| boolean`                                      | —            | What a person must approve before an agent presses this, as a short sentence such as `Delete the project`; `true` uses its label. The bridge's guard sees it, and without a guard the press is refused. No effect on a person's press.                          |
| size             | `'sm' \| 'lg' \| 'default'`                              | `'default'`  |                                                                                                                                                                                                                                                                 |
| variant          | `'default' \| 'destructive' \| 'secondary' \| 'surface'` | `'default'`  |                                                                                                                                                                                                                                                                 |
| placement        | `'inline' \| 'floating' \| 'floating-left'`              | `'floating'` |                                                                                                                                                                                                                                                                 |

Also accepts the props of `PressableProps`.
<!-- /api:Fab -->

`FABGroup` floats bottom-right and stacks its FABs in a column, whatever their
`placement`. Sizes start at 48dp, so a FAB never needs `hitSlop`.

<!-- api:FabGroup -->

| Prop      | Type      | Default | Description                                                    |
| --------- | --------- | ------- | -------------------------------------------------------------- |
| safeArea  | `boolean` | `false` | As on `FAB`: add the safe-area insets, for a full-screen view. |
| className | `string`  | —       |                                                                |

Also accepts the props of `ViewProps`.
<!-- /api:FabGroup -->

A floating FAB sits 24dp from the bottom and side of its positioned ancestor. A list
behind one ends with room for it:
`contentContainerStyle={{ paddingBottom: fabClearance() }}`, passing the FAB's `size`
when not the default, and for a `safeArea` FAB the bottom inset too:
`fabClearance('default', useSafeAreaInsets().bottom)`.

## Text

`Text` variants map to the theme's typography tokens. A size class (`text-6xl`,
`text-[60px]`) still wins over the variant's size, keeping its weight, colour and role.
`heading` also sets `accessibilityRole="header"` unless the caller supplies another role.

`display` is the largest size, for an amount or metric that leads its screen. It reads
`--ui-font-size-display` (36 by default). It is not a heading; give it a role yourself if
it titles the screen.

Custom fonts: React Native needs one family per weight, so wrap the app in `FontProvider`
with a `FontFamilyMap`. Every WhileUI part that draws words picks the family from its
weight class; text fields type in `font-normal`. Never pass `fontWeight` with a family:
Android draws a synthetic bold.

```tsx
import { FontProvider, type FontFamilyMap } from '@thewhileloop/whileui';

const fonts: FontFamilyMap = {
  'font-normal': 'Brand_400Regular',
  'font-medium': 'Brand_500Medium',
  'font-semibold': 'Brand_600SemiBold',
  'font-bold': 'Brand_700Bold',
};

<FontProvider value={fonts}>{app}</FontProvider>;
```

Two optional faces sit beside the weights. `'font-display'` draws `display` and `heading`
text and any `Text` with the `font-display` class; `'font-mono'` draws `variant="code"`
and any `Text` with `font-mono`. A face wins over the weight; leave a key out and that
text keeps its weight's family.

```tsx
const fonts: FontFamilyMap = {
  'font-normal': 'Geist_400Regular',
  'font-semibold': 'Geist_600SemiBold',
  'font-bold': 'Geist_700Bold',
  'font-display': 'InstrumentSerif_400Regular',
  'font-mono': 'GeistMono_500Medium',
};
```

<!-- api:Text -->

| Prop      | Type                                                                                                                    | Default     | Description |
| --------- | ----------------------------------------------------------------------------------------------------------------------- | ----------- | ----------- |
| className | `string`                                                                                                                | —           |             |
| size      | `'base' \| 'xs' \| 'sm' \| 'lg' \| 'xl' \| '2xl' \| '3xl'`                                                              | —           |             |
| variant   | `'default' \| 'heading' \| 'display' \| 'title' \| 'subtitle' \| 'body' \| 'caption' \| 'label' \| 'eyebrow' \| 'code'` | `'default'` |             |

Also accepts the props of React Native's `TextProps`.
<!-- /api:Text -->

## Input

```tsx
import { Input, useIconColors } from '@thewhileloop/whileui';
import { Feather } from '@expo/vector-icons';

function Fields({ email, setEmail }: EmailProps) {
  const icons = useIconColors();
  return (
    <>
      <Input placeholder="Email" value={email} onChangeText={setEmail} />
      <Input
        placeholder="Search"
        prefix={<Feather name="search" size={16} color={icons.muted} aria-hidden />}
      />
    </>
  );
}
```

On iOS and Android, text fields draw the caret and selection in the theme's primary
colour; pass `selectionColor` (and `cursorColor` on Android) to override it. On web,
autofilled fields keep their themed colours.

<!-- api:Input -->

| Prop           | Type                              | Default     | Description                                                                                                                                          |
| -------------- | --------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| aria-invalid   | `boolean`                         | —           |                                                                                                                                                      |
| className      | `string`                          | —           |                                                                                                                                                      |
| prefix         | `React.ReactNode`                 | —           | Shown before the text. A decorative icon here needs `aria-hidden`; screen readers otherwise stop on it as a separate element and read out its glyph. |
| suffix         | `React.ReactNode`                 | —           | Shown after the text: a unit, or a control such as a clear button.                                                                                   |
| inputClassName | `string`                          | —           |                                                                                                                                                      |
| variant        | `'default' \| 'error' \| 'plain'` | `'default'` |                                                                                                                                                      |

Also accepts the props of `TextInputProps`.
<!-- /api:Input -->

## NumericInput

```tsx
import { NumericInput } from '@thewhileloop/whileui';

<NumericInput
  value={amount}
  onValueChange={setAmount}
  prefix={<Text className="text-muted-foreground">$</Text>}
  suffix={<Text className="text-muted-foreground">USD</Text>}
  min={0}
  step={0.5}
  showSteppers
  size="compact"
/>;
```

The figure is never rounded to `step`; a stepper takes 12.99 to 13.99 with a step of 1.

<!-- api:NumericInput -->

| Prop           | Type                              | Default     | Description                                                                                                                                                                                           |
| -------------- | --------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| aria-invalid   | `boolean`                         | —           |                                                                                                                                                                                                       |
| className      | `string`                          | —           |                                                                                                                                                                                                       |
| inputClassName | `string`                          | —           |                                                                                                                                                                                                       |
| prefix         | `React.ReactNode`                 | —           |                                                                                                                                                                                                       |
| suffix         | `React.ReactNode`                 | —           |                                                                                                                                                                                                       |
| value          | `number \| null`                  | —           | Controlled numeric value.                                                                                                                                                                             |
| defaultValue   | `number`                          | —           |                                                                                                                                                                                                       |
| onValueChange  | `(value: number \| null) => void` | —           | Called with the figure as it is typed, and again when leaving or submitting the field brings it into `min` and `max`, before `onSubmitEditing` runs. A figure already in range is not reported twice. |
| min            | `number`                          | —           | The lowest value; a typed figure below it is raised to it on leaving the field.                                                                                                                       |
| max            | `number`                          | —           | The highest value; a typed figure above it is lowered to it on leaving the field.                                                                                                                     |
| step           | `number`                          | `1`         | How far a stepper moves the value. Typing is not held to it: 12.99 stays 12.99 with a step of 1.                                                                                                      |
| showSteppers   | `boolean`                         | `false`     | Show decrement/increment controls.                                                                                                                                                                    |
| unstyled       | `boolean`                         | `false`     | Drop the field shell (border, background, radius, padding) for embedding inside another field shell like LabeledField.                                                                                |
| size           | `'default' \| 'compact'`          | `'default'` |                                                                                                                                                                                                       |
| variant        | `'default' \| 'error'`            | `'default'` |                                                                                                                                                                                                       |

Also accepts the props of `TextInputProps`.
<!-- /api:NumericInput -->

## OTPInput

```tsx
import { OTPInput } from '@thewhileloop/whileui';

<OTPInput
  value={otp}
  onValueChange={setOtp}
  onComplete={(code) => verify(code)}
  length={6}
  variant="default"
/>;
```

`variant="error"` also marks the field invalid for screen readers. The field is named
"Enter 6-digit verification code" (its length) unless you pass `aria-label` or
`accessibilityLabel`. The cursor holds still when motion is reduced.

<!-- api:OTPInput -->

| Prop          | Type                                      | Default     | Description                                                                                                                                                                                 |
| ------------- | ----------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| length        | `number`                                  | `6`         | Number of digit cells.                                                                                                                                                                      |
| value         | `string`                                  | —           | Controlled value.                                                                                                                                                                           |
| onValueChange | `(value: string) => void`                 | —           | Called on each digit change.                                                                                                                                                                |
| onComplete    | `(code: string) => void \| Promise<void>` | —           | Called when all digits are filled. A rejection is caught and the field stays editable, so the person can enter the code again. Show why it failed yourself, such as with `variant="error"`. |
| variant       | `'default' \| 'error'`                    | `'default'` | Error variant triggers shake.                                                                                                                                                               |
| size          | `'default' \| 'compact'`                  | `'default'` | Cell size.                                                                                                                                                                                  |
| secure        | `boolean`                                 | `false`     | Mask digits with dots.                                                                                                                                                                      |
| disabled      | `boolean`                                 | `false`     |                                                                                                                                                                                             |
| autoFocus     | `boolean`                                 | `false`     | Focus first cell on mount.                                                                                                                                                                  |
| className     | `string`                                  | —           |                                                                                                                                                                                             |

Also accepts the props of `ViewProps`.
<!-- /api:OTPInput -->

## FormField

```tsx
import {
  FormField,
  FormLabel,
  FormControl,
  FormHint,
  FormMessage,
  Input,
} from '@thewhileloop/whileui';

<FormField required invalid={Boolean(error)}>
  <FormLabel>Email</FormLabel>
  <FormControl>
    <Input placeholder="you@example.com" />
  </FormControl>
  {error ? <FormMessage>{error}</FormMessage> : <FormHint>We'll never share your email.</FormHint>}
</FormField>;
```

`invalid` and `disabled` are inherited by `Input`, `Textarea`, `NumericInput` and
`Select`; an explicit control prop wins. `useFormFieldState()` exposes the same state for
custom controls.

`FormLabel` names the `Input`, `Textarea` or `NumericInput` beside it:

- On the web and Android the field links to it with `aria-labelledby`;
  `useFormFieldState().labelId` gives a custom control the same id.
- On iOS the field carries the label's text as its own name and VoiceOver skips the label,
  so the rotor and Voice Control ("tap Email") find the field. The label must be plain
  text; `useFormFieldState().labelText` holds it.
- A label passed to the control itself wins, and the `FormLabel` then stays readable.

Pressing the `FormLabel` focuses its field. A label with no editable text field beside it
(above a `Select`, a `Switch` or a disabled field) stays plain text.

`FormMessage` and `FormHint` describe the field with no wiring:

- On the web the `Input`, `Textarea`, `NumericInput`, `Select` or `FieldTrigger` points to
  them with `aria-describedby`, the message first; `useFormFieldState().describedBy` gives
  a custom control the same ids.
- On iOS and Android the field reads their plain text as its hint,
  `useFormFieldState().description`.
- A `FormMessage` is announced as it appears or changes. On the web it is an alert; on iOS
  and Android VoiceOver and TalkBack say its plain text, unless it was already shown when
  the field mounted.
- A description passed to the control itself wins.

An `Input` or `NumericInput` with `variant="error"` sets `aria-invalid`, inside a
`FormField` or not.

## useFocusChain

Experimental. Return moves to the next field of a form. Every field but the last shows
Next and keeps the keyboard up; the last shows `submitKey`, closes the keyboard and runs
`onSubmit`.

- Name the fields on screen, in fill order. Leave out a field the form hides, so the field
  before it shows `submitKey`. A named field missing when Return is pressed is skipped.
- Spread `field(name)` on an `Input`, `NumericInput`, `AmountInput` or any field that
  forwards its ref and takes `returnKeyType`, `submitBehavior` and `onSubmitEditing`.
- A `Textarea` takes `field(name, { multiline: true })`: Return adds lines there.
- `Sheet`, `Dialog` and `FormModalScreen` keep the newly focused field in sight.
- In a `FormModalRoute`, leave `onSubmit` out (see the table).
- On iOS the number and decimal pads have no Return key, so the chain cannot leave such a
  field. Put a number field last where the order allows.
- `focus(name)` focuses a field from code, as after a failed save.

```tsx
import { Input, Textarea, useFocusChain } from '@thewhileloop/whileui';

function Enquiry({ send }: { send: () => void }) {
  const chain = useFocusChain(['name', 'note', 'email'], { onSubmit: send, submitKey: 'send' });
  return (
    <>
      <Input {...chain.field('name')} />
      <Textarea {...chain.field('note', { multiline: true })} />
      <Input {...chain.field('email')} keyboardType="email-address" />
    </>
  );
}
```

<!-- api:UseFocusChain -->

| Prop      | Type                          | Default  | Description                                                                                                                                                                                                                                                                                |
| --------- | ----------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| onSubmit  | `() => void \| Promise<void>` | —        | Runs when the person presses Return in the last field, such as the form's save. The keyboard closes either way. Leave it out in a `FormModalRoute`, whose Save does the saving: calling the save from here skips the route's own, and its discard guard then stops the leave that follows. |
| submitKey | `FocusChainSubmitKey`         | `'done'` | The last field's Return key.                                                                                                                                                                                                                                                               |

<!-- /api:UseFocusChain -->

## Surface

```tsx
import { Surface } from '@thewhileloop/whileui';

<Surface level="raised" padding="default">
  {/* grouped content */}
</Surface>;
```

<!-- api:Surface -->

| Prop          | Type                           | Default             | Description                          |
| ------------- | ------------------------------ | ------------------- | ------------------------------------ |
| level         | `SurfaceLevel`                 | `'base'`            | Semantic background and depth tier.  |
| padding       | `SurfacePaddingSize`           | `'default'`         | Token-backed interior spacing.       |
| radius        | `'sm' \| 'md' \| 'lg' \| 'xl'` | `'xl'`              | Token-backed corner radius.          |
| bordered      | `boolean`                      | `true`              | Draw the theme hairline border.      |
| shadow        | `ShadowTier`                   | —                   | Override the level's depth.          |
| className     | `string`                       | —                   |                                      |
| frosted       | `boolean`                      | `false`             | Enable the optional frosted overlay. |
| blurIntensity | `number`                       | subtle preset       | Override blur amount directly.       |
| blurTintToken | `FrostedTintToken`             | `LEVEL_TINT[level]` | Tint token used for frosted mode.    |

Also accepts the props of `ViewProps`.
<!-- /api:Surface -->

## LabeledField

A `FormField` with the label, hint and error laid out for you, and slots before and after
the control inside one bordered box.

```tsx
import { LabeledField, LabeledFieldControl, Input } from '@thewhileloop/whileui';

<LabeledField
  label="Username"
  hint="3-20 characters"
  leftSlot={<Feather name="at-sign" size={16} color={icons.muted} aria-hidden />}
  rightSlot={
    <Button size="sm" onPress={checkUsername}>
      <ButtonText>Check</ButtonText>
    </Button>
  }
>
  <LabeledFieldControl>
    <Input className="border-0 bg-transparent px-0" />
  </LabeledFieldControl>
</LabeledField>;
```

<!-- api:LabeledField -->

| Prop                    | Type              | Default | Description                                                                        |
| ----------------------- | ----------------- | ------- | ---------------------------------------------------------------------------------- |
| label                   | `React.ReactNode` | —       | The field's label, drawn as a `FormLabel` above the control.                       |
| hint                    | `React.ReactNode` | —       | Help below the control, shown while there is no `error`.                           |
| error                   | `React.ReactNode` | —       | A message below the control in place of the hint; it also marks the field invalid. |
| leftSlot                | `React.ReactNode` | —       | Content before the control inside the bordered box, such as an icon.               |
| rightSlot               | `React.ReactNode` | —       | Content after the control inside the bordered box, such as a button.               |
| controlWrapperClassName | `string`          | —       | Classes for the bordered box around the slots and the control.                     |
| children (required)     | `React.ReactNode` | —       | The control, usually an `Input` inside `LabeledFieldControl`.                      |
| className               | `string`          | —       |                                                                                    |
| disabled                | `boolean`         | —       |                                                                                    |
| invalid                 | `boolean`         | —       |                                                                                    |
| required                | `boolean`         | —       |                                                                                    |

Also accepts the props of `FormFieldProps`.
<!-- /api:LabeledField -->

## SegmentedControl

```tsx
import {
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemText,
} from '@thewhileloop/whileui';

<SegmentedControl value={unit} onValueChange={setUnit} variant="pill" wrap>
  <SegmentedControlItem value="metric">
    <SegmentedControlItemText>Metric</SegmentedControlItemText>
  </SegmentedControlItem>
  <SegmentedControlItem value="imperial">
    <SegmentedControlItemText>Imperial</SegmentedControlItemText>
  </SegmentedControlItem>
</SegmentedControl>;
```

With `wrap="auto"` the control decides again when its width, labels or text size change.

<!-- api:SegmentedControl -->

| Prop          | Type                            | Default     | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------- | ------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| value         | `string`                        | —           |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| defaultValue  | `string`                        | `''`        |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| onValueChange | `(value: string) => void`       | —           |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| variant       | `'default' \| 'pill'`           | `'default'` | Pill = rounded-full items.                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| wrap          | `boolean \| 'auto' \| 'scroll'` | `'auto'`    | `true` wraps segments onto more rows; `false` keeps one row and shares its width. `'scroll'` keeps one row with each segment as wide as its label and scrolls sideways when they do not fit, fading the edge with more past it (`ScrollFade`) — for labels a phone cannot show in full. `'auto'` keeps one row while every label fits its equal share of the width, and wraps when one would not: it measures the labels before the first paint and decides again when the control's width changes. |
| size          | `'default' \| 'compact'`        | `'default'` |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| disabled      | `boolean`                       | `false`     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| className     | `string`                        | —           |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

Also accepts the props of `ViewProps`.
<!-- /api:SegmentedControl -->

## DataRow

```tsx
import {
  DataRow,
  DataRowLeft,
  DataRowCenter,
  DataRowRight,
  DataRowLabel,
  DataRowDescription,
  DataRowValue,
  Avatar,
  AvatarFallback,
} from '@thewhileloop/whileui';

<DataRow>
  <DataRowLeft>
    <Avatar size="sm">
      <AvatarFallback>JD</AvatarFallback>
    </Avatar>
  </DataRowLeft>
  <DataRowCenter>
    <DataRowLabel>Jane Doe</DataRowLabel>
    <DataRowDescription>Product Designer</DataRowDescription>
  </DataRowCenter>
  <DataRowRight>
    <DataRowValue>Owner</DataRowValue>
  </DataRowRight>
</DataRow>;
```

With `onPress` the whole row is one button, its content read as the name. Do not wrap a
row in your own `Pressable`.

```tsx
<DataRow onPress={() => router.push(`/members/${member.id}`)}>…</DataRow>
```

<!-- api:DataRow -->

| Prop        | Type                                     | Default     | Description                                                                                                                                                            |
| ----------- | ---------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| size        | `'default' \| 'compact'`                 | `'default'` | `compact` tightens the height and text for dense lists.                                                                                                                |
| className   | `string`                                 | —           |                                                                                                                                                                        |
| onPress     | `(event: GestureResponderEvent) => void` | —           | Make the whole row one button: role, pressed background and focus ring included. Without it the row is plain content, so a row that does nothing never looks disabled. |
| onLongPress | `(event: GestureResponderEvent) => void` | —           | Long-press handler; only used together with `onPress`.                                                                                                                 |
| disabled    | `boolean`                                | —           | Keep the row a button but stop it firing, dimmed and announced as disabled — for a row whose action is busy. Only used together with `onPress`.                        |

Also accepts the props of `ViewProps`.
<!-- /api:DataRow -->

## Fact

Experimental. One stored value with its label above it, for a record's details. A screen
reader reads it as one element, "Glazed by, Maya".

```tsx
import { Fact, Row } from '@thewhileloop/whileui';

<Row className="flex-wrap gap-x-4 gap-y-3">
  <Fact className="min-w-[45%] flex-1" label="Glazed by" value="Maya" />
  <Fact className="min-w-[45%] flex-1" label="Firing" value="Cone 6, oxidation" />
  <Fact className="min-w-[45%] flex-1" label="Phone" value="Not set" muted />
</Row>;
```

<!-- api:Fact -->

| Prop             | Type              | Default | Description                                                               |
| ---------------- | ----------------- | ------- | ------------------------------------------------------------------------- |
| label (required) | `string`          | —       | What the value is, such as "Paid by".                                     |
| value (required) | `React.ReactNode` | —       | The value. A string is drawn as body text; anything else as given.        |
| muted            | `boolean`         | `false` | A value that is absent rather than set, such as "Not set": drawn lighter. |
| className        | `string`          | —       |                                                                           |

Also accepts the props of `ViewProps`.
<!-- /api:Fact -->

## IconTile

Experimental. A decorative picture or icon on a tinted tile, leading a row. The corner
grows with the tile but never past the theme's largest radius.

```tsx
import { IconTile, SmartImage } from '@thewhileloop/whileui';

<IconTile color={tint} size={40}>
  <SmartImage source={glazeIcon} style={{ width: 34, height: 34 }} />
</IconTile>;
```

<!-- api:IconTile -->

| Prop                | Type              | Default                    | Description                                                      |
| ------------------- | ----------------- | -------------------------- | ---------------------------------------------------------------- |
| color               | `string`          | `the theme's muted colour` | The tile's fill, such as a tint picked for what it shows.        |
| size                | `number`          | `40`                       | Width and height in points.                                      |
| dimmed              | `boolean`         | `false`                    | Faded, for an entry that no longer counts, such as a voided one. |
| className           | `string`          | —                          |                                                                  |
| children (required) | `React.ReactNode` | —                          | The picture or icon, sized to sit inside the tile.               |

Also accepts the props of `ViewProps`.
<!-- /api:IconTile -->

## Card

```tsx
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@thewhileloop/whileui';

<Card padding="default">
  <CardHeader>
    <CardTitle>Wheel throwing</CardTitle>
    <CardDescription>Six Tuesday evenings, from 4 March</CardDescription>
  </CardHeader>
  <CardContent>{/* Content */}</CardContent>
  <CardFooter>{/* Footer */}</CardFooter>
</Card>;

// Rows to the edge: a pressed first or last row keeps the card's corners.
<Card flush>
  <DataRow onPress={openTrip}>
    <DataRowCenter>
      <DataRowLabel>Spring glazes</DataRowLabel>
    </DataRowCenter>
    <Feather name="chevron-right" size={18} color={icons.mutedForeground} aria-hidden />
  </DataRow>
</Card>;

<Card unstyled padding="none" className="rounded-xl border border-border bg-card">
  {/* advanced custom layouts */}
</Card>;
```

A list in a card is `flush`, not `className="p-0"` or `overflow-hidden`. Put a row's
chevron inside the `DataRow`, so the whole row presses as one.

<!-- api:Card -->

| Prop          | Type                                  | Default     | Description                                                                                                                                                                                                                                                                                                                    |
| ------------- | ------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| shadow        | `ShadowTier`                          | `'sm'`      | Elevation tier; 'sm' by default, 'none' for flat cards.                                                                                                                                                                                                                                                                        |
| flush         | `boolean`                             | `false`     | For rows that run to the card's edge, such as pressable `DataRow`s: no padding, and what it holds is clipped to its corners, so a pressed first or last row keeps them. The clip is a view inside the card, because clipping the card itself drops its shadow on iOS; lay the rows out as children, not with the card's class. |
| className     | `string`                              | —           |                                                                                                                                                                                                                                                                                                                                |
| padding       | `'none' \| 'sm' \| 'lg' \| 'default'` | `'default'` |                                                                                                                                                                                                                                                                                                                                |
| unstyled      | `boolean`                             | `false`     |                                                                                                                                                                                                                                                                                                                                |
| frosted       | `boolean`                             | `false`     | Enable the optional frosted overlay.                                                                                                                                                                                                                                                                                           |
| blurIntensity | `number`                              | —           | Override blur amount directly.                                                                                                                                                                                                                                                                                                 |
| blurTintToken | `FrostedTintToken`                    | —           | Tint token used for frosted mode.                                                                                                                                                                                                                                                                                              |

Also accepts the props of `ViewProps`.
<!-- /api:Card -->

## Badge

Soft badges use tinted backgrounds with the theme foreground for readable labels.

```tsx
import { Badge, BadgeText } from '@thewhileloop/whileui';

<Badge variant="default">
  <BadgeText>New</BadgeText>
</Badge>;
```

<!-- api:Badge -->

| Prop      | Type                                                                                                                                                                                                | Default     | Description |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ----------- |
| className | `string`                                                                                                                                                                                            | —           |             |
| variant   | `'default' \| 'soft' \| 'destructive' \| 'outline' \| 'secondary' \| 'success' \| 'warning' \| 'info' \| 'soft-secondary' \| 'soft-destructive' \| 'soft-success' \| 'soft-warning' \| 'soft-info'` | `'default'` |             |

Also accepts the props of `ViewProps`.
<!-- /api:Badge -->

## Alert

```tsx
import { Alert, AlertTitle, AlertDescription } from '@thewhileloop/whileui';

<Alert variant="default">
  <AlertTitle>Kiln maintenance on Friday</AlertTitle>
  <AlertDescription>Bisque firings move to Saturday morning.</AlertDescription>
</Alert>;

// Shown after a failed submit: also spoken on iOS when it appears.
<Alert
  variant="destructive"
  announce
  icon={<Feather aria-hidden name="x-circle" size={18} color={icons.destructive} />}
>
  <AlertTitle>Could not save</AlertTitle>
  <AlertDescription>Check your connection and try again.</AlertDescription>
</Alert>;
```

`Alert` draws no border or surface by default. Add `border-b` for a divider, or `border`
for a box with token-based padding and rounded corners.

<!-- api:Alert -->

| Prop      | Type                                                             | Default     | Description                                                                                                                                                                                                                                                                                                        |
| --------- | ---------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| announce  | `boolean`                                                        | `false`     | Speak the alert when it appears, for alerts shown in response to an action such as a failed submit. Android and the web already read it through the live region; iOS has none, so this announces its text once. Leave it off for alerts that are part of a screen's content, or every visit would read them aloud. |
| icon      | `React.ReactNode`                                                | —           | Drawn before the title and description, level with the title. Give an icon font its colour from `useIconColors()` and mark it `aria-hidden`, so it is not read as text.                                                                                                                                            |
| className | `string`                                                         | —           |                                                                                                                                                                                                                                                                                                                    |
| variant   | `'default' \| 'destructive' \| 'success' \| 'warning' \| 'info'` | `'default'` |                                                                                                                                                                                                                                                                                                                    |

Also accepts the props of `ViewProps`.
<!-- /api:Alert -->

## Dialog

```tsx
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@thewhileloop/whileui';

<Dialog>
  <DialogTrigger asChild>
    <Button>
      <ButtonText>Read reviews</ButtonText>
    </Button>
  </DialogTrigger>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Reviews</DialogTitle>
      <DialogDescription>What members said after the spring course.</DialogDescription>
    </DialogHeader>
    {/* Content */}
    <DialogFooter>
      <DialogClose asChild>
        <Button>
          <ButtonText>Close</ButtonText>
        </Button>
      </DialogClose>
    </DialogFooter>
  </DialogContent>
</Dialog>;
```

Without a trigger, control it: `<Dialog open={open} onOpenChange={setOpen}>`. Its
`DialogTitle` is the dialog's accessible name ("Reviews, dialog"); give every dialog a
title. The same holds for `AlertDialogTitle`, `SheetHeader`'s `title` and the date and
time pickers' `title`. On iOS, VoiceOver stays inside the panel of either dialog.

A dialog with a field centres above the keyboard on iOS and Android, as `AlertDialog`
does. Opening it blurs the field focused behind it, as `Sheet` does.

<!-- api:DialogContent -->

| Prop          | Type               | Default | Description                                                                                                                                                                                                                                                    |
| ------------- | ------------------ | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| className     | `string`           | —       |                                                                                                                                                                                                                                                                |
| frosted       | `boolean`          | —       | Enable the optional frosted overlay.                                                                                                                                                                                                                           |
| blurIntensity | `number`           | —       | Override blur amount directly.                                                                                                                                                                                                                                 |
| blurTintToken | `FrostedTintToken` | —       | Tint token used for frosted mode.                                                                                                                                                                                                                              |
| returnFocus   | `boolean`          | `false` | iOS and Android: once the overlay has closed, focus the text field that was focused when it opened, keyboard and all, as after a sheet opened mid-form. The field is released as the overlay opens either way. The web keeps the browser's own focus handling. |

Also accepts the props of `ViewProps`.
<!-- /api:DialogContent -->

## AlertDialog

```tsx
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from '@thewhileloop/whileui';

<AlertDialog>
  <AlertDialogTrigger asChild>
    <Button variant="destructive">
      <ButtonText>Delete</ButtonText>
    </Button>
  </AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Delete "Spring glazes"?</AlertDialogTitle>
      <AlertDialogDescription>
        Its 24 photos and notes go too. Members who saved it lose their copy.
      </AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>Keep board</AlertDialogCancel>
      <AlertDialogAction variant="destructive">Delete board</AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>;
```

`AlertDialogAction variant="destructive"` uses the destructive tokens, or the system's
destructive style with `presentation="native"`. There, an `AlertDialogAction asChild` runs
its child's `onPress` as well as its own, and the alert shows once per opening however
often its owner re-renders. A class or `style` on `AlertDialogAction` or
`AlertDialogCancel` beats the theme's height, radius and padding.

<!-- api:AlertDialogContent -->

| Prop          | Type                      | Default   | Description                                                                                                                                                                                                                            |
| ------------- | ------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| className     | `string`                  | —         |                                                                                                                                                                                                                                        |
| presentation  | `AlertDialogPresentation` | `'modal'` | `modal` — RN `Modal` + themed card (default). `native` — `Alert.alert` on iOS/Android (system chrome); ignored on web. `overlay` — same themed card as `modal`, but absolute fill inside the parent view (nest inside your `Modal`).   |
| returnFocus   | `boolean`                 | `false`   | iOS and Android, `presentation="modal"` only: once the dialog has closed, focus the text field that was focused when it opened, keyboard and all. The system alert and an overlay inside your own `Modal` leave focus to the platform. |
| frosted       | `boolean`                 | —         | Enable the optional frosted overlay.                                                                                                                                                                                                   |
| blurIntensity | `number`                  | —         | Override blur amount directly.                                                                                                                                                                                                         |
| blurTintToken | `FrostedTintToken`        | —         | Tint token used for frosted mode.                                                                                                                                                                                                      |

Also accepts the props of `ViewProps`.
<!-- /api:AlertDialogContent -->

### React Native: stacked modals

Render a confirmation inside the overlay it belongs to: nested in a `Sheet`, it opens
above it and closes first on Android back or Escape. iOS does not show a second `Modal`
opened as a sibling of a full-screen one. When an `AlertDialog` cannot be nested, use
`presentation="overlay"` inside that `Modal`, or `presentation="native"`.

## Slider

Experimental. A value along a track, and `RangeSlider` for two. A thumb follows a drag on
the UI thread and a tap on the track moves the nearest thumb there. On the web the arrows
move a step, Page Up and Page Down a tenth, Home and End to the ends. A screen reader
adjusts it with swipes. A vertical swipe across it still scrolls the screen. If
`onValueChange` clamps the value, the thumb settles there on release.

The values run from `min` by `step`, and `max` is always one of them: from 0 to 10 by 3 a
thumb holds 0, 3, 6, 9 or 10.

An agent's `set` rounds to `step`, refuses a value outside `min` and `max`, and calls
`onValueChange` and `onValueCommit` once. The thumb glides there unless the motion policy
turns animation off.

```tsx
import { RangeSlider, Slider } from '@thewhileloop/whileui';

<>
  <Slider label="Distance" value={km} onValueChange={setKm} min={1} max={25} />
  <RangeSlider
    label="Price per class"
    value={price}
    onValueChange={setPrice}
    max={120}
    step={5}
    formatValue={dollars}
  />
</>;
```

A range's thumbs never pass each other and are named "lowest" and "highest" after
`label` unless `thumbLabels` says otherwise. `useSlider` gives the same behaviour to a
slider drawn your own way: put `trackGesture` and `onTrackLayout` on the track, spread
`getThumbProps(i)` on each thumb, and place everything from `fractions`, which move on the
UI thread. Keep the thumb at least 24px.

<!-- api:Slider -->

| Prop             | Type                        | Default  | Description                                                                              |
| ---------------- | --------------------------- | -------- | ---------------------------------------------------------------------------------------- |
| value            | `number`                    | —        | The value, supplied by the caller. Omit for an uncontrolled slider.                      |
| defaultValue     | `number`                    | `min`    | The value at first, in uncontrolled mode.                                                |
| onValueChange    | `(value: number) => void`   | —        | Called while the thumb moves, each time it lands on a new step.                          |
| onValueCommit    | `(value: number) => void`   | —        | Called once a drag, tap, key press or agent step has finished.                           |
| min              | `number`                    | `0`      |                                                                                          |
| max              | `number`                    | `100`    |                                                                                          |
| step             | `number`                    | `1`      | The distance between values a thumb can rest on.                                         |
| disabled         | `boolean`                   | `false`  | Refuses touches, keys and agent steps, and dims the slider.                              |
| label (required) | `string`                    | —        | Names the slider for screen readers and agents; a visible label beside it says the same. |
| formatValue      | `(value: number) => string` | `String` | How a value is spoken, such as a currency or a percentage.                               |
| className        | `string`                    | —        |                                                                                          |

Also accepts the props of `SliderCommonProps`.
<!-- /api:Slider -->

<!-- api:RangeSlider -->

| Prop             | Type                                | Default                                    | Description                                                                              |
| ---------------- | ----------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------- |
| value            | `readonly [number, number]`         | —                                          | Both ends, supplied by the caller. Omit for an uncontrolled range.                       |
| defaultValue     | `readonly [number, number]`         | `[min, max]`                               | Both ends at first, in uncontrolled mode.                                                |
| onValueChange    | `(value: [number, number]) => void` | —                                          | Called while either thumb moves, each time it lands on a new step.                       |
| onValueCommit    | `(value: [number, number]) => void` | —                                          | Called once a drag, tap, key press or agent step has finished.                           |
| thumbLabels      | `readonly [string, string]`         | `"<label>, lowest" and "<label>, highest"` | Names each thumb.                                                                        |
| min              | `number`                            | `0`                                        |                                                                                          |
| max              | `number`                            | `100`                                      |                                                                                          |
| step             | `number`                            | `1`                                        | The distance between values a thumb can rest on.                                         |
| disabled         | `boolean`                           | `false`                                    | Refuses touches, keys and agent steps, and dims the slider.                              |
| label (required) | `string`                            | —                                          | Names the slider for screen readers and agents; a visible label beside it says the same. |
| formatValue      | `(value: number) => string`         | `String`                                   | How a value is spoken, such as a currency or a percentage.                               |
| className        | `string`                            | —                                          |                                                                                          |

Also accepts the props of `SliderCommonProps`.
<!-- /api:RangeSlider -->

<!-- api:UseSlider -->

| Prop             | Type                        | Default  | Description                                                                     |
| ---------------- | --------------------------- | -------- | ------------------------------------------------------------------------------- |
| value            | `readonly number[]`         | —        | Every thumb's value, supplied by the caller: one for a slider, two for a range. |
| defaultValue     | `readonly number[]`         | `[min]`  | Every thumb's value at first, in uncontrolled mode.                             |
| onValueChange    | `(value: number[]) => void` | —        | Called while a thumb moves, each time it lands on a new step.                   |
| onValueCommit    | `(value: number[]) => void` | —        | Called once a drag, tap, key press or agent step has finished moving a thumb.   |
| min              | `number`                    | `0`      |                                                                                 |
| max              | `number`                    | `100`    |                                                                                 |
| step             | `number`                    | `1`      | The distance between values a thumb can rest on.                                |
| disabled         | `boolean`                   | `false`  | Refuses touches, keys and agent steps.                                          |
| label (required) | `string`                    | —        | Names the slider for screen readers and agents.                                 |
| thumbLabels      | `readonly string[]`         | —        | Names each thumb of a range, such as "Minimum price". Defaults to `label`.      |
| formatValue      | `(value: number) => string` | `String` | How a value is spoken and shown, such as a currency.                            |

<!-- /api:UseSlider -->

## Autocomplete

Experimental. A text field whose suggestions narrow as the person types. Choosing fills
the field with the option's label; editing the text afterwards un-chooses it
(`onValueChange(null)`). A `value` set from outside, or options that arrive after it, show
in the field unless you hold `inputValue`; text the person typed stays theirs.

```tsx
import { Autocomplete } from '@thewhileloop/whileui';

<Autocomplete
  label="Home studio city"
  placeholder="Start typing a city"
  options={cities}
  value={city}
  onValueChange={setCity}
  emptyText="No studios there yet"
/>;
```

The suggestions sit in the flow under the field, not in an overlay, so the keyboard stays
up. On the web the field is a combobox: the arrows move through suggestions while focus
stays in the field, Enter chooses, Escape closes. A screen reader hears the suggestion
count as it changes. Inside React Native's plain `ScrollView`, set
`keyboardShouldPersistTaps="handled"` (WhileUI's scroll views do), or the first tap on a
suggestion only closes the keyboard. `useCombobox` gives the same behaviour to a field
drawn your own way: spread `getListProps()` on the list, which on the web keeps a press
in it from taking focus out of the field.

<!-- api:Autocomplete -->

| Prop               | Type                                                 | Default        | Description                                                                                                                                                         |
| ------------------ | ---------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| placeholder        | `string`                                             | —              | Shown in the empty field.                                                                                                                                           |
| prefix             | `React.ReactNode`                                    | —              | Shown before the text, such as a search or pin icon; mark an icon `aria-hidden`.                                                                                    |
| emptyText          | `string`                                             | `'No matches'` | Shown when nothing matches.                                                                                                                                         |
| loading            | `boolean`                                            | `false`        | Shows a spinner in place of suggestions, while `options` are being fetched.                                                                                         |
| className          | `string`                                             | —              |                                                                                                                                                                     |
| options (required) | `readonly ComboboxOption[]`                          | —              | Every option. The field filters them as the person types.                                                                                                           |
| label (required)   | `string`                                             | —              | Names the field for screen readers and agents.                                                                                                                      |
| value              | `string \| null`                                     | —              | The chosen option's ID, supplied by the caller, or `null` for none. Unless the caller also holds `inputValue`, the field's text follows a change made from outside. |
| defaultValue       | `string \| null`                                     | `null`         | The chosen ID at first, in uncontrolled mode.                                                                                                                       |
| onValueChange      | `(value: string \| null) => void`                    | —              | Called with the chosen ID, or `null` when the text no longer matches it.                                                                                            |
| inputValue         | `string`                                             | —              | The field's text, supplied by the caller, as when it searches a server.                                                                                             |
| onInputValueChange | `(text: string) => void`                             | —              | Called on every keystroke and when a choice fills the field.                                                                                                        |
| filter             | `(option: ComboboxOption, query: string) => boolean` | —              | Whether an option matches the text. Ignores case and accents by default; return `true` for every option when `options` arrive already filtered, as from a server.   |
| maxSuggestions     | `number`                                             | `6`            | The most suggestions shown at once.                                                                                                                                 |
| maxLength          | `number`                                             | —              | The longest text it takes, from the keyboard or an agent.                                                                                                           |
| disabled           | `boolean`                                            | `false`        | Refuses typing, choosing and agent steps.                                                                                                                           |

Also accepts the props of `AutocompleteFieldProps`.
<!-- /api:Autocomplete -->

<!-- api:UseCombobox -->

| Prop               | Type                                                 | Default    | Description                                                                                                                                                         |
| ------------------ | ---------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| options (required) | `readonly ComboboxOption[]`                          | —          | Every option. The field filters them as the person types.                                                                                                           |
| label (required)   | `string`                                             | —          | Names the field for screen readers and agents.                                                                                                                      |
| value              | `string \| null`                                     | —          | The chosen option's ID, supplied by the caller, or `null` for none. Unless the caller also holds `inputValue`, the field's text follows a change made from outside. |
| defaultValue       | `string \| null`                                     | `null`     | The chosen ID at first, in uncontrolled mode.                                                                                                                       |
| onValueChange      | `(value: string \| null) => void`                    | —          | Called with the chosen ID, or `null` when the text no longer matches it.                                                                                            |
| inputValue         | `string`                                             | —          | The field's text, supplied by the caller, as when it searches a server.                                                                                             |
| onInputValueChange | `(text: string) => void`                             | —          | Called on every keystroke and when a choice fills the field.                                                                                                        |
| filter             | `(option: ComboboxOption, query: string) => boolean` | `contains` | Whether an option matches the text. Ignores case and accents by default; return `true` for every option when `options` arrive already filtered, as from a server.   |
| maxSuggestions     | `number`                                             | `6`        | The most suggestions shown at once.                                                                                                                                 |
| maxLength          | `number`                                             | —          | The longest text it takes, from the keyboard or an agent.                                                                                                           |
| disabled           | `boolean`                                            | `false`    | Refuses typing, choosing and agent steps.                                                                                                                           |

<!-- /api:UseCombobox -->

## TokenInput

Experimental. A field that turns what is typed into tokens, such as tags or recipients.
Return or a comma adds the text, Backspace in the empty field removes the last token, and
each token has a remove button named "Remove" and the token. Suggestions show under the
field as in `Autocomplete`. A token is added once, ignoring case, and a suggestion keeps
its own spelling. Each addition and removal is announced.

```tsx
import { TokenInput } from '@thewhileloop/whileui';

<TokenInput
  label="Glazes on this piece"
  placeholder="Add a glaze"
  value={glazes}
  onValueChange={setGlazes}
  suggestions={['Celadon', 'Tenmoku', 'Shino', 'Raku']}
  maxTokens={4}
/>;
```

Agents set the whole list with `set(...tokens)`, checked as typing would be: no empty or
repeated token, at most `maxTokens`, and only suggestions when custom text is off.

<!-- api:TokenInput -->

| Prop             | Type                         | Default | Description                                                                                                                                                          |
| ---------------- | ---------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| label (required) | `string`                     | —       | Names the field for screen readers and agents.                                                                                                                       |
| value            | `readonly string[]`          | —       | The tokens, supplied by the caller.                                                                                                                                  |
| defaultValue     | `readonly string[]`          | `[]`    | The tokens at first, in uncontrolled mode.                                                                                                                           |
| onValueChange    | `(tokens: string[]) => void` | —       | Called with every token after one is added or removed.                                                                                                               |
| suggestions      | `readonly string[]`          | `[]`    | Offered under the field as the text narrows them; ones already added are left out.                                                                                   |
| allowCustom      | `boolean`                    | `true`  | Whether typed text that is not a suggestion becomes a token.                                                                                                         |
| maxTokens        | `number`                     | —       | The most tokens it takes. At the limit the field takes no more text and offers no suggestions, and reaching it is announced; Backspace still removes the last token. |
| placeholder      | `string`                     | —       | Shown in the empty field.                                                                                                                                            |
| disabled         | `boolean`                    | `false` | Refuses typing, removing and agent steps.                                                                                                                            |
| className        | `string`                     | —       |                                                                                                                                                                      |

<!-- /api:TokenInput -->

## AmountInput

Experimental. A money amount with its currency's decimals and keyboard: euros take two
decimals and the decimal pad, yen none and the number pad; a keystroke past the decimals
is refused. A comma is read as the decimal point.

```tsx
import { useState } from 'react';
import { AmountInput, amountToMinor } from '@thewhileloop/whileui';

function Deposit() {
  const [amount, setAmount] = useState('');
  const cents = amountToMinor(amount, 2); // 1250 for "12.50", 1200 for "12."; null while empty
  return (
    <AmountInput currency="EUR" label="Amount in EUR" value={amount} onValueChange={setAmount} />
  );
}
```

The value is decimal text; `amountToMinor` gives exact minor units for arithmetic, and
`currencyDecimals` reads a currency's decimals from `Intl`. Agents `set` it as decimal
text under the same rules. `useAmountInput` gives the same behaviour to a field drawn
your own way. With `size="field"`, label it through `FormField` or `LabeledField`.

<!-- api:AmountInput -->

| Prop                | Type                     | Default             | Description                                                                                                                                                                                                 |
| ------------------- | ------------------------ | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| prefix              | `React.ReactNode`        | `the currency code` | Shown before the figure, such as a symbol.                                                                                                                                                                  |
| size                | `'display' \| 'field'`   | `'display'`         | `display`: the figure a money screen leads with, at the preset's display size, with no field around it. `field`: one field among others, such as the amount on a payment row, in the same shell as `Input`. |
| className           | `string`                 | —                   |                                                                                                                                                                                                             |
| currency (required) | `string`                 | —                   | The ISO 4217 code, such as `EUR` or `JPY`: it sets the decimals, keyboard and placeholder.                                                                                                                  |
| value               | `string`                 | —                   | The amount as typed, such as `"12.50"`: decimal text, as money APIs take it.                                                                                                                                |
| defaultValue        | `string`                 | `''`                | The amount at first, in uncontrolled mode.                                                                                                                                                                  |
| onValueChange       | `(text: string) => void` | —                   | Called with the text on every accepted keystroke or agent step.                                                                                                                                             |
| signed              | `boolean`                | `false`             | Takes a minus sign, for an adjustment or a refund.                                                                                                                                                          |
| label (required)    | `string`                 | —                   | Names the field for screen readers and agents, such as "Amount in EUR".                                                                                                                                     |
| disabled            | `boolean`                | `false`             | Refuses typing and agent steps.                                                                                                                                                                             |
| inputClassName      | `string`                 | —                   |                                                                                                                                                                                                             |

Also accepts the props of `InputProps`.
<!-- /api:AmountInput -->

<!-- api:UseAmountInput -->

| Prop                | Type                     | Default | Description                                                                                |
| ------------------- | ------------------------ | ------- | ------------------------------------------------------------------------------------------ |
| currency (required) | `string`                 | —       | The ISO 4217 code, such as `EUR` or `JPY`: it sets the decimals, keyboard and placeholder. |
| value               | `string`                 | —       | The amount as typed, such as `"12.50"`: decimal text, as money APIs take it.               |
| defaultValue        | `string`                 | `''`    | The amount at first, in uncontrolled mode.                                                 |
| onValueChange       | `(text: string) => void` | —       | Called with the text on every accepted keystroke or agent step.                            |
| signed              | `boolean`                | `false` | Takes a minus sign, for an adjustment or a refund.                                         |
| label (required)    | `string`                 | —       | Names the field for screen readers and agents, such as "Amount in EUR".                    |
| disabled            | `boolean`                | `false` | Refuses typing and agent steps.                                                            |

<!-- /api:UseAmountInput -->

## SwipeRow

Experimental. A list row with actions behind it. A short swipe springs back, a flick
opens, and a press on an open row closes it. A full swipe never runs an action, so a
delete is always a second press; pair it with a toast that can undo.

```tsx
import { SwipeRow, Text } from '@thewhileloop/whileui';

<SwipeRow
  label={`${message.from}: ${message.preview}`}
  onPress={() => openMessage(message.id)}
  leading={[{ id: 'archive', label: 'Archive', onPress: archive }]}
  trailing={[{ id: 'delete', label: 'Delete', destructive: true, onPress: remove }]}
>
  <Text>{message.from}</Text>
</SwipeRow>;
```

A screen reader finds every action in the row's actions menu and double-taps for
`onPress`. On the web the buttons follow the row in the Tab order, each named with its row
("Delete, Inês: …"), and the row slides open as one takes focus. Agents run an action by
its `id`, or `press`. Keep the row's content presentational. A vertical swipe still
scrolls the list. `useSwipeActions` gives the same behaviour to a row drawn your own way.

<!-- api:SwipeRow -->

| Prop                | Type                     | Default | Description                                                                         |
| ------------------- | ------------------------ | ------- | ----------------------------------------------------------------------------------- |
| children (required) | `React.ReactNode`        | —       | What the row shows. Its words name it for screen readers; keep them presentational. |
| onPress             | `() => void`             | —       | The row's own press, such as opening the item. A press on an open row closes it.    |
| className           | `string`                 | —       |                                                                                     |
| contentClassName    | `string`                 | —       | Classes for the content's surface, which slides over the actions.                   |
| disabled            | `boolean`                | `false` | Refuses swipes and actions.                                                         |
| label (required)    | `string`                 | —       | Names the row for agents, as its content reads.                                     |
| leading             | `readonly SwipeAction[]` | `[]`    | Revealed by a swipe toward the end, from the leading edge.                          |
| trailing            | `readonly SwipeAction[]` | `[]`    | Revealed by a swipe toward the start, from the trailing edge.                       |

<!-- /api:SwipeRow -->

<!-- api:UseSwipeActions -->

| Prop                   | Type                     | Default | Description                                                                      |
| ---------------------- | ------------------------ | ------- | -------------------------------------------------------------------------------- |
| leading                | `readonly SwipeAction[]` | `[]`    | Revealed by a swipe toward the end, from the leading edge.                       |
| trailing               | `readonly SwipeAction[]` | `[]`    | Revealed by a swipe toward the start, from the trailing edge.                    |
| label (required)       | `string`                 | —       | Names the row for agents, as its content reads.                                  |
| actionWidth (required) | `number`                 | —       | The width of one action's button, in points.                                     |
| disabled               | `boolean`                | `false` | Refuses swipes and actions.                                                      |
| onPress                | `() => void`             | —       | The row's own press, such as opening the item. A press on an open row closes it. |

<!-- /api:UseSwipeActions -->

## ReorderableList

Experimental. Rows a person puts in order. Drag a row by its grip and the rows it passes
slide aside on the UI thread; `onReorder` fires once, when it lands. Only the grip drags,
so the rest of a row still scrolls the list.

```tsx
import { ReorderableList, Text } from '@thewhileloop/whileui';

<ReorderableList
  label="Kiln loading order"
  items={pieces}
  onReorder={(order) => setPieces(order.map((id) => byId[id]))}
  renderItem={(piece) => <Text>{piece.label}</Text>}
/>;
```

A screen reader finds Move up and Move down on the grip, named "Reorder" and the item's
label, and hears the new place. On the web the arrow keys on a focused grip move its row
and a live region says where it landed. Agents call `move(id, index)`. For rows drawn your
own way, `useReorder` holds the list and `useReorderRow(list, index)` gives each row its
gesture, animated style and grip props.

<!-- api:ReorderableList -->

| Prop                  | Type                           | Default | Description                                                                   |
| --------------------- | ------------------------------ | ------- | ----------------------------------------------------------------------------- |
| items (required)      | `readonly T[]`                 | —       | The items in their current order.                                             |
| renderItem (required) | `(item: T) => React.ReactNode` | —       | Draws a row's content; the handle is drawn beside it. Keep it presentational. |
| className             | `string`                       | —       |                                                                               |
| onReorder (required)  | `(order: string[]) => void`    | —       | Called with every ID in the new order once an item lands somewhere else.      |
| label (required)      | `string`                       | —       | Names the list for agents.                                                    |
| disabled              | `boolean`                      | `false` | Refuses drags, keys and agent steps.                                          |

<!-- /api:ReorderableList -->

<!-- api:UseReorder -->

| Prop                 | Type                        | Default | Description                                                              |
| -------------------- | --------------------------- | ------- | ------------------------------------------------------------------------ |
| items (required)     | `readonly ReorderItem[]`    | —       | The items in their current order.                                        |
| onReorder (required) | `(order: string[]) => void` | —       | Called with every ID in the new order once an item lands somewhere else. |
| label (required)     | `string`                    | —       | Names the list for agents.                                               |
| disabled             | `boolean`                   | `false` | Refuses drags, keys and agent steps.                                     |

<!-- /api:UseReorder -->

## ScrollFade

Experimental. A sideways-scrolling row, such as filter chips, that fades at an end with
more beyond it; nothing fades when it all fits. It takes a `ScrollView`'s props and ref.

The web fades with a CSS mask. On iOS and Android, register a mask once before the first
render: `registerEdgeFadeMask(MaskedView)` with the Expo SDK's
`@react-native-masked-view/masked-view`; without one the row scrolls unfaded. Start and
end follow the reading direction.

```tsx
import MaskedView from '@react-native-masked-view/masked-view';
import { registerEdgeFadeMask, ScrollFade } from '@thewhileloop/whileui';

registerEdgeFadeMask(MaskedView);

<ScrollFade contentContainerClassName="gap-2 px-4">
  {filters.map((filter) => (
    <Toggle key={filter.key} /* … */ />
  ))}
</ScrollFade>;
```

<!-- api:ScrollFade -->

| Prop                      | Type     | Default | Description                                                                                                                                                                                                                        |
| ------------------------- | -------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| className                 | `string` | —       | Places and sizes the row, as `style` does; pad what scrolls with `contentContainerStyle`. With a mask registered on iOS and Android, both go on the box the mask draws in, so a negative margin moves the fade out with the chips. |
| contentContainerClassName | `string` | —       |                                                                                                                                                                                                                                    |

Also accepts the props of `ScrollViewProps`.
<!-- /api:ScrollFade -->

## Carousel

On the web, the slide viewport can take focus for keyboard scrolling.

Experimental. Page-wide slides a person swipes between, snapping a slide at a time. The
dots under it are tabs (one Tab stop on the web, arrow keys between them). Each slide is
announced by its place, "2 of 3", and its `label`. It never advances on its own.

```tsx
import { Carousel } from '@thewhileloop/whileui';

<Carousel
  label="Featured classes"
  slides={classes}
  renderSlide={(lesson) => <ClassCard lesson={lesson} />}
/>;
```

`renderSlide` runs for the current slide, its neighbours and every slide already shown;
the rest stay empty pages until reached. The carousel takes the height of its tallest
drawn slide. `useCarousel` gives the paging to a carousel drawn your own way; draw its
dots with `useSingleSelection` and `role: 'tab'`.

<!-- api:Carousel -->

| Prop                   | Type                                           | Default | Description                                                               |
| ---------------------- | ---------------------------------------------- | ------- | ------------------------------------------------------------------------- |
| slides (required)      | `readonly T[]`                                 | —       |                                                                           |
| renderSlide (required) | `(slide: T, index: number) => React.ReactNode` | —       | Draws one slide, a page wide.                                             |
| className              | `string`                                       | —       |                                                                           |
| label (required)       | `string`                                       | —       | Names the carousel for screen readers and agents.                         |
| index                  | `number`                                       | —       | The current slide's index, supplied by the caller. Omit for uncontrolled. |
| defaultIndex           | `number`                                       | `0`     | The slide shown first, in uncontrolled mode.                              |
| onIndexChange          | `(index: number) => void`                      | —       | Called with the index a swipe, a dot or an agent moved to.                |

<!-- /api:Carousel -->

<!-- api:UseCarousel -->

| Prop              | Type                       | Default | Description                                                               |
| ----------------- | -------------------------- | ------- | ------------------------------------------------------------------------- |
| slides (required) | `readonly CarouselSlide[]` | —       |                                                                           |
| label (required)  | `string`                   | —       | Names the carousel for screen readers and agents.                         |
| index             | `number`                   | —       | The current slide's index, supplied by the caller. Omit for uncontrolled. |
| defaultIndex      | `number`                   | `0`     | The slide shown first, in uncontrolled mode.                              |
| onIndexChange     | `(index: number) => void`  | —       | Called with the index a swipe, a dot or an agent moved to.                |

<!-- /api:UseCarousel -->

## Rating

Experimental. Stars, given or read. Given, the row is one adjustable control: a tap on a
star gives that many, a screen reader swipes it and hears "3 of 5 stars", and the web
moves it with the arrow keys, Home and End. Read-only, it shows a fractional rating as an
image named by its value.

```tsx
import { Rating } from '@thewhileloop/whileui';

<>
  <Rating label="Average rating" value={4.5} readOnly size="sm" />
  <Rating label="Rate this class" value={stars} onValueChange={setStars} />
</>;
```

The stars are the ★ character in the theme's warning colour. `useRating` gives the same
behaviour to stars drawn your own way.

<!-- api:Rating -->

| Prop             | Type                      | Default     | Description                                                                             |
| ---------------- | ------------------------- | ----------- | --------------------------------------------------------------------------------------- |
| size             | `'sm' \| 'default'`       | `'default'` | `sm` for a rating beside text, `default` for one a person gives.                        |
| className        | `string`                  | —           |                                                                                         |
| value            | `number`                  | —           | The rating, supplied by the caller; 0 for none. In read-only mode it may be fractional. |
| defaultValue     | `number`                  | `0`         | The rating at first, in uncontrolled mode.                                              |
| onValueChange    | `(value: number) => void` | —           | Called with the rating a tap, a key, a swipe or an agent gave.                          |
| max              | `number`                  | `5`         | The number of stars.                                                                    |
| label (required) | `string`                  | —           | Names the rating for screen readers and agents, such as "Rate this class".              |
| readOnly         | `boolean`                 | `false`     | Shows a rating, such as an average, without taking one.                                 |
| disabled         | `boolean`                 | `false`     | Refuses taps, keys and agent steps.                                                     |

<!-- /api:Rating -->

<!-- api:UseRating -->

| Prop             | Type                      | Default | Description                                                                             |
| ---------------- | ------------------------- | ------- | --------------------------------------------------------------------------------------- |
| value            | `number`                  | —       | The rating, supplied by the caller; 0 for none. In read-only mode it may be fractional. |
| defaultValue     | `number`                  | `0`     | The rating at first, in uncontrolled mode.                                              |
| onValueChange    | `(value: number) => void` | —       | Called with the rating a tap, a key, a swipe or an agent gave.                          |
| max              | `number`                  | `5`     | The number of stars.                                                                    |
| label (required) | `string`                  | —       | Names the rating for screen readers and agents, such as "Rate this class".              |
| readOnly         | `boolean`                 | `false` | Shows a rating, such as an average, without taking one.                                 |
| disabled         | `boolean`                 | `false` | Refuses taps, keys and agent steps.                                                     |

<!-- /api:UseRating -->

## Checkbox

```tsx
import { Checkbox } from '@thewhileloop/whileui';

<Checkbox
  checked={archived}
  onCheckedChange={setArchived}
  label="Show archived courses"
  description="Finished courses stay out of your schedule."
/>;
```

With `label`, the whole row is one checkbox. Do not wrap a checkbox in your own
`Pressable` with a label beside it: Android and web then expose two. An `aria-label` or
`accessibilityLabel` replaces the label as its name. A labelled row reaches 48dp from its
own height, so rows in a list do not overlap.

<!-- api:Checkbox -->

| Prop            | Type                         | Default | Description                                                                                                                                                    |
| --------------- | ---------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| checked         | `boolean`                    | —       | Controlled state. Leave unset to let the control hold its own.                                                                                                 |
| defaultChecked  | `boolean`                    | `false` | Initial state when uncontrolled.                                                                                                                               |
| onCheckedChange | `(checked: boolean) => void` | —       | Called with the next state on every press.                                                                                                                     |
| disabled        | `boolean`                    | `false` | Ignore presses and dim the control.                                                                                                                            |
| label           | `string`                     | —       | Text beside the box. The row becomes one pressable checkbox named by it, so do not wrap a labelled checkbox in another pressable.                              |
| description     | `string`                     | —       | Secondary text under `label`. Ignored without a `label`.                                                                                                       |
| leading         | `React.ReactNode`            | —       | Before the label, such as a person's avatar: part of the one pressable row, and hidden from screen readers, since `label` names it. Ignored without a `label`. |
| className       | `string`                     | —       | Classes for the control itself (the box or the track), not the labelled row.                                                                                   |

Also accepts the props of `ViewProps`.
<!-- /api:Checkbox -->

## Switch

```tsx
import { Switch } from '@thewhileloop/whileui';

<Switch checked={notify} onCheckedChange={setNotify} label="Notify me when a kiln opens" />;
```

`label` and `description` work as on `Checkbox`; the text sits before the switch.

<!-- api:Switch -->

| Prop            | Type                         | Default | Description                                                                                                                                                    |
| --------------- | ---------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| checked         | `boolean`                    | —       | Controlled state. Leave unset to let the control hold its own.                                                                                                 |
| defaultChecked  | `boolean`                    | `false` | Initial state when uncontrolled.                                                                                                                               |
| onCheckedChange | `(checked: boolean) => void` | —       | Called with the next state on every press.                                                                                                                     |
| disabled        | `boolean`                    | `false` | Ignore presses and dim the control.                                                                                                                            |
| label           | `string`                     | —       | Text before the switch. The row becomes one pressable switch named by it, so do not wrap a labelled switch in another pressable.                               |
| description     | `string`                     | —       | Secondary text under `label`. Ignored without a `label`.                                                                                                       |
| leading         | `React.ReactNode`            | —       | Before the label, such as a person's avatar: part of the one pressable row, and hidden from screen readers, since `label` names it. Ignored without a `label`. |
| className       | `string`                     | —       | Classes for the control itself (the box or the track), not the labelled row.                                                                                   |

Also accepts the props of `ViewProps`.
<!-- /api:Switch -->

## RadioGroup

```tsx
import { RadioGroup, RadioGroupItem } from '@thewhileloop/whileui';

<RadioGroup value={plan} onValueChange={setPlan}>
  <RadioGroupItem value="free" label="Free plan" />
  <RadioGroupItem value="pro" label="Pro plan" description="Billed monthly" />
</RadioGroup>;
```

An unlabelled item needs an `accessibilityLabel`. On web the group is one Tab stop and
the arrow keys move the selection.

<!-- api:RadioGroup -->

| Prop          | Type                      | Default | Description                                                      |
| ------------- | ------------------------- | ------- | ---------------------------------------------------------------- |
| defaultValue  | `string`                  | `''`    | Initial selection when uncontrolled.                             |
| value         | `string`                  | —       | Controlled selection. Leave unset to let the group hold its own. |
| onValueChange | `(value: string) => void` | —       | Called with the newly selected item's value.                     |
| disabled      | `boolean`                 | —       | Disable every item.                                              |
| className     | `string`                  | —       |                                                                  |

Also accepts the props of `ViewProps`.
<!-- /api:RadioGroup -->

<!-- api:RadioGroupItem -->

| Prop             | Type                | Default  | Description                                                                                                                                                                                                                            |
| ---------------- | ------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| value (required) | `string`            | —        | The value this item selects.                                                                                                                                                                                                           |
| label            | `string`            | —        | Text beside the circle. The row becomes one radio named by it, so do not put a separate `Label` next to a labelled item.                                                                                                               |
| description      | `string`            | —        | Secondary text under `label`. Ignored without a `label`.                                                                                                                                                                               |
| className        | `string`            | —        | Additional classes.                                                                                                                                                                                                                    |
| feedback         | `PressedVariant`    | —        | Semantic press feedback. `none` preserves a plain React Native Pressable.                                                                                                                                                              |
| loading          | `boolean`           | —        | Loading controls are busy and non-interactive, just like disabled controls.                                                                                                                                                            |
| disabledFeedback | `DisabledVariant`   | —        | Opacity used while the control is unavailable.                                                                                                                                                                                         |
| focusIndicator   | `FocusIndicator`    | `'ring'` | Web only: the keyboard focus style. `inset` inside a track, `none` when a proxy draws it. No effect on iOS or Android, where the platform draws focus itself.                                                                          |
| agentConfirm     | `string \| boolean` | —        | What a person must approve before an agent presses this, as a short sentence such as `Delete the project`; `true` uses its label. The bridge's guard sees it, and without a guard the press is refused. No effect on a person's press. |

Also accepts the props of `PressableProps`.
<!-- /api:RadioGroupItem -->

## Select

```tsx
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@thewhileloop/whileui';

<Select value={clay} onValueChange={setClay}>
  <SelectTrigger>
    <SelectValue placeholder="Choose a clay body" />
  </SelectTrigger>
  <SelectContent frosted blurIntensity={24} blurTintToken="surfaceTranslucent">
    <SelectItem label="Stoneware" value="stoneware" />
    <SelectItem label="Porcelain" value="porcelain" />
  </SelectContent>
</Select>;
```

On a phone the options rise as a sheet that closes on a pull down, as `Sheet` does; past
twelve options it offers a search field (`searchable`, `searchPlaceholder`, `emptyText`).
On a tablet and on the web they open as a popover beside the trigger, with typeahead on
the web; the web popover matches the trigger width, fits the viewport and wraps long
labels. A long selected value truncates on one line.

`onValueChange` reports the chosen item's `value` and `label`. Pass `value={null}` to show
the placeholder while staying controlled, as after a form reset; `undefined` leaves it
uncontrolled. The package carries no haptics; call your own in `onValueChange`.

Opening a Select or Popover closes the on-screen keyboard first.

<!-- api:SelectContent -->

| Prop              | Type                                                               | Default        | Description                                                                                                                                                                                             |
| ----------------- | ------------------------------------------------------------------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| className         | `string`                                                           | —              |                                                                                                                                                                                                         |
| portalHost        | `string`                                                           | —              |                                                                                                                                                                                                         |
| insets            | `{ top?: number; bottom?: number; left?: number; right?: number }` | —              |                                                                                                                                                                                                         |
| position          | `'popper' \| 'item-aligned'`                                       | `'popper'`     | Web only. `popper` floats the list at the trigger; `item-aligned` lines the chosen option up with it, as a browser's own `<select>` does. A phone shows a sheet and a tablet a popper whichever is set. |
| searchable        | `boolean`                                                          | —              | A search field above the options, in the sheet a phone shows. On by itself past twelve options; pass `true` or `false` to decide. The web list has typeahead instead.                                   |
| searchPlaceholder | `string`                                                           | `'Search'`     |                                                                                                                                                                                                         |
| emptyText         | `string`                                                           | `'No results'` | Shown when the search matches nothing.                                                                                                                                                                  |
| label             | `string`                                                           | —              | The list's accessible name, such as the field's label: the sheet's on native, the listbox's on web. Without it the web listbox is named by its trigger.                                                 |
| frosted           | `boolean`                                                          | `false`        | Enable the optional frosted overlay.                                                                                                                                                                    |
| blurIntensity     | `number`                                                           | subtle preset  | Override blur amount directly.                                                                                                                                                                          |
| blurTintToken     | `FrostedTintToken`                                                 | `'popover'`    | Tint token used for frosted mode.                                                                                                                                                                       |

Also accepts the props of the underlying primitive.
<!-- /api:SelectContent -->

`SelectContent` keeps its listbox inside the safe area; pass `insets` only to change that
margin. A long list scrolls inside the listbox or sheet. On the web the trigger is a
`combobox` named by its value (after the `FormLabel` inside a `FormField`). Option values
must be non-empty strings: model "none" as `'none'`, or use `SelectField`, which carries
`''` for you.

## SearchField

A text field with a leading magnifier, a clear button once there is text, and a search
return key. Pair it with `useDebouncedSearch`, which returns the query to run: trimmed,
`''` under two characters, and 300ms behind the keys.

```tsx
import { useState } from 'react';
import { SearchField, useDebouncedSearch } from '@thewhileloop/whileui';

function ClassSearch() {
  const [search, setSearch] = useState('');
  const query = useDebouncedSearch(search); // or useDebouncedSearch(search, { delay, minLength })
  const results = useQuery({ queryKey: ['classes', query], queryFn: () => findClasses(query) });
  return <SearchField value={search} onChangeText={setSearch} placeholder="Search classes" />;
}
```

Pass `accessibilityLabel` to name it other than by its placeholder.

<!-- api:SearchField -->

| Prop                    | Type                     | Default          | Description                                                                                                                |
| ----------------------- | ------------------------ | ---------------- | -------------------------------------------------------------------------------------------------------------------------- |
| placeholder             | `string`                 | `'Search'`       | Shown in the empty field and used as its accessible name.                                                                  |
| value (required)        | `string`                 | —                | The text in the field.                                                                                                     |
| onChangeText (required) | `(text: string) => void` | —                | Callback that is called when the text input's text changes. Changed text is passed as an argument to the callback handler. |
| icon                    | `React.ReactNode`        | —                | Replaces the drawn magnifier, for an app with its own icon set. Hidden from screen readers.                                |
| clearLabel              | `string`                 | `'Clear search'` |                                                                                                                            |
| className               | `string`                 | —                |                                                                                                                            |
| inputClassName          | `string`                 | —                |                                                                                                                            |
| aria-invalid            | `boolean`                | —                |                                                                                                                            |

Also accepts the props of `InputProps`.
<!-- /api:SearchField -->

## FieldTrigger

```tsx
import { FieldTrigger, useDisclosure, View } from '@thewhileloop/whileui';

function Seating() {
  const seating = useDisclosure({ label: 'Seating' });
  return (
    <View>
      <FieldTrigger
        {...seating.getTriggerProps()}
        value="Window table"
        description="4 guests · 7:30 pm"
      />
      {seating.open ? <SeatingEditor /> : null}
    </View>
  );
}
```

A field that opens something instead of taking typing: a sheet, a picker, or a panel
below it. It matches `Input` and `Select` and takes `FormField`'s disabled and invalid
states. It holds no state; spread `useDisclosure().getTriggerProps()` on it, and its
chevron turns while open. Its name is what it shows. The date and time pickers draw their
triggers with it.

<!-- api:FieldTrigger -->

| Prop             | Type                | Default  | Description                                                                                                                                                                                                                            |
| ---------------- | ------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| value            | `string`            | —        | What is chosen, such as "Equally". The `placeholder` shows while it is empty.                                                                                                                                                          |
| placeholder      | `string`            | —        | Shown, muted, while there is no `value`.                                                                                                                                                                                               |
| description      | `string`            | —        | A second line under the value, such as "3 people · $14.17 each".                                                                                                                                                                       |
| icon             | `React.ReactNode`   | —        | Drawn before the text, such as the chosen icon. Mark an icon font `aria-hidden`.                                                                                                                                                       |
| children         | `React.ReactNode`   | —        | Replaces the value and description, for content drawn your own way.                                                                                                                                                                    |
| className        | `string`            | —        | Additional classes.                                                                                                                                                                                                                    |
| feedback         | `PressedVariant`    | —        | Semantic press feedback. `none` preserves a plain React Native Pressable.                                                                                                                                                              |
| loading          | `boolean`           | —        | Loading controls are busy and non-interactive, just like disabled controls.                                                                                                                                                            |
| disabledFeedback | `DisabledVariant`   | —        | Opacity used while the control is unavailable.                                                                                                                                                                                         |
| focusIndicator   | `FocusIndicator`    | `'ring'` | Web only: the keyboard focus style. `inset` inside a track, `none` when a proxy draws it. No effect on iOS or Android, where the platform draws focus itself.                                                                          |
| agentConfirm     | `string \| boolean` | —        | What a person must approve before an agent presses this, as a short sentence such as `Delete the project`; `true` uses its label. The bridge's guard sees it, and without a guard the press is refused. No effect on a person's press. |

Also accepts the props of `PressableProps`.
<!-- /api:FieldTrigger -->

## SelectField

A labelled single choice built from an `options` array, without composing `FormField`,
`Select` and its parts.

```tsx
import { SelectField } from '@thewhileloop/whileui';

<SelectField
  label="Studio"
  value={studioId}
  onValueChange={setStudioId}
  options={[
    { value: '', label: 'Any studio' },
    ...studios.map((studio) => ({ value: studio.id, label: studio.name })),
  ]}
/>;
```

An option's `value` may be `''`, for "None" or "All". A `value` that matches no option
shows the placeholder. The trigger is named by the label and choice ("Studio, Any
studio").

<!-- api:SelectField -->

| Prop                     | Type                      | Default    | Description                                                       |
| ------------------------ | ------------------------- | ---------- | ----------------------------------------------------------------- |
| label (required)         | `string`                  | —          | Visible label over the trigger; also names it for screen readers. |
| value (required)         | `string`                  | —          | The chosen option's value.                                        |
| options (required)       | `SelectFieldOption[]`     | —          |                                                                   |
| onValueChange (required) | `(value: string) => void` | —          |                                                                   |
| placeholder              | `string`                  | `'Choose'` | Shown when `value` matches no option.                             |
| hint                     | `string`                  | —          | Help under the field.                                             |
| error                    | `string`                  | —          | An error under the field; marks it invalid.                       |
| disabled                 | `boolean`                 | `false`    |                                                                   |
| required                 | `boolean`                 | `false`    |                                                                   |
| className                | `string`                  | —          |                                                                   |

<!-- /api:SelectField -->

## Tabs

```tsx
import { Tabs, TabsList, TabsTrigger, TabsTriggerText, TabsContent } from '@thewhileloop/whileui';

<Tabs defaultValue="upcoming">
  <TabsList>
    <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
    <TabsTrigger value="past">
      <TabsTriggerText>Past</TabsTriggerText>
    </TabsTrigger>
  </TabsList>
  <TabsContent value="upcoming">{/* Upcoming classes */}</TabsContent>
  <TabsContent value="past">{/* Past classes */}</TabsContent>
</Tabs>;
```

Text labels, including interpolated counts, are drawn as `TabsTriggerText`, foreground on the active tab and muted on
the others. Use it yourself when the label sits beside an icon; a plain `Text` does not
know which tab is active. `tabsTriggerTextVariants({ state })` (`'active'` or
`'inactive'`) gives its classes. An `aria-label` on `Tabs` names its tab list.

On web the tab list is one Tab stop, the arrow keys move between and select tabs, and
each panel is a `tabpanel` named by its tab.

<!-- api:Tabs -->

| Prop                    | Type                      | Default | Description                                                                                                                                                     |
| ----------------------- | ------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| aria-label              | `string`                  | —       | Names the tab list for assistive technology and agent actions.                                                                                                  |
| defaultValue (required) | `string`                  | —       | The tab shown first, before any choice.                                                                                                                         |
| value                   | `string`                  | —       | The tab shown, when you hold the choice yourself.                                                                                                               |
| onValueChange           | `(value: string) => void` | —       | Called with a tab's `value` when it is chosen. An agent looking for a control behind a closed tab chooses that tab, and the one that was open again afterwards. |
| className               | `string`                  | —       | Additional classes.                                                                                                                                             |

Also accepts the props of `ViewProps`.
<!-- /api:Tabs -->

## Accordion

```tsx
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@thewhileloop/whileui';

<Accordion type="single" collapsible>
  <AccordionItem value="item1">
    <AccordionTrigger>
      <Text>Section 1</Text>
    </AccordionTrigger>
    <AccordionContent>
      <Text>Content 1</Text>
    </AccordionContent>
  </AccordionItem>
</Accordion>;
```

Each trigger is a button with `aria-expanded`, not wrapped in a heading; wrap it yourself
where the outline needs one. An `onPress` on `AccordionTrigger` runs before the panel
toggles, and a `style` on `AccordionContent` joins its fade rather than replacing it.

For a header of your own, pass `AccordionTrigger` a function of `{ open }`; it replaces
the built-in chevron too.

```tsx
<AccordionTrigger>
  {({ open }) => (
    <>
      <Text>Returns</Text>
      <Text aria-hidden>{open ? '−' : '+'}</Text>
    </>
  )}
</AccordionTrigger>
```

<!-- api:Accordion -->

| Prop         | Type                 | Default    | Description                                                                     |
| ------------ | -------------------- | ---------- | ------------------------------------------------------------------------------- |
| aria-label   | `string`             | —          | Names the accordion group for agent actions; each header names its own section. |
| type         | `AccordionType`      | `'single'` |                                                                                 |
| defaultValue | `string \| string[]` | —          |                                                                                 |
| collapsible  | `boolean`            | `true`     |                                                                                 |
| className    | `string`             | —          |                                                                                 |

Also accepts the props of `ViewProps`.
<!-- /api:Accordion -->

## Avatar

```tsx
import { Avatar, AvatarImage, AvatarFallback } from '@thewhileloop/whileui';

<Avatar size="default">
  <AvatarImage source={{ uri: member.photoUrl }} />
  <AvatarFallback>MO</AvatarFallback>
</Avatar>;
```

<!-- api:Avatar -->

| Prop      | Type                                | Default     | Description |
| --------- | ----------------------------------- | ----------- | ----------- |
| className | `string`                            | —           |             |
| size      | `'sm' \| 'lg' \| 'xl' \| 'default'` | `'default'` |             |

Also accepts the props of `ViewProps`.
<!-- /api:Avatar -->

`AvatarFallback` shows until the image has loaded, after an error, for a new source until
it loads, and when the image is removed. `onLoadingStatusChange` on `AvatarImage` reports
`'loading'` (also when a source changes), `'loaded'` and `'error'`; the standard image
callbacks still run.

## Progress

```tsx
import { Progress } from '@thewhileloop/whileui';

<Progress value={50} size="default" />;
```

<!-- api:Progress -->

| Prop               | Type                        | Default     | Description                                                                          |
| ------------------ | --------------------------- | ----------- | ------------------------------------------------------------------------------------ |
| value              | `number`                    | `0`         | Percent done, 0 to 100. Outside that it is clamped; a value that is not finite is 0. |
| indicatorClassName | `string`                    | —           |                                                                                      |
| className          | `string`                    | —           |                                                                                      |
| size               | `'sm' \| 'lg' \| 'default'` | `'default'` |                                                                                      |

Also accepts the props of `ViewProps`.
<!-- /api:Progress -->

## Toast

`WhileUIProvider` renders the toast provider and its container, so a component only calls
`useToast`. Pass container props, such as `position`, through its `toast` prop.

```tsx
import { useToast } from '@thewhileloop/whileui';

function SendInvoice({ send, openInvoice }: SendInvoiceProps) {
  const { toast } = useToast();
  const onPress = async () => {
    await send();
    toast({
      title: 'Invoice sent',
      variant: 'success',
      action: { label: 'View', onPress: openInvoice },
    });
  };
  // …
}
```

`toast()` takes:

| Option      | Type                                      | Description                                                                      |
| ----------- | ----------------------------------------- | -------------------------------------------------------------------------------- |
| title       | `string`                                  | One line.                                                                        |
| description | `string`                                  | A second, smaller line.                                                          |
| variant     | `'default' \| 'success' \| 'destructive'` |                                                                                  |
| duration    | `number`                                  | Milliseconds: 4000 by default, 6000 with an `action`; `0` stays until dismissed. |
| action      | `{ label: string; onPress: () => void }`  | A text button at the end; pressing it dismisses the toast.                       |

### When to use a toast

- **Not for a result the person can see**, such as a row that appears or a switch that
  flipped.
- **For an outcome out of sight**, with an action that goes to it: "Invoice sent" with
  View, "Moved to Archive" with Undo, "Link copied".
- **Not for what must stay.** A failure to fix, a warning to read first, or anything to
  find again belongs inline, next to what it is about.

### Behaviour

Look:

- A bar on the inverse surface (`foreground` as fill, `background` as ink), up to
  `max-w-md`. The title and `description` are one line each and truncate. `success` and
  `destructive` lead with a filled check or exclamation.
- `ToastContainer` sits at the bottom by default, above WhileUI's bottom bars, the
  keyboard or the home indicator. For a bar of your own along the bottom edge, pass its
  height as `offset`. `position="top"` clears the status bar. Do not pad the container.
- On a wide web window the stack sits in its edge's corner and opens into a list when
  hovered or focused.
- Up to three show, newest in front; the rest wait. A timer holds, then restarts in full,
  while a finger is on the toast, while the pointer or keyboard focus is on the stack,
  and while an agent's `act` call runs.
- On a phone a toast is swiped away. The web keeps a close button, as does a toast with
  `duration: 0`; Escape dismisses the front toast while focus is inside it.
- A toast raised while a `FormModalRoute` saves appears once the route has closed.
- `default` and `success` are polite status messages; `destructive` is an alert. On iOS a
  toast is announced when it appears. None takes focus. Its words are one element with a
  Dismiss action; its `action` stays a separate button.
- With reduced motion it appears and goes without moving.

<!-- api:ToastContainer -->

| Prop      | Type                | Default    | Description                                                                                                                                                                                                                                                                                                     |
| --------- | ------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| position  | `'top' \| 'bottom'` | `'bottom'` | The edge toasts come from. At the bottom they sit above WhileUI's `BottomNav`, `FloatingBottomNav`, `TabBar`, `DockedInput` or `Chat` composer along that edge, and above the keyboard while it is open, whichever reaches higher. On the web from 768 points wide they stack in that edge's right-hand corner. |
| offset    | `number`            | `0`        | At the bottom: how far up from the edge a bar of the app's own reaches, in points, so toasts sit above it. Only for a bar not built from WhileUI; WhileUI's bars report themselves.                                                                                                                             |
| className | `string`            | —          |                                                                                                                                                                                                                                                                                                                 |

Also accepts the props of `ViewProps`.
<!-- /api:ToastContainer -->

## Popover

```tsx
import { Popover, PopoverTrigger, PopoverContent } from '@thewhileloop/whileui';

<Popover>
  <PopoverTrigger asChild>
    <Button variant="outline">
      <ButtonText>Firing schedule</ButtonText>
    </Button>
  </PopoverTrigger>
  <PopoverContent>
    <Text>Bisque on Mondays, glaze on Thursdays.</Text>
  </PopoverContent>
</Popover>;
```

<!-- api:PopoverContent -->

| Prop          | Type                     | Default       | Description                                                                                                                                        |
| ------------- | ------------------------ | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| className     | `string`                 | —             |                                                                                                                                                    |
| portalHost    | `string`                 | —             |                                                                                                                                                    |
| insets        | `Partial<OverlayInsets>` | —             | Native only. Collision padding: the safe area plus a margin unless set, so the panel never sits flush against an edge. The web popover ignores it. |
| frosted       | `boolean`                | `false`       | Enable the optional frosted overlay.                                                                                                               |
| blurIntensity | `number`                 | subtle preset | Override blur amount directly.                                                                                                                     |
| blurTintToken | `FrostedTintToken`       | `'popover'`   | Tint token used for frosted mode.                                                                                                                  |

Also accepts the props of the underlying primitive.
<!-- /api:PopoverContent -->

On the web the popover is a dialog named by its trigger; pass `aria-label` or
`aria-labelledby` to `PopoverContent` when the trigger has its own `nativeID`.

## DropdownMenu / ContextMenu

```tsx
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@thewhileloop/whileui';

<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant="outline">
      <ButtonText>Piece options</ButtonText>
    </Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent>
    <DropdownMenuLabel>Piece</DropdownMenuLabel>
    <DropdownMenuSeparator />
    <DropdownMenuItem onPress={onEdit}>
      <Text>Edit</Text>
    </DropdownMenuItem>
    <DropdownMenuItem onPress={onDelete}>
      <Text>Delete</Text>
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>;
```

`DropdownMenu`, `ContextMenu` and `Menubar` are one menu that rises from the bottom edge,
opened by a press, a long press, or a menubar button. Choosing an item runs its `onPress`
and closes the menu; call `event.preventDefault()` in the handler to keep it open. On web,
opening from the keyboard focuses the first item, the arrow keys, Home and End move, and
Escape closes and returns focus to the trigger. `ContextMenuTrigger` also opens on
right-click, the context-menu key, Shift+F10, Enter and Space. An agent opens it with
`open()`; a trigger with its own `onPress` also takes `press()`.

`DropdownMenuContent`, `ContextMenuContent` and `MenubarContent` take the frosted props
(default blur: medium). Each menu is named by its trigger; pass `label` to the content
when the trigger has its own `nativeID`.

## HoverCard

More about its trigger, such as a profile behind a name, opening on hover on the web;
`openDelay` and `closeDelay` set the timing. `HoverCardContent` takes the frosted props
(default blur: subtle).

## Menubar

```tsx
import {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenubarContent,
  MenubarLabel,
  MenubarItem,
  MenubarSeparator,
} from '@thewhileloop/whileui';

<Menubar>
  <MenubarMenu>
    <MenubarTrigger>
      <Text className="text-foreground text-sm">File</Text>
    </MenubarTrigger>
    <MenubarContent>
      <MenubarLabel>Project</MenubarLabel>
      <MenubarItem onPress={newProject}>
        <Text className="text-foreground">New project</Text>
      </MenubarItem>
      <MenubarSeparator />
      <MenubarItem onPress={exportProject}>
        <Text className="text-foreground">Export</Text>
      </MenubarItem>
    </MenubarContent>
  </MenubarMenu>
</Menubar>;
```

`MenubarLabel`, `DropdownMenuLabel` and `ContextMenuLabel` are non-interactive section
headings, announced as headings.

## Block API

Application-shaped compositions built from the components above.

## SignInForm

Copy `sign-in-form.tsx` and its sibling `auth-form-footer.tsx` from
[`templates/auth/`](../templates/auth), then:

```tsx
import { SignInForm } from './templates/auth'; // or your path

<SignInForm
  onSubmit={({ email, password }) => signIn(email, password)}
  onForgotPassword={() => navigate('ForgotPassword')}
  onSignUp={() => navigate('SignUp')}
  onGooglePress={() => signInWithGoogle()}
  onApplePress={() => signInWithApple()}
/>;
```

| Prop             | Type                                  | Description                     |
| ---------------- | ------------------------------------- | ------------------------------- |
| onSubmit         | `(data: { email, password }) => void` | Called on sign-in submit        |
| onForgotPassword | `() => void`                          | Called when "Forgot?" is tapped |
| onSignUp         | `() => void`                          | Called when "Sign Up" is tapped |
| onGooglePress    | `() => void`                          | Called when Google is tapped    |
| onApplePress     | `() => void`                          | Called when Apple is tapped     |

## SignUpForm

Copy `sign-up-form.tsx` and its sibling `auth-form-footer.tsx` from
[`templates/auth/`](../templates/auth), then:

```tsx
import { SignUpForm } from './templates/auth'; // or your path

<SignUpForm
  onSubmit={({ firstName, lastName, email, password }) =>
    signUp(firstName, lastName, email, password)
  }
  onSignIn={() => navigate('SignIn')}
  onGooglePress={() => signInWithGoogle()}
  onApplePress={() => signInWithApple()}
/>;
```

| Prop          | Type                                                       | Description                     |
| ------------- | ---------------------------------------------------------- | ------------------------------- |
| onSubmit      | `(data: { firstName, lastName, email, password }) => void` | Called on registration          |
| onSignIn      | `() => void`                                               | Called when "Sign In" is tapped |
| onGooglePress | `() => void`                                               | Called when Google is tapped    |
| onApplePress  | `() => void`                                               | Called when Apple is tapped     |

## ForgotPasswordForm

Copy `forgot-password-form.tsx` from [`templates/auth/`](../templates/auth), then:

```tsx
import { ForgotPasswordForm } from './templates/auth'; // or your path

<ForgotPasswordForm
  onSubmit={({ email }) => sendResetLink(email)}
  onBackToSignIn={() => navigate('SignIn')}
/>;
```

| Prop           | Type                        | Description                             |
| -------------- | --------------------------- | --------------------------------------- |
| onSubmit       | `(data: { email }) => void` | Called with the address to send to      |
| onBackToSignIn | `() => void`                | Called when "Back to Sign In" is tapped |

## VerifyEmailForm

Copy `verify-email-form.tsx` from [`templates/auth/`](../templates/auth), then:

```tsx
import { VerifyEmailForm } from './templates/auth'; // or your path

<VerifyEmailForm onSubmit={({ code }) => verify(code)} onResend={() => resendCode()} />;
```

| Prop     | Type                       | Description                    |
| -------- | -------------------------- | ------------------------------ |
| onSubmit | `(data: { code }) => void` | Called with the code entered   |
| onResend | `() => void`               | Called when "Resend" is tapped |

## ResetPasswordForm

Copy `reset-password-form.tsx` from [`templates/auth/`](../templates/auth), then:

```tsx
import { ResetPasswordForm } from './templates/auth'; // or your path

<ResetPasswordForm onSubmit={({ password }) => setNewPassword(password)} />;
```

| Prop     | Type                                            | Description                     |
| -------- | ----------------------------------------------- | ------------------------------- |
| onSubmit | `(data: { password, confirmPassword }) => void` | Called with both fields' values |

## SocialConnections

Copy `social-connections.tsx` from [`templates/auth/`](../templates/auth), then:

```tsx
import { SocialConnections } from './templates/auth'; // or your path

<SocialConnections
  onGooglePress={() => signInWithGoogle()}
  onApplePress={() => signInWithApple()}
  onGitHubPress={() => signInWithGitHub()}
/>;
```

| Prop          | Type         | Description                  |
| ------------- | ------------ | ---------------------------- |
| onGooglePress | `() => void` | Called when Google is tapped |
| onApplePress  | `() => void` | Called when Apple is tapped  |
| onGitHubPress | `() => void` | Called when GitHub is tapped |

## UserMenu

Copy `user-menu.tsx` from [`templates/auth/`](../templates/auth), then:

```tsx
import { UserMenu } from './templates/auth'; // or your path

<UserMenu
  name="Maya Okafor"
  email="maya@studio.example"
  avatarFallback="MO"
  onSelect={(key) => (key === 'logout' ? signOut() : navigate(key))}
/>;
```

| Prop           | Type                    | Description                                                          |
| -------------- | ----------------------- | -------------------------------------------------------------------- |
| name           | `string`                | The name at the top of the menu                                      |
| email          | `string`                | The address under the name                                           |
| avatarFallback | `string`                | Initials shown in the trigger                                        |
| onSelect       | `(key: string) => void` | Called with `profile`, `billing`, `settings`, `new-team` or `logout` |

## BottomNav

```tsx
import { BottomNav } from '@thewhileloop/whileui';

<BottomNav
  aria-label="Main navigation"
  items={[
    { key: 'home', label: 'Home', icon: ({ color }) => <Feather name="home" color={color} /> },
    {
      key: 'inbox',
      label: 'Inbox',
      icon: ({ color }) => <Feather name="inbox" color={color} />,
      badge: 3,
    },
  ]}
  value={tab}
  onValueChange={setTab}
/>;
```

Pass `icon` as a function of `{ active, color }` so the icon takes the tab's colour;
`BottomNav`, `FloatingBottomNav` and `TabBar` all accept it, and a plain element still
works. Selection is shown by colour alone.

An app's one main action goes in the bar as `action`, a circle between two halves of the
tabs, named by its `label`:

```tsx
<BottomNav
  aria-label="Main navigation"
  safeArea
  items={tabs}
  value={value}
  onValueChange={onValueChange}
  action={{
    label: 'Book a class',
    icon: ({ color }) => <Feather name="plus" size={24} color={color} />,
    onPress: () => router.push('/book'),
  }}
/>
```

An item's `badge` draws a count on the icon's corner (`99+` above 99), part of the tab's
name ("Inbox, 12").

On iOS the bar carries the tab bar trait, so VoiceOver announces each item as a tab with
its place; `Tabs` does the same. On the web `BottomNav`, `FloatingBottomNav` and `SideNav`
are each a `navigation` landmark named by the bar's `aria-label`; `TabBar` is not. Give
`BottomNav` an `aria-label` such as `"Main navigation"` so the bridge can select tabs by
name. Individual item labels name the tabs, and an item's `testID` finds it in UI tests.

Run `bun run agent audit --platform ios` with the bridge installed to catch unnamed
groups. Check each main destination because an audit covers the current screen.

With expo-router, draw it as the `Tabs` navigator's `tabBar` with `tabsFromRouter` from
[`@thewhileloop/whileui/expo-router`](#expo-router), so it follows the theme and agents
can operate it.

<!-- api:BottomNav -->

| Prop                     | Type                    | Default | Description                                                                                                                                                                                                                                |
| ------------------------ | ----------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| aria-label               | `string`                | —       | Names the navigation group for assistive technology and agent actions.                                                                                                                                                                     |
| items (required)         | `BottomNavItem[]`       | —       |                                                                                                                                                                                                                                            |
| value (required)         | `string`                | —       | Key of the selected item.                                                                                                                                                                                                                  |
| onValueChange (required) | `(key: string) => void` | —       | Called with the key of the item the user chose.                                                                                                                                                                                            |
| safeArea                 | `boolean`               | `false` | Pads the bar for the home indicator, for a bar at the foot of the screen with nothing under it, such as expo-router's `tabBar`. Leave it off inside `AppShell`, whose safe area pads it already.                                           |
| action                   | `BottomNavAction`       | —       | The app's main action, drawn as a circle in the middle of the bar, so it never covers the screen as a floating button does. A button beside the tabs, not one of them; give the bar an even number of items so it sits between two halves. |
| className                | `string`                | —       |                                                                                                                                                                                                                                            |

Also accepts the props of `ViewProps`.
<!-- /api:BottomNav -->

On a wide screen the tabs keep a maximum width and centre in the bar.

## SideNav

The desktop and tablet form of `BottomNav`, down the left edge. It takes the same
`items`, `value`, `onValueChange` and `action`, and gives agents the same control.
`useNavLayout()` returns `bar` below 1024px and `rail` from there:

```tsx
import { BottomNav, SideNav, useNavLayout } from '@thewhileloop/whileui';

function AppNav(props: NavProps) {
  return useNavLayout() === 'rail' ? (
    <SideNav aria-label="Main navigation" safeArea {...props} />
  ) : (
    <BottomNav aria-label="Main navigation" safeArea {...props} />
  );
}
```

With expo-router, put the navigator's bar where the rail goes with `useTabBarPosition()`
from [`@thewhileloop/whileui/expo-router`](#expo-router).

<!-- api:SideNav -->

| Prop                     | Type                    | Default | Description                                                                                                             |
| ------------------------ | ----------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------- |
| aria-label               | `string`                | —       | Names the navigation group for assistive technology and agent actions.                                                  |
| items (required)         | `BottomNavItem[]`       | —       | The same items a `BottomNav` takes, so one list draws both.                                                             |
| value (required)         | `string`                | —       | Key of the selected item.                                                                                               |
| onValueChange (required) | `(key: string) => void` | —       | Called with the key of the item the user chose.                                                                         |
| action                   | `BottomNavAction`       | —       | The app's main action, drawn as a full button above the places; its `label` is its text.                                |
| header                   | `React.ReactNode`       | —       | Above everything else, such as the app's mark and name.                                                                 |
| safeArea                 | `boolean`               | `false` | Pads the rail for the status bar and a landscape notch, for a rail at the screen's edge such as expo-router's `tabBar`. |
| className                | `string`                | —       |                                                                                                                         |

Also accepts the props of `ViewProps`.
<!-- /api:SideNav -->

## WhileUIProvider

The root, set up once around the navigator: `FontProvider` when you pass `fonts`,
`MotionProvider`, `ToastProvider` with its `ToastContainer`, and `PortalHost`. The parts
stay exported for a root that needs another order. It also brings a `SafeAreaProvider`
when none is above it.

- Your own providers go inside it, so they can raise toasts.
- A provider that portalled content reads (a `Select`, `Popover`, `Tooltip` or
  `HoverCard`'s) goes outside it, such as a query client.

```tsx
import { WhileUIProvider } from '@thewhileloop/whileui';

<QueryClientProvider client={queryClient}>
  <WhileUIProvider fonts={FONT_MAP} toast={{ position: 'top' }}>
    <SessionProvider>
      <Stack />
    </SessionProvider>
  </WhileUIProvider>
</QueryClientProvider>;
```

<!-- api:WhileUIProvider -->

| Prop                | Type                  | Default    | Description                                                                                                                                                                                                                        |
| ------------------- | --------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| children (required) | `React.ReactNode`     | —          | The app: its own providers and its navigator. A provider that content in a portal reads, such as a query client, goes outside `WhileUIProvider` instead, so that a `Select` or `Popover` drawn in the portal host can read it too. |
| fonts               | `FontFamilyMap`       | —          | The font family registered for each weight class, as `FontProvider` takes it. Leave it out to use the platform's font.                                                                                                             |
| motion              | `MotionMode`          | `'system'` | How much the interface moves, as `MotionProvider` takes it.                                                                                                                                                                        |
| toast               | `ToastContainerProps` | —          | Props for the `ToastContainer` it renders, such as `position`.                                                                                                                                                                     |
| shareThemeTokens    | `boolean`             | `true`     | Share theme token reads across the app for faster web renders. Set `false` if the tree overrides tokens inside a theme with Uniwind `ScopedVariables`.                                                                             |

<!-- /api:WhileUIProvider -->

## AppShell

Layout shell for full-screen pages. Keep the header and navigation mounted and swap only
the content with `loading` and `skeleton`.
The shell background extends behind the safe-area insets, including custom backgrounds.

```tsx
import { AppShell, PageSkeleton } from '@thewhileloop/whileui';

<AppShell
  header={<Header title="Settings" />}
  bottomNav={
    <BottomNav
      aria-label="Settings navigation"
      items={tabs}
      value="settings"
      onValueChange={setTab}
    />
  }
  loading={loading}
  skeleton={<PageSkeleton variant="settings" headerPlaceholder />}
>
  <ScrollView className="flex-1 p-4">{/* Content */}</ScrollView>
</AppShell>;
```

<!-- api:AppShell -->

| Prop      | Type              | Default | Description                                               |
| --------- | ----------------- | ------- | --------------------------------------------------------- |
| header    | `React.ReactNode` | —       | Header slot.                                              |
| footer    | `React.ReactNode` | —       | Footer slot.                                              |
| bottomNav | `React.ReactNode` | —       | Bottom navigation slot.                                   |
| safeArea  | `boolean`         | `true`  | Wrap in SafeAreaView.                                     |
| loading   | `boolean`         | `false` | Keep shell mounted while swapping content with skeleton.  |
| skeleton  | `React.ReactNode` | —       | Optional custom loading placeholder for the content area. |
| className | `string`          | —       |                                                           |

Also accepts the props of `ViewProps`.
<!-- /api:AppShell -->

## ActionBar

```tsx
import { ActionBar, Button, ButtonText } from '@thewhileloop/whileui';

<ActionBar>
  <Button variant="outline" className="flex-1" onPress={cancel}>
    <ButtonText>Cancel</ButtonText>
  </Button>
  <Button className="flex-1" onPress={save}>
    <ButtonText>Save</ButtonText>
  </Button>
</ActionBar>;
```

## KeyboardAwareScreen / DockedInput

`KeyboardAwareScreen` is the root for a screen with controls docked to its bottom edge.
It shortens itself by the keyboard on iOS and Android, so a `DockedInput` pinned to its
bottom rises above it. Feed the dock height into the scroll content inset so the last
item stays visible. It does not scroll; a form uses `KeyboardAwareScrollView`. Inside a
WhileUI `Sheet` or `Dialog` it does nothing. While the keyboard is up, `DockedInput` and
`SmartInput` drop the home indicator's inset.

Known limit: inside a native iOS sheet (a `pageSheet` modal, or a stack screen presented
as a modal) a docked bar stops short of the keyboard by the sheet's distance from the top
of the screen. Put a docked composer on a full screen or in a WhileUI `Sheet`, or pass
that distance as `keyboardVerticalOffset`.

```tsx
import { DockedInput, KeyboardAwareScreen, SmartInput } from '@thewhileloop/whileui';

<KeyboardAwareScreen>
  <ScrollView contentContainerStyle={{ paddingBottom: inputHeight }} />
  <DockedInput onHeightChange={setInputHeight}>
    <SmartInput variant="card" safeArea={false} />
  </DockedInput>
</KeyboardAwareScreen>;
```

## KeyboardAwareScrollView

The scroll root for a form: the focused field stays above the keyboard.
`FormModalScreen`, `SheetContent` and `PullToRefreshScrollView` are built on it.

- On iOS the scroll view insets its content by what the keyboard covers.
- On Android the scroll view ends at the keyboard's top edge, measured on screen, and
  scrolls the focused field above it.
- Inside a WhileUI `Sheet` or `Dialog` it takes no keyboard inset; the surface scrolls the
  focused field into view.

Never nest it inside `KeyboardAwareScreen`: both would avoid the keyboard.

```tsx
import { Input, KeyboardAwareScrollView } from '@thewhileloop/whileui';

<KeyboardAwareScrollView contentContainerClassName="gap-4 p-4">
  <Input placeholder="Name" />
  <Input placeholder="Delivery note" />
</KeyboardAwareScrollView>;
```

<!-- api:KeyboardAwareScrollView -->

| Prop                              | Type                                           | Default                                | Description                                                                                                                                                                                                                                                                                                                        |
| --------------------------------- | ---------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| className                         | `string`                                       | —                                      | Classes for the scroll view itself. `flex-1 bg-background` is always applied first.                                                                                                                                                                                                                                                |
| contentContainerClassName         | `string`                                       | —                                      | Classes for the content container: padding and gaps between fields go here.                                                                                                                                                                                                                                                        |
| automaticallyAdjustKeyboardInsets | `boolean`                                      | `true, false inside a Sheet or Dialog` | iOS only. Inset the content by whatever the keyboard covers and scroll the focused field above it. Inside a `Sheet` or `Dialog`, which lift themselves above the keyboard, the default is false and the surface reveals the focused field once it has moved: insets taken before the surface moves would count the keyboard twice. |
| keyboardShouldPersistTaps         | `ScrollViewProps['keyboardShouldPersistTaps']` | `'handled'`                            | `handled` lets a tap on a button or picker in the form act while the keyboard is up, instead of only dismissing the keyboard.                                                                                                                                                                                                      |

Also accepts the props of `ScrollViewProps`.
<!-- /api:KeyboardAwareScrollView -->

## SmartInput

A composer, inline or inside `DockedInput`. It forwards its ref to the `TextInput`.

- `variant` is `bar` or `card`.
- Slots: `leftSlot`, `centerSlot` (such as a model or intent picker) and `rightSlot`.
- `submitBehavior` is `newline` (the default), `submit` or `blurAndSubmit`.
- `placeholderExamples` types out example prompts after a fixed `placeholderPrefix`,
  timed by `placeholderTypingInterval`, `placeholderPauseDuration` and
  `placeholderClearInterval` (ms). It holds still with reduced motion.

The field grows from one line up to `smartInputMaxHeight`; the slots stay on the last
line. Pass `size="icon"` buttons as slots so one line sits on their centre line.

```tsx
import { Button, SmartInput } from '@thewhileloop/whileui';

<SmartInput
  value={message}
  onChangeText={setMessage}
  placeholderExamples={['Log breakfast', 'Add a 30 minute walk', 'Set weight to 72 kg']}
  leftSlot={
    <Button variant="ghost" size="icon" accessibilityLabel="Add">
      <Feather name="plus" size={20} color={icons.foreground} aria-hidden />
    </Button>
  }
  rightSlot={
    <Button size="icon" accessibilityLabel="Send" onPress={send}>
      <Feather name="arrow-up" size={20} color={icons.primaryForeground} aria-hidden />
    </Button>
  }
/>;
```

## ChatConversation / Chat

`ChatConversation` is the low-level viewport for custom conversation screens. It keeps to
a column on wide windows and follows new or streaming output while the reader is near the
bottom. Compose it with `SmartInput`. It is a `ScrollView`: paginate older messages, or
use a virtualised list for unbounded history.

```tsx
import { ChatConversation, SmartInput, View } from '@thewhileloop/whileui';

<View className="flex-1">
  <ChatConversation contentContainerClassName="gap-4 px-4 py-6">
    {messages.map((message) => (
      <ProductMessage key={message.id} message={message} />
    ))}
  </ChatConversation>
  <SmartInput
    value={value}
    onChangeText={setValue}
    onSubmitEditing={send}
    submitBehavior="submit"
    leftSlot={<AttachButton />}
    centerSlot={<ModelSelect />}
    rightSlot={<SendButton />}
  />
</View>;
```

`Chat` is the ready-made composition: message bubbles, suggestion chips, and `SmartInput`
with a send button. The agent bridge can set the draft by its placeholder and press `Send message`. Use `renderMessage` for Markdown, code, tool calls, reasoning or
sources, and `loadingIndicator` for streaming feedback.

Until the first message, `emptyTitle` and `emptyDescription` sit mid-conversation and
`suggestions` sit in one scrolling row above the composer (`ChatSuggestions`).

`Chat` lifts its composer above the keyboard on iOS and Android, measured where it sits,
so a header above it needs no offset. Inside a `Sheet` or `Dialog` the surface lifts it.

Chat never clears `value`; your `onSend` does. A send that returns a promise keeps the
send button busy until it settles; a rejection is caught, so show why it failed. A
`rightSlot` replaces the built-in send button and that busy state.

```tsx
import { useState } from 'react';
import { Button, Chat, type ChatMessage } from '@thewhileloop/whileui';

function Assistant({ ask }: { ask: (text: string) => Promise<ChatMessage[]> }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [value, setValue] = useState('');
  const send = async (text: string) => {
    setMessages(await ask(text)); // the conversation, with the reply
    setValue('');
  };
  return (
    <Chat
      messages={messages}
      value={value}
      onChangeText={setValue}
      onSend={() => send(value)}
      placeholder="Message"
      suggestions={['Find a beginner class', 'When is the next firing?']}
      onSuggestionPress={send}
      emptyTitle="Ask the studio"
      emptyDescription="Classes, firings and membership."
      leftSlot={
        <Button variant="ghost" size="icon" accessibilityLabel="Attach a photo">
          <Feather name="paperclip" size={20} color={icons.foreground} aria-hidden />
        </Button>
      }
    />
  );
}
```

<!-- api:Chat -->

| Prop                    | Type                                        | Default             | Description                                                                                                                                                                                                  |
| ----------------------- | ------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| messages (required)     | `ChatMessage[]`                             | —                   | Messages to show, each `{ id, role, content, secondary?, contentSize? }`.                                                                                                                                    |
| value (required)        | `string`                                    | —                   | Input value.                                                                                                                                                                                                 |
| onChangeText (required) | `(text: string) => void`                    | —                   | Input change.                                                                                                                                                                                                |
| onSend (required)       | `() => void \| Promise<void>`               | —                   | Send handler; clear `value` here. A returned promise keeps the send button busy until it settles, so a second tap cannot send twice; a rejection leaves it ready to send again. Show why it failed yourself. |
| placeholder             | `string`                                    | `'Message...'`      |                                                                                                                                                                                                              |
| suggestions             | `string[]`                                  | `EMPTY_SUGGESTIONS` | Chips in one row above the composer until the first message.                                                                                                                                                 |
| onSuggestionPress       | `(text: string) => void`                    | —                   |                                                                                                                                                                                                              |
| leftSlot                | `React.ReactNode`                           | —                   |                                                                                                                                                                                                              |
| rightSlot               | `React.ReactNode`                           | —                   |                                                                                                                                                                                                              |
| loading                 | `boolean`                                   | `false`             |                                                                                                                                                                                                              |
| header                  | `React.ReactNode`                           | —                   |                                                                                                                                                                                                              |
| emptyTitle              | `string`                                    | —                   | Shown in the middle of the conversation until the first message.                                                                                                                                             |
| emptyDescription        | `string`                                    | —                   |                                                                                                                                                                                                              |
| renderMessage           | `(message: ChatMessage) => React.ReactNode` | —                   | Custom message renderer (markdown, code, images). Falls back to ChatMessageBubble.                                                                                                                           |
| loadingIndicator        | `React.ReactNode`                           | —                   | Shown at bottom when loading (typing indicator).                                                                                                                                                             |
| inputSafeArea           | `boolean`                                   | `true`              | Passed to SmartInput. Use false when Chat is in a contained demo.                                                                                                                                            |
| inputRef                | `React.Ref<TextInputInstance>`              | —                   | The composer's text input, to focus it, as after starting a new conversation.                                                                                                                                |
| keyboardVerticalOffset  | `number`                                    | `0`                 | Extra height the composer rises by while the keyboard is up, for a bar of your own that sits over Chat's bottom edge. Chat measures where it sits on screen, so a header above it needs none.                |
| className               | `string`                                    | —                   |                                                                                                                                                                                                              |
| messagesClassName       | `string`                                    | —                   |                                                                                                                                                                                                              |

<!-- /api:Chat -->

`ChatConversation` takes React Native's `ScrollViewProps` and forwards its ref;
`contentContainerClassName` styles the inner column. Your `onScroll` and
`onContentSizeChange` still run.

### Optional Markdown and code

Separate subpaths; install `markdown-it` only if you render Markdown.

```tsx
import { Markdown } from '@thewhileloop/whileui/markdown';
import { CodeBlock } from '@thewhileloop/whileui/code';

<>
  <Markdown onLinkPress={openLink}>{assistantText}</Markdown>
  <CodeBlock code={source} language="TypeScript" actions={<CopyButton />} />
</>;
```

`Markdown` supports headings, paragraphs, emphasis, links, lists, quotes, rules, inline
code and fenced code. It never opens links or writes to the clipboard itself; use
`onLinkPress` and `codeActions`. `CodeBlock` has no dependencies and takes an `actions`
slot; its header reads as "TypeScript code" to a screen reader.

## Expo Router

`@thewhileloop/whileui/expo-router` makes an agent see what a person sees in an
expo-router app.

`tabsFromRouter(props)` turns the props expo-router passes a `tabBar` into the tabs, the
active one and an `onValueChange` for `BottomNav`, `FloatingBottomNav` or `TabBar`. A press
emits `tabPress` as the navigator's bar does. Tabs are selected by route name, so an agent
asks for `settings`. Give the bar `safeArea`. Each tab keeps its place when you leave it,
and a second press (or an agent's `select`) on the tab showing returns its stack to the
top; for tabs that always open on their first screen, set `popToTopOnBlur: true` in the
navigator's `screenOptions`.

A tab whose screen is a `Stack` names its first screen as the stack's anchor:
`export const unstable_settings = { anchor: 'index' }` in that stack's `_layout.tsx`.
Otherwise a deep link or web reload builds the stack from the linked screen alone, and
Back has nowhere to go.

On a wide window, draw a `SideNav` (`useNavLayout()`) and pass `useTabBarPosition()` as
the navigator's `tabBarPosition`; both read the same breakpoint.

`focusedScreenLayout`, as each navigator's `screenLayout`, hides from agents the controls
of every screen not in focus.

```tsx
import { Tabs, type BottomTabBarProps } from 'expo-router/tabs';
import { BottomNav } from '@thewhileloop/whileui';
import {
  focusedScreenLayout,
  tabsFromRouter,
  useTabBarPosition,
} from '@thewhileloop/whileui/expo-router';

function AppTabBar(props: BottomTabBarProps) {
  const { tabs, value, onValueChange } = tabsFromRouter(props);
  return (
    <BottomNav
      aria-label="Sections"
      safeArea
      items={tabs.map((tab) => ({ key: tab.name, label: tab.title, icon: ICONS[tab.name] }))}
      value={value}
      onValueChange={onValueChange}
    />
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <AppTabBar {...props} />}
      screenLayout={focusedScreenLayout}
      screenOptions={{ tabBarPosition: useTabBarPosition() }}
    />
  );
}
```

`FormModalRoute` is `FormModalScreen` for a form that is a whole route, such as
`app/new-class.tsx` presented as a modal.

- While `dirty`, every way of leaving asks "Discard changes?" first: Cancel, a swipe down,
  Android back and the browser's back. `onClose` leaves the route.
- `onSave` resolves once it has saved, and rejects (after showing why) when it did not.
  Once it resolves, the route leaves without asking, though `dirty` is still true.
- A form that stays open after saving passes `dirty={false}` once the saved input is its
  new baseline.

<!-- api:FormModalRoute -->

| Prop                | Type                          | Default    | Description                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------- | ----------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| holdToasts          | `boolean`                     | `true`     | Toasts raised by the save wait until the route has gone, so one thing moves at a time and the toast is not missed behind the closing modal. False shows them as they are raised, for an app that wants the toast with the save itself.                                                                                                                                            |
| className           | `string`                      | —          |                                                                                                                                                                                                                                                                                                                                                                                   |
| title (required)    | `string`                      | —          |                                                                                                                                                                                                                                                                                                                                                                                   |
| subtitle            | `string`                      | —          |                                                                                                                                                                                                                                                                                                                                                                                   |
| leftSlot            | `React.ReactNode`             | —          | Replaces the Cancel button.                                                                                                                                                                                                                                                                                                                                                       |
| rightSlot           | `React.ReactNode`             | —          | Replaces the Save button.                                                                                                                                                                                                                                                                                                                                                         |
| onClose             | `() => void`                  | —          | Draws a Cancel text button that calls this.                                                                                                                                                                                                                                                                                                                                       |
| closeLabel          | `string`                      | `'Cancel'` |                                                                                                                                                                                                                                                                                                                                                                                   |
| dirty               | `boolean`                     | `false`    | The form holds input that Cancel would throw away: Cancel asks first. Under expo-router, `FormModalRoute` also asks before a swipe down or Back leaves.                                                                                                                                                                                                                           |
| onSave              | `() => void \| Promise<void>` | —          | Draws a primary Save button that calls this. A returned promise holds the form as `saving` does until it settles, so a second tap cannot save twice; a rejection leaves the form as it was, to save again. Show why it failed yourself. When it settles with a `FormField` marked `invalid`, the first such field that takes text is focused, so a screen reader reads its error. |
| saveLabel           | `string`                      | `'Save'`   |                                                                                                                                                                                                                                                                                                                                                                                   |
| saveDisabled        | `boolean`                     | —          | Disable Save, for a form that is not ready to submit.                                                                                                                                                                                                                                                                                                                             |
| loading             | `boolean`                     | —          | Draws a spinner in place of the form, while its data loads.                                                                                                                                                                                                                                                                                                                       |
| saving              | `boolean`                     | —          | Save shows its spinner and is busy; Cancel and scrolling wait.                                                                                                                                                                                                                                                                                                                    |
| loadingSpinnerColor | `string`                      | —          | The loading spinner's colour, as hex: `ActivityIndicator` takes no OKLCH.                                                                                                                                                                                                                                                                                                         |
| scrollEnabled       | `boolean`                     | —          |                                                                                                                                                                                                                                                                                                                                                                                   |
| children (required) | `React.ReactNode`             | —          |                                                                                                                                                                                                                                                                                                                                                                                   |

Also accepts the props of `FormModalScreenProps`.
<!-- /api:FormModalRoute -->

A toast raised during the save waits until the route has unmounted; it shows at once when
the save fails, and after a second when the route stays open.

```tsx
<FormModalRoute
  title="New class"
  onClose={() => router.back()}
  onSave={async () => {
    await createClass(draft);
    router.back();
    toast({ title: 'Invite link copied', action: { label: 'Share', onPress: share } });
  }}
  dirty={draft.name !== ''}
>
  {fields}
</FormModalRoute>
```

## Charts

Line, bar and donut charts, a sparkline and a progress ring, on their own subpath because
they need the optional peer `react-native-svg`.

```sh
npx expo install react-native-svg
```

```tsx
import {
  BarChart,
  DonutChart,
  LineChart,
  ProgressRing,
  Sparkline,
} from '@thewhileloop/whileui/charts';

const money = (value: number) => `$${Math.round(value).toLocaleString('en-US')}`;

<>
  <LineChart data={netWorth} showLabels formatValue={money} />
  <BarChart
    data={[
      { label: 'Oct', value: 4890 },
      { label: 'Nov', value: 3748 },
    ]}
  />
  <DonutChart segments={spending} formatValue={money}>
    <Text variant="display">{money(total)}</Text>
  </DonutChart>
  <ProgressRing value={0.64} accessibilityLabel="Food budget">
    <Text>64%</Text>
  </ProgressRing>
</>;
```

Each chart animates in once (instantly when motion is reduced). To a screen reader a chart
is one image named by a summary of its data, such as "Line chart, 12 values, highest
$73,328 at Nov, lowest $58,200 at Dec, from $58,200 to $73,328."; `formatValue` sets how
amounts read. `ProgressRing` is a progress bar with its percentage as its value.
`DonutChart` colours its segments in steps from the primary; `useDonutColors(segments)`
returns them for a legend, and a segment's own `color` wins. `seriesPalette(base, count)`
gives the same steps from any colour. A segment of zero or less is neither drawn nor read.
`BarChart` grows a negative value's bar down from zero.

<!-- api:LineChart -->

| Prop               | Type          | Default | Description                                                                                                                               |
| ------------------ | ------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| data (required)    | `ChartData`   | —       | Values in order, or `{ label, value }` pairs; labels name the points for the reader.                                                      |
| area               | `boolean`     | `true`  | A soft fill under the line.                                                                                                               |
| smooth             | `boolean`     | `true`  | A curve through the points rather than straight segments. It never overshoots.                                                            |
| fromZero           | `boolean`     | `false` | Start the scale at zero rather than at the lowest value.                                                                                  |
| showLastPoint      | `boolean`     | `true`  | Mark the last value, where the reader looks first.                                                                                        |
| showLabels         | `boolean`     | `false` | Show the data's labels under the chart, thinned so they never crowd.                                                                      |
| width              | `number`      | —       | Width in points; measured from layout when left out.                                                                                      |
| labelInset         | `number`      | `0`     | Moves the first and last labels in from the edges, in points, for a chart that runs edge to edge while its labels keep the page's margin. |
| height             | `number`      | `160`   | Height of the drawing, in points.                                                                                                         |
| color              | `string`      | —       | The series colour; the theme's primary by default.                                                                                        |
| formatValue        | `FormatValue` | —       | How a value reads in the spoken summary, such as a currency.                                                                              |
| accessibilityLabel | `string`      | —       | Replaces the spoken summary when you have a better one.                                                                                   |
| className          | `string`      | —       |                                                                                                                                           |

Also accepts the props of `ChartBaseProps`.
<!-- /api:LineChart -->

<!-- api:BarChart -->

| Prop               | Type             | Default | Description                                                                                                                                                            |
| ------------------ | ---------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data (required)    | `ChartData`      | —       | Values in order, or `{ label, value }` pairs; labels show under the bars.                                                                                              |
| highlight          | `number \| null` | —       | The bar drawn at full strength; the rest are softened so it stands out. The last bar by default, the one a reader compares the rest with. Pass `null` for all at full. |
| width              | `number`         | —       | Width in points; measured from layout when left out.                                                                                                                   |
| height             | `number`         | `160`   | Height of the drawing, in points.                                                                                                                                      |
| color              | `string`         | —       | The series colour; the theme's primary by default.                                                                                                                     |
| formatValue        | `FormatValue`    | —       | How a value reads in the spoken summary, such as a currency.                                                                                                           |
| accessibilityLabel | `string`         | —       | Replaces the spoken summary when you have a better one.                                                                                                                |
| className          | `string`         | —       |                                                                                                                                                                        |

Also accepts the props of `ChartBaseProps`.
<!-- /api:BarChart -->

<!-- api:DonutChart -->

| Prop                | Type                      | Default | Description                                             |
| ------------------- | ------------------------- | ------- | ------------------------------------------------------- |
| segments (required) | `readonly DonutSegment[]` | —       |                                                         |
| size                | `number`                  | `168`   | Outer diameter, in points.                              |
| thickness           | `number`                  | `18`    | Ring thickness, in points.                              |
| gap                 | `number`                  | `3`     | The space between segments, in points along the ring.   |
| children            | `ReactNode`               | —       | Shown in the hole: usually the total and what it is.    |
| formatValue         | `FormatValue`             | —       |                                                         |
| accessibilityLabel  | `string`                  | —       | Replaces the spoken summary when you have a better one. |
| className           | `string`                  | —       |                                                         |

Also accepts the props of `ViewProps`.
<!-- /api:DonutChart -->

<!-- api:Sparkline -->

| Prop               | Type          | Default | Description                                                                                                                                                                                                      |
| ------------------ | ------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data (required)    | `ChartData`   | —       |                                                                                                                                                                                                                  |
| width              | `number`      | —       | Width in points; measured from layout when left out.                                                                                                                                                             |
| accessibilityLabel | `string`      | —       | Replaces the spoken summary. Pass `""` when the line only decorates figures a screen reader already reads beside it: the sparkline is then hidden from assistive tech rather than announced as an unnamed image. |
| height             | `number`      | `28`    | Height of the drawing, in points.                                                                                                                                                                                |
| color              | `string`      | —       | The series colour; the theme's primary by default.                                                                                                                                                               |
| formatValue        | `FormatValue` | —       | How a value reads in the spoken summary, such as a currency.                                                                                                                                                     |
| className          | `string`      | —       |                                                                                                                                                                                                                  |

Also accepts the props of `ChartBaseProps`.
<!-- /api:Sparkline -->

<!-- api:ProgressRing -->

| Prop               | Type        | Default | Description                                                   |
| ------------------ | ----------- | ------- | ------------------------------------------------------------- |
| value (required)   | `number`    | —       | How far along, from 0 to 1.                                   |
| size               | `number`    | `64`    | Outer diameter, in points.                                    |
| thickness          | `number`    | `7`     | Ring thickness, in points.                                    |
| color              | `string`    | —       | The ring's colour; the theme's primary by default.            |
| children           | `ReactNode` | —       | Shown in the middle: a figure, an icon.                       |
| accessibilityLabel | `string`    | —       | What the ring measures, for the screen reader: "Food budget". |
| className          | `string`    | —       |                                                               |

Also accepts the props of `ViewProps`.
<!-- /api:ProgressRing -->

## SmartImage

```tsx
import { SmartImage } from '@thewhileloop/whileui';

<SmartImage
  source={{ uri: imageUrl }}
  fallbackSource={{ uri: fallbackUrl }}
  alt="Product preview"
  className="h-48 w-full"
/>;
```

<!-- api:SmartImage -->

| Prop              | Type                                               | Default   | Description                                                                                                                                                                                                                                           |
| ----------------- | -------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| className         | `string`                                           | —         |                                                                                                                                                                                                                                                       |
| source (required) | `ImageProps['source']`                             | —         |                                                                                                                                                                                                                                                       |
| alt (required)    | `string`                                           | —         |                                                                                                                                                                                                                                                       |
| skeleton          | `boolean`                                          | `true`    |                                                                                                                                                                                                                                                       |
| skeletonClassName | `string`                                           | —         |                                                                                                                                                                                                                                                       |
| transition        | `number`                                           | `200`     |                                                                                                                                                                                                                                                       |
| onLoad            | `() => void`                                       | —         |                                                                                                                                                                                                                                                       |
| onError           | `() => void`                                       | —         |                                                                                                                                                                                                                                                       |
| fallbackSource    | `ImageProps['source']`                             | —         |                                                                                                                                                                                                                                                       |
| objectPosition    | `ImageProps['contentPosition']`                    | —         | Which part of the picture a crop keeps, as CSS `object-position` takes it: `'right'`, `'top'`, `'70% 40%'` or `{ right: 0, top: '20%' }`. Centre by default.                                                                                          |
| priority          | `'low' \| 'normal' \| 'high'`                      | —         | `'high'` for the picture a screen opens on: it is fetched first and, on the web, at once rather than when it nears the viewport, so the first screen does not wait on it. `'low'` for pictures that can wait. Normal by default, and lazy on the web. |
| radius            | `'none' \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'full'` | `'md'`    |                                                                                                                                                                                                                                                       |
| objectFit         | `'fill' \| 'cover' \| 'contain' \| 'scale-down'`   | `'cover'` |                                                                                                                                                                                                                                                       |

Also accepts the props of `ViewProps`.
<!-- /api:SmartImage -->

A skeleton shows while the image loads. A failed source switches to `fallbackSource`
once; a new `source` starts over from the skeleton.

## DatePickerModal / DatePickerInline / DateRangePickerModal / TimePickerModal

The date pickers come from `@thewhileloop/whileui/datepicker` and need the optional peer
`react-native-calendars`. `TimePickerModal` needs nothing extra and is in the root entry.

The calendar follows the theme through `useCalendarTheme`; pass `theme` with React Native
colour strings to set it yourself. `CalendarTheme` maps to react-native-calendars'
`Theme`, including `arrowColor`, `disabledArrowColor` and the font keys.

- **DatePickerModal**: a trigger (`DatePickerTrigger`) that opens a calendar in a bottom
  sheet.
- **DatePickerInline**: a calendar inside the page.
- **DateRangePickerModal**: picks a start and an end (`DateRangePickerTrigger`).
- **TimePickerModal**: hour and minute wheels (plus AM/PM under a 12-hour `hourCycle`) in
  the same sheet (`TimePickerTrigger`). `value` is always 24-hour `HH:MM`. `minuteStep` is
  rounded to a whole number from 1 to 30, and a `value` between steps opens on the earlier
  one, which Done saves. Each wheel is one adjustable element for assistive technology and
  the keyboard; on the web Up and Right raise it, Down and Left lower it.

Each modal's draft starts from `value` every time it opens; cancel discards it. On the web
focus returns to the trigger when the sheet closes.

```tsx
import { TimePickerModal, TimePickerTrigger } from '@thewhileloop/whileui';
import {
  DatePickerModal,
  DatePickerTrigger,
  DatePickerInline,
  DateRangePickerModal,
  DateRangePickerTrigger,
  type DateRange,
} from '@thewhileloop/whileui/datepicker';

function Booking() {
  const [date, setDate] = useState<string | null>(null);
  const [range, setRange] = useState<DateRange | null>(null);
  const [time, setTime] = useState<string | null>(null); // "HH:MM", 24-hour
  const [open, setOpen] = useState<'date' | 'range' | 'time' | null>(null);
  const openChange = (which: typeof open) => (next: boolean) => setOpen(next ? which : null);

  return (
    <>
      <DatePickerModal
        value={date}
        onValueChange={setDate}
        open={open === 'date'}
        onOpenChange={openChange('date')}
        trigger={<DatePickerTrigger value={date} placeholder="Pick a date" />}
        title="Class date"
      />
      <DatePickerInline value={date} onValueChange={setDate} />
      <DateRangePickerModal
        value={range}
        onValueChange={setRange}
        open={open === 'range'}
        onOpenChange={openChange('range')}
        trigger={<DateRangePickerTrigger value={range} placeholder="Pick the dates" />}
      />
      <TimePickerModal
        value={time}
        onValueChange={setTime}
        open={open === 'time'}
        onOpenChange={openChange('time')}
        minuteStep={5}
        trigger={<TimePickerTrigger value={time} placeholder="Pick a time" />}
      />
    </>
  );
}
```

<!-- api:DatePickerModal -->

| Prop                    | Type                             | Default         | Description                                                                      |
| ----------------------- | -------------------------------- | --------------- | -------------------------------------------------------------------------------- |
| value                   | `string \| null`                 | —               | Controlled: selected date in YYYY-MM-DD                                          |
| onValueChange           | `(date: string \| null) => void` | —               | Controlled: change handler                                                       |
| open (required)         | `boolean`                        | —               | Modal open state                                                                 |
| onOpenChange (required) | `(open: boolean) => void`        | —               | Modal open change handler                                                        |
| minDate                 | `string`                         | —               | Minimum selectable date YYYY-MM-DD                                               |
| maxDate                 | `string`                         | —               | Maximum selectable date YYYY-MM-DD                                               |
| theme                   | `CalendarTheme`                  | —               | Calendar colours to use in place of the theme's, as React Native colour strings. |
| trigger                 | `React.ReactNode`                | —               | Trigger element. If not provided, no trigger is rendered.                        |
| title                   | `string`                         | `'Select date'` | Title shown in modal header                                                      |
| confirmLabel            | `string`                         | `'Done'`        | Button label for confirm                                                         |
| className               | `string`                         | —               |                                                                                  |
| frosted                 | `boolean`                        | —               | Enable the optional frosted overlay.                                             |
| blurIntensity           | `number`                         | —               | Override blur amount directly.                                                   |
| blurTintToken           | `FrostedTintToken`               | —               | Tint token used for frosted mode.                                                |

<!-- /api:DatePickerModal -->

`DateRangePickerModal` takes and reports a `DateRange`, `{ start, end }`, each an ISO date
(`'2025-03-27'`):

<!-- api:DateRangePickerModal -->

| Prop                    | Type                                 | Default               | Description                                                                      |
| ----------------------- | ------------------------------------ | --------------------- | -------------------------------------------------------------------------------- |
| value                   | `DateRange \| null`                  | —                     | Controlled: selected range                                                       |
| onValueChange           | `(range: DateRange \| null) => void` | —                     | Controlled: change handler                                                       |
| open (required)         | `boolean`                            | —                     | Modal open state                                                                 |
| onOpenChange (required) | `(open: boolean) => void`            | —                     | Modal open change handler                                                        |
| minDate                 | `string`                             | —                     | Minimum selectable date YYYY-MM-DD                                               |
| maxDate                 | `string`                             | —                     | Maximum selectable date YYYY-MM-DD                                               |
| theme                   | `CalendarTheme`                      | —                     | Calendar colours to use in place of the theme's, as React Native colour strings. |
| trigger                 | `React.ReactNode`                    | —                     | Trigger element. If not provided, no trigger is rendered.                        |
| title                   | `string`                             | `'Select date range'` | Title shown in modal header                                                      |
| confirmLabel            | `string`                             | `'Done'`              | Button label for confirm                                                         |
| className               | `string`                             | —                     |                                                                                  |
| frosted                 | `boolean`                            | —                     | Enable the optional frosted overlay.                                             |
| blurIntensity           | `number`                             | —                     | Override blur amount directly.                                                   |
| blurTintToken           | `FrostedTintToken`                   | —                     | Tint token used for frosted mode.                                                |

<!-- /api:DateRangePickerModal -->

## ConfirmActionSheet

```tsx
import { ConfirmActionSheet } from '@thewhileloop/whileui';

<ConfirmActionSheet
  open={open}
  onOpenChange={setOpen}
  title="Remove Priya from the studio?"
  description="She loses access to bookings and the Spring glazes board. Her past classes stay."
  confirmLabel="Remove member"
  onConfirm={() => removeMember(id)}
/>;
```

An `onConfirm` (or an action's `onPress`) that returns a promise keeps the sheet open,
its button busy, until it settles; a rejection stays open with the error's message under
the description. A plain function closes the sheet at once. `destructive` is on by
default. See [Choosing a confirmation](#choosing-a-confirmation).

<!-- api:ConfirmActionSheet -->

| Prop                    | Type                          | Default                | Description                                                                             |
| ----------------------- | ----------------------------- | ---------------------- | --------------------------------------------------------------------------------------- |
| open (required)         | `boolean`                     | —                      |                                                                                         |
| onOpenChange (required) | `(open: boolean) => void`     | —                      |                                                                                         |
| title (required)        | `string`                      | —                      |                                                                                         |
| description             | `React.ReactNode`             | —                      | What happens if they go ahead. A string is drawn as muted text; anything else as given. |
| actions                 | `ConfirmActionSheetAction[]`  | —                      |                                                                                         |
| confirmLabel            | `string`                      | `'Confirm'`            |                                                                                         |
| cancelLabel             | `string`                      | `'Cancel'`             |                                                                                         |
| onConfirm               | `() => void \| Promise<void>` | —                      | Returning a promise keeps the sheet open until it settles, as on an action.             |
| onCancel                | `() => void`                  | —                      |                                                                                         |
| destructive             | `boolean`                     | `true`                 |                                                                                         |
| className               | `string`                      | —                      |                                                                                         |
| frosted                 | `boolean`                     | `false`                | Enable the optional frosted overlay.                                                    |
| blurIntensity           | `number`                      | medium preset          | Override blur amount directly.                                                          |
| blurTintToken           | `FrostedTintToken`            | `'surfaceTranslucent'` | Tint token used for frosted mode.                                                       |

Also accepts the props of `ViewProps`.
<!-- /api:ConfirmActionSheet -->

## Sheet

A modal panel that rises from the bottom edge. Its parts are `SheetHeader`,
`SheetContent`, `SheetFooter` and `SheetClose`.

On iOS and Android it follows a pull down: it closes when released past a third of its
height or on a flick, and springs back otherwise. A pull in `SheetContent` scrolls the
content to the top before moving the sheet. The backdrop, Android back and the close
button also close it; the web closes on Escape and a click outside.

```tsx
import {
  Sheet,
  SheetHeader,
  SheetContent,
  SheetFooter,
  SheetClose,
  Button,
  ButtonText,
} from '@thewhileloop/whileui';

<Sheet open={open} onOpenChange={setOpen} maxHeight="half">
  <SheetHeader title="Reminders" description="When we nudge you before a class" />
  <SheetContent>{/* Scrollable body */}</SheetContent>
  <SheetFooter>
    <SheetClose asChild>
      <Button>
        <ButtonText>Save</ButtonText>
      </Button>
    </SheetClose>
  </SheetFooter>
</Sheet>;
```

<!-- api:Sheet -->

| Prop                    | Type                         | Default                | Description                                                                                                                                                                                                                                                    |
| ----------------------- | ---------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| open (required)         | `boolean`                    | —                      |                                                                                                                                                                                                                                                                |
| onOpenChange (required) | `(open: boolean) => void`    | —                      |                                                                                                                                                                                                                                                                |
| children (required)     | `React.ReactNode`            | —                      |                                                                                                                                                                                                                                                                |
| maxHeight               | `'half' \| 'full' \| number` | `'full'`               | The tallest the sheet grows: half the screen, the full screen, or a height in px.                                                                                                                                                                              |
| maxWidth                | `number`                     | —                      | The widest the sheet grows, in px, on the web. Defaults to 360.                                                                                                                                                                                                |
| label                   | `string`                     | —                      | The sheet's accessible name when it has no `SheetHeader` title, such as a sheet led by a picture. A `SheetHeader` title names the sheet itself and wins over this.                                                                                             |
| frosted                 | `boolean`                    | `false`                | Enable the optional frosted overlay.                                                                                                                                                                                                                           |
| blurIntensity           | `number`                     | medium preset          | Override blur amount directly.                                                                                                                                                                                                                                 |
| blurTintToken           | `FrostedTintToken`           | `'surfaceTranslucent'` | Tint token used for frosted mode.                                                                                                                                                                                                                              |
| returnFocus             | `boolean`                    | `false`                | iOS and Android: once the overlay has closed, focus the text field that was focused when it opened, keyboard and all, as after a sheet opened mid-form. The field is released as the overlay opens either way. The web keeps the browser's own focus handling. |

<!-- /api:Sheet -->

`SheetContent` is a `ScrollView` and accepts its props, with
`keyboardShouldPersistTaps="handled"`; your `contentContainerStyle` merges after the
default padding. A drag across the backdrop does not close the sheet; a tap does. A
Select, Popover or Dialog inside the sheet opens above it and closes first.

The keyboard, on iOS and Android:

- The sheet rises with the keyboard, footer included, on the keyboard's own duration.
- Its height stops below the status bar, so the header stays and `SheetContent` scrolls
  the focused field into view.
- A `KeyboardAwareScrollView`, `KeyboardAwareScreen` or `Chat` inside leaves the keyboard
  to the sheet.
- Opening a sheet blurs the field focused behind it, and closing one closes the keyboard.
  A field with `autoFocus` inside takes focus as the sheet opens. A sheet opened mid-form
  passes `returnFocus`.

## Header

```tsx
import { Header, HeaderBackButton } from '@thewhileloop/whileui';

<Header
  title="Settings"
  subtitle="Manage preferences"
  leftAction={<HeaderBackButton onPress={() => router.back()} />}
  rightActions={[
    { key: 'search', icon: <Icon />, onPress: openSearch, accessibilityLabel: 'Search' },
  ]}
/>;
```

`HeaderBackButton` is named "Back" unless it has a `label`, and draws a chevron unless
you pass `icon`.

## PageHeader

The heading at the top of a screen's content, inside the scroll view under the `Header`
app bar.

```tsx
import { PageHeader } from '@thewhileloop/whileui';

<PageHeader
  kicker={studio.name}
  title="Members"
  onBack={() => router.back()}
  mark={<StudioMark studio={studio} />}
  actions={<ShareButton />}
>
  <SegmentedControl wrap="scroll">{tabs}</SegmentedControl>
</PageHeader>;
```

<!-- api:PageHeader -->

| Prop             | Type              | Default | Description                                                                       |
| ---------------- | ----------------- | ------- | --------------------------------------------------------------------------------- |
| title (required) | `string`          | —       | The screen's heading, announced as a header.                                      |
| kicker           | `string`          | —       | A short line above the title naming where this screen sits, such as a group name. |
| description      | `string`          | —       | A line under the title.                                                           |
| mark             | `React.ReactNode` | —       | Leads the title: an avatar or identity mark for the thing this screen is about.   |
| actions          | `React.ReactNode` | —       | Trailing controls, such as an edit or share button.                               |
| onBack           | `() => void`      | —       | Puts a back button first, at the leading edge where both platforms put it.        |
| children         | `React.ReactNode` | —       | Content under the header row, such as tabs or a search field.                     |
| className        | `string`          | —       |                                                                                   |

Also accepts the props of `ViewProps`.
<!-- /api:PageHeader -->

## SplashScreen

```tsx
import { SplashScreen } from '@thewhileloop/whileui';

<SplashScreen
  logo={<StudioLogo />}
  appName="Clayhouse"
  tagline="Book the wheel, not the waitlist"
  variant="scale"
  duration={1500}
  showLoading
  onAnimationComplete={hideSplash}
/>;
```

<!-- api:SplashScreen -->

| Prop                | Type                           | Default   | Description                                     |
| ------------------- | ------------------------------ | --------- | ----------------------------------------------- |
| appName             | `string`                       | —         | App name displayed below logo                   |
| tagline             | `string`                       | —         | Tagline displayed below app name                |
| logo                | `React.ReactNode`              | —         | Logo element (icon, image, or custom component) |
| variant             | `'fade' \| 'scale' \| 'slide'` | `'scale'` | Animation variant                               |
| duration            | `number`                       | `800`     | Animation duration in ms                        |
| onAnimationComplete | `() => void`                   | —         | Callback when animation completes               |
| showLoading         | `boolean`                      | `false`   | Whether to show loading indicator               |
| loadingText         | `string`                       | —         | Loading text                                    |
| className           | `string`                       | —         |                                                 |

Also accepts the props of `ViewProps`.
<!-- /api:SplashScreen -->

## ContentSkeleton

A placeholder in the shape of the content to come; use it in place of a spinner when the
layout is known.

```tsx
import { ContentSkeleton } from '@thewhileloop/whileui';

<ContentSkeleton variant="list" rows={4} />;
```

Use `PageSkeleton` directly to change the padding or add a header.

<!-- api:ContentSkeleton -->

| Prop      | Type                            | Default  | Description                                                                                                                                                              |
| --------- | ------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| variant   | `'list' \| 'card' \| 'generic'` | `'list'` | Layout preset, drawn by `PageSkeleton` with small padding. `list` = a title bar and avatar + lines rows, `card` = a card of text lines, `generic` = a heading and lines. |
| rows      | `number`                        | `4`      | Number of list rows (list variant only). Default 4.                                                                                                                      |
| className | `string`                        | —        |                                                                                                                                                                          |

Also accepts the props of `ViewProps`.
<!-- /api:ContentSkeleton -->

## PageSkeleton

Whole-page loading layouts: `dashboard`, `list`, `settings`, `card` and `generic`.

```tsx
import { PageSkeleton } from '@thewhileloop/whileui';

<>
  <PageSkeleton variant="list" count={5} />
  <PageSkeleton variant="dashboard" headerPlaceholder />
  <PageSkeleton variant="list" header={<Header title="Classes" />} padding="none" />
</>;
```

<!-- api:PageSkeleton -->

| Prop               | Type                                       | Default     | Description                                                         |
| ------------------ | ------------------------------------------ | ----------- | ------------------------------------------------------------------- |
| variant (required) | `PageSkeletonVariant`                      | —           | Layout preset.                                                      |
| count              | `number`                                   | —           | Rows/items for list (default 3) or settings (default 4) variant.    |
| padding            | `PageSkeletonPadding`                      | `'default'` | Container padding.                                                  |
| header             | `ReactNode`                                | —           | Optional header slot rendered above skeleton content.               |
| headerPlaceholder  | `boolean \| PageSkeletonHeaderPlaceholder` | `false`     | Optional placeholder header (when no real header is available yet). |
| className          | `string`                                   | —           |                                                                     |

Also accepts the props of `ViewProps`.
<!-- /api:PageSkeleton -->

## ScreenSkeleton

A whole loading screen, header and content, for a screen that has nothing to show yet.

```tsx
import { ScreenSkeleton } from '@thewhileloop/whileui';

<ScreenSkeleton variant="list" count={5} header={<Header title="Projects" />} />;
```

<!-- api:ScreenSkeleton -->

| Prop              | Type                                       | Default     | Description                            |
| ----------------- | ------------------------------------------ | ----------- | -------------------------------------- |
| variant           | `PageSkeletonVariant`                      | `'generic'` | Skeleton content preset.               |
| count             | `number`                                   | —           | Rows/items for list/settings variants. |
| padding           | `PageSkeletonPadding`                      | `'default'` | Inner content padding.                 |
| header            | `ReactNode`                                | —           | Real header slot.                      |
| headerPlaceholder | `boolean \| PageSkeletonHeaderPlaceholder` | `'default'` | Placeholder header.                    |
| className         | `string`                                   | —           |                                        |

Also accepts the props of `ViewProps`.
<!-- /api:ScreenSkeleton -->

## ErrorBoundary

A React error boundary: it catches an error thrown while rendering its children and shows
`ErrorState` in their place, unless you pass a fallback.

```tsx
import { ErrorBoundary } from '@thewhileloop/whileui';

<ErrorBoundary onError={reportError}>
  <App />
</ErrorBoundary>;
```

<!-- api:ErrorBoundary -->

| Prop                | Type                                                            | Default | Description                                        |
| ------------------- | --------------------------------------------------------------- | ------- | -------------------------------------------------- |
| children (required) | `ReactNode`                                                     | —       |                                                    |
| fallback            | `ReactNode \| ((error: Error, reset: () => void) => ReactNode)` | —       | Custom fallback. If not provided, uses ErrorState. |
| onError             | `(error: Error, errorInfo: ErrorInfo) => void`                  | —       | Called when error is caught.                       |

<!-- /api:ErrorBoundary -->

## HeroScrollView

A screen led by a picture: the content rises over the hero on a sheet with rounded top
corners, and a compact bar with the title takes over once the hero has scrolled away.

```tsx
import { HeroScrollView, Text } from '@thewhileloop/whileui';
import { Image } from 'expo-image';

<HeroScrollView
  hero={<Image source={photo} contentFit="cover" style={{ width: '100%', height: '100%' }} />}
  title="Lisbon & Sintra"
  leading={<BackButton />}
  overlay={
    <Text variant="display" accessibilityRole="header" className="px-5 text-white">
      Lisbon & Sintra
    </Text>
  }
  onCompactChange={(compact) => setStatusBar(compact ? 'dark' : 'light')}
  onScrollDirectionChange={(direction) => setNavMinimised(direction === 'down')}
>
  {content}
</HeroScrollView>;
```

- The compact bar's title is hidden from screen readers, so give the `overlay` the
  heading.
- The hero never takes a touch; put controls in `leading` and `trailing`.

<!-- api:HeroScrollView -->

| Prop                      | Type                                  | Default | Description                                                                                                                                                                                                       |
| ------------------------- | ------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| hero (required)           | `React.ReactNode`                     | —       | The picture, edge to edge under the status bar: usually an image filling its box. It drifts at half the scroll speed and stretches when pulled down; with reduced motion it moves with the page.                  |
| heroHeight                | `number`                              | `0.62`  | The hero's height: a fraction of the window's height, or points.                                                                                                                                                  |
| overlay                   | `React.ReactNode`                     | —       | Laid on the bottom of the hero over a soft gradient, and scrolled with the page: the screen's title, a line under it. Light text reads on the gradient. It pads its own sides, to line up with the content below. |
| scrim                     | `boolean`                             | `true`  | The gradient under `overlay`, in the hero's darkest tone.                                                                                                                                                         |
| title                     | `string`                              | —       | Shown in a bar across the top once the hero has scrolled away, so the reader keeps their place. It repeats the title, so it is hidden from screen readers.                                                        |
| leading                   | `React.ReactNode`                     | —       | Floating controls in the top corners, over the hero and over the bar: back, share.                                                                                                                                |
| trailing                  | `React.ReactNode`                     | —       |                                                                                                                                                                                                                   |
| onCompactChange           | `(compact: boolean) => void`          | —       | Called when the bar appears (`true`) or goes (`false`), to switch the status bar.                                                                                                                                 |
| onScrollDirectionChange   | `(direction: 'up' \| 'down') => void` | —       | Called when the reader changes scroll direction: `down` to read, `up` to look back. For a floating control that shrinks while reading. Called on a change, not every frame.                                       |
| sheetClassName            | `string`                              | —       | Classes for the sheet the content sits on.                                                                                                                                                                        |
| children (required)       | `React.ReactNode`                     | —       |                                                                                                                                                                                                                   |
| className                 | `string`                              | —       |                                                                                                                                                                                                                   |
| contentContainerClassName | `string`                              | —       |                                                                                                                                                                                                                   |

Also accepts the props of `ScrollViewProps`.
<!-- /api:HeroScrollView -->

## PullToRefreshScrollView

A scroll view with pull to refresh, its spinner in the theme's colours.

```tsx
import { PullToRefreshScrollView } from '@thewhileloop/whileui';

<PullToRefreshScrollView refreshing={refreshing} onRefresh={fetchData}>
  {content}
</PullToRefreshScrollView>;
```

<!-- api:PullToRefreshScrollView -->

| Prop                              | Type                          | Default                                | Description                                                                                                                                                                                                                                                                                     |
| --------------------------------- | ----------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| refreshing (required)             | `boolean`                     | —                                      | Whether refresh is in progress.                                                                                                                                                                                                                                                                 |
| onRefresh (required)              | `() => void \| Promise<void>` | —                                      | Called on a pull, or the Refresh accessibility action. The spinner follows `refreshing`, which you control. A rejection is caught; show why it failed yourself.                                                                                                                                 |
| refreshColor                      | `string`                      | —                                      | Override tint/colors. Defaults to theme primary.                                                                                                                                                                                                                                                |
| automaticallyAdjustKeyboardInsets | `boolean`                     | `true, false inside a Sheet or Dialog` | iOS only. Inset the content by whatever the keyboard covers and scroll a focused field above it, so a search box or an inline form in the list stays reachable. Inside a `Sheet` or `Dialog`, which lift themselves above the keyboard, the default is false, as for `KeyboardAwareScrollView`. |
| className                         | `string`                      | —                                      |                                                                                                                                                                                                                                                                                                 |
| contentContainerClassName         | `string`                      | —                                      |                                                                                                                                                                                                                                                                                                 |

Also accepts the props of `ScrollViewProps`.
<!-- /api:PullToRefreshScrollView -->

Do not pass `refreshControl`. A short list can still be pulled. The Refresh accessibility
action is ignored while `refreshing` is true, and your own `accessibilityActions` are
kept.

## EmptyState

```tsx
import { EmptyState } from '@thewhileloop/whileui';

<EmptyState
  icon={<Icon />}
  title="No classes booked"
  description="Book a class and it shows up here."
  action={{ label: 'Browse classes', onPress: browseClasses }}
/>;
```

## LoadingState

```tsx
import { LoadingState } from '@thewhileloop/whileui';

<LoadingState label="Loading activity" />;
```

The in-flow counterpart of `EmptyState` and `ErrorState`. `label` defaults to "Loading".

<!-- api:LoadingState -->

| Prop      | Type                        | Default     | Description                                                                    |
| --------- | --------------------------- | ----------- | ------------------------------------------------------------------------------ |
| label     | `string`                    | —           | Read by assistive technology as the spinner's name; shown under it when given. |
| size      | `'sm' \| 'default' \| 'lg'` | `'default'` |                                                                                |
| className | `string`                    | —           |                                                                                |

Also accepts the props of `ViewProps`.
<!-- /api:LoadingState -->

## ProfileHeader

Copy from [`templates/profile/profile-header.tsx`](../templates/profile/profile-header.tsx), then:

```tsx
import { ProfileHeader } from './templates/profile'; // or your path

<ProfileHeader
  name="Maya Okafor"
  username="mayamakes"
  bio="Wheel-thrown stoneware, mostly blue."
  avatarFallback="MO"
  avatarUrl={member.photoUrl}
  verified
  stats={[
    { label: 'Followers', value: '1.2K' },
    { label: 'Following', value: 234 },
  ]}
  action={{ label: 'Edit profile', onPress: editProfile }}
/>;
```

## AccountCard

Copy from [`templates/profile/account-card.tsx`](../templates/profile/account-card.tsx), then:

```tsx
import { AccountCard } from './templates/profile'; // or your path

<AccountCard
  name="Maya Okafor"
  email="maya@studio.example"
  avatarFallback="MO"
  badge="Owner"
  onPress={() => navigate('Account')}
/>;
```

It takes `Pressable`'s props besides these.

| Prop           | Type              | Description                          |
| -------------- | ----------------- | ------------------------------------ |
| name           | `string`          | The account holder's name (required) |
| email          | `string`          | The address under the name           |
| avatarUrl      | `string`          | The picture's address                |
| avatarFallback | `string`          | Initials while the picture loads     |
| badge          | `string`          | A short role or plan, as `Owner`     |
| rightElement   | `React.ReactNode` | What sits at the trailing edge       |

## SettingsSection / SettingsItem

Copy from [`templates/profile/`](../templates/profile), then:

```tsx
import { SettingsSection, SettingsItem } from './templates/profile'; // or your path

<SettingsSection title="Preferences">
  <SettingsItem
    icon={<Icon />}
    label="Notifications"
    type="toggle"
    toggleValue={enabled}
    onToggle={setEnabled}
  />
  <SettingsItem icon={<Icon />} label="Privacy" value="Public" onPress={openPrivacy} />
  <SettingsItem icon={<Icon />} label="Sign out" type="action" destructive onPress={signOut} />
</SettingsSection>;
```

## ProductCard

```tsx
import { ProductCard } from '@thewhileloop/whileui';

<ProductCard
  title="Speckled stoneware mug"
  price="$38"
  originalPrice="$48"
  badge="-20%"
  rating={4.5}
  reviewCount={128}
  variant="vertical"
  onPress={openProduct}
/>;
```

<!-- api:ProductCard -->

| Prop             | Type                         | Default      | Description                                                                                                                                                                                                                            |
| ---------------- | ---------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| image            | `ImageProps['source']`       | —            | The product's picture: a URL (`{ uri }`) or a bundled image (`require(...)`). Without one the frame stays an empty muted panel.                                                                                                        |
| title (required) | `string`                     | —            |                                                                                                                                                                                                                                        |
| description      | `string`                     | —            |                                                                                                                                                                                                                                        |
| price (required) | `string`                     | —            |                                                                                                                                                                                                                                        |
| originalPrice    | `string`                     | —            |                                                                                                                                                                                                                                        |
| badge            | `string`                     | —            |                                                                                                                                                                                                                                        |
| rating           | `number`                     | —            |                                                                                                                                                                                                                                        |
| reviewCount      | `number`                     | —            |                                                                                                                                                                                                                                        |
| inStock          | `boolean`                    | `true`       |                                                                                                                                                                                                                                        |
| variant          | `'vertical' \| 'horizontal'` | `'vertical'` |                                                                                                                                                                                                                                        |
| loading          | `boolean`                    | `false`      | Show a skeleton placeholder instead of content.                                                                                                                                                                                        |
| className        | `string`                     | —            | Additional classes.                                                                                                                                                                                                                    |
| feedback         | `PressedVariant`             | —            | Semantic press feedback. `none` preserves a plain React Native Pressable.                                                                                                                                                              |
| disabledFeedback | `DisabledVariant`            | —            | Opacity used while the control is unavailable.                                                                                                                                                                                         |
| focusIndicator   | `FocusIndicator`             | `'ring'`     | Web only: the keyboard focus style. `inset` inside a track, `none` when a proxy draws it. No effect on iOS or Android, where the platform draws focus itself.                                                                          |
| agentConfirm     | `string \| boolean`          | —            | What a person must approve before an agent presses this, as a short sentence such as `Delete the project`; `true` uses its label. The bridge's guard sees it, and without a guard the press is refused. No effect on a person's press. |

Also accepts the props of `PressableProps`.
<!-- /api:ProductCard -->

## PricingCard

```tsx
import { PricingCard } from '@thewhileloop/whileui';

<PricingCard
  name="Pro"
  description="For teams"
  price="$29"
  period="/month"
  badge="Popular"
  highlighted
  features={[
    { label: 'Unlimited users', included: true },
    { label: 'Priority support', included: true },
    { label: 'Custom domain', included: false },
  ]}
  onPress={choosePro}
/>;
```

## SubscriptionCard

```tsx
import { SubscriptionCard } from '@thewhileloop/whileui';

<SubscriptionCard
  planName="Pro"
  price="$29"
  period="/month"
  expiresAt="April 18, 2026"
  isActive
  onManage={manageSubscription}
  onUpgrade={upgrade}
/>;
```

<!-- api:SubscriptionCard -->

| Prop                | Type                          | Default         | Description                                                                                                                                       |
| ------------------- | ----------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| planName (required) | `string`                      | —               | Current plan label.                                                                                                                               |
| price (required)    | `string`                      | —               | Plan price.                                                                                                                                       |
| period              | `string`                      | `'/month'`      | Billing period label.                                                                                                                             |
| expiresAt           | `string`                      | —               | Renewal/expiry date text.                                                                                                                         |
| isActive            | `boolean`                     | `true`          | Active/inactive badge state.                                                                                                                      |
| onManage            | `() => void`                  | —               | Manage action.                                                                                                                                    |
| onUpgrade           | `() => void \| Promise<void>` | —               | Upgrade action. A returned promise keeps the button busy until it settles; a rejection leaves it ready to try again. Show why it failed yourself. |
| manageLabel         | `string`                      | `'Manage plan'` |                                                                                                                                                   |
| upgradeLabel        | `string`                      | `'Upgrade'`     |                                                                                                                                                   |
| loading             | `boolean`                     | `false`         | Show a skeleton placeholder instead of content.                                                                                                   |
| className           | `string`                      | —               |                                                                                                                                                   |

Also accepts the props of `ViewProps`.
<!-- /api:SubscriptionCard -->

## FeatureGate

```tsx
import { FeatureGate } from '@thewhileloop/whileui';

<FeatureGate
  title="Advanced export is locked"
  description="Upgrade to unlock 4K export."
  buttonLabel="Upgrade"
  onUpgrade={upgrade}
/>;
```

Pass `children` to show the locked content dimmed behind the upgrade prompt. `onUpgrade`
may return a promise (see [Async handlers](#quick-reference)).

## UsageBar

```tsx
import { UsageBar } from '@thewhileloop/whileui';

<UsageBar label="AI generations" used={8} limit={20} />;
```

<!-- api:UsageBar -->

| Prop             | Type              | Default | Description                     |
| ---------------- | ----------------- | ------- | ------------------------------- |
| label (required) | `string`          | —       | Usage label.                    |
| used (required)  | `number`          | —       | Used amount.                    |
| limit (required) | `number`          | —       | Quota limit.                    |
| variant          | `UsageBarVariant` | —       | Optional explicit visual state. |
| className        | `string`          | —       |                                 |

Also accepts the props of `ViewProps`.
<!-- /api:UsageBar -->

## PlanToggle

```tsx
import { PlanToggle } from '@thewhileloop/whileui';

<PlanToggle
  value={billing}
  monthlyLabel="Monthly"
  annualLabel="Annual"
  annualDiscount="Save 20%"
  onValueChange={setBilling}
/>;
```

A two-segment `SegmentedControl`, read-only without `onValueChange`; other props pass to
it.

## UpgradeBanner

```tsx
import { UpgradeBanner } from '@thewhileloop/whileui';

<UpgradeBanner
  message="Unlock unlimited exports with Pro."
  actionLabel="See plans"
  onAction={openPlans}
  onDismiss={dismissBanner}
/>;
```

## DrawerMenu

```tsx
import { DrawerMenu } from '@thewhileloop/whileui';

<DrawerMenu
  open={open}
  onOpenChange={setOpen}
  sections={[
    {
      title: 'Menu',
      items: [
        { key: 'home', label: 'Home', icon: <Icon /> },
        { key: 'settings', label: 'Settings', icon: <Icon /> },
      ],
    },
  ]}
  value={section}
  onValueChange={setSection}
  header={<StudioMark />}
  footer={<Text variant="muted">Version 2.4</Text>}
/>;
```

<!-- api:DrawerMenu -->

| Prop                    | Type                      | Default                | Description                                                      |
| ----------------------- | ------------------------- | ---------------------- | ---------------------------------------------------------------- |
| open (required)         | `boolean`                 | —                      | Whether the drawer is open.                                      |
| onOpenChange (required) | `(open: boolean) => void` | —                      | Called with `false` when the user dismisses the drawer.          |
| sections (required)     | `DrawerMenuSection[]`     | —                      |                                                                  |
| value                   | `string`                  | —                      | Key of the item to mark as current.                              |
| onValueChange           | `(key: string) => void`   | —                      | Called with the key of the item the user chose.                  |
| header                  | `React.ReactNode`         | —                      |                                                                  |
| footer                  | `React.ReactNode`         | —                      |                                                                  |
| label                   | `string`                  | `'Menu'`               | The drawer's accessible name, announced when it opens.           |
| maxWidth                | `number`                  | —                      | The widest the drawer grows, in px, on the web. Defaults to 360. |
| className               | `string`                  | —                      |                                                                  |
| style                   | `StyleProp<ViewStyle>`    | —                      |                                                                  |
| frosted                 | `boolean`                 | `false`                | Enable the optional frosted overlay.                             |
| blurIntensity           | `number`                  | medium preset          | Override blur amount directly.                                   |
| blurTintToken           | `FrostedTintToken`        | `'surfaceTranslucent'` | Tint token used for frosted mode.                                |

<!-- /api:DrawerMenu -->

Closes from the backdrop, an item, Android back or Escape on web. Keyboard focus stays
inside it while open. The row for `value` is `aria-current="page"` on the web and
selected on iOS and Android.

## More components

The rest of the catalog: what each is for and the props its type declares.

### View

React Native's `View` with `className`; WhileUI's components and examples use it.

```tsx
import { View } from '@thewhileloop/whileui';

<View className="flex-1 bg-background p-4">{children}</View>;
```

<!-- api:View -->

| Prop      | Type     | Default | Description |
| --------- | -------- | ------- | ----------- |
| className | `string` | —       |             |

Also accepts the props of React Native's `ViewProps`.
<!-- /api:View -->

### Stack

A vertical column with a token `gap`; `Row` is its horizontal twin.

```tsx
import { Stack } from '@thewhileloop/whileui';

<Stack gap="sm">{fields}</Stack>;
```

<!-- api:Stack -->

| Prop      | Type                                                                | Default     | Description |
| --------- | ------------------------------------------------------------------- | ----------- | ----------- |
| className | `string`                                                            | —           |             |
| gap       | `'none' \| 'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl' \| '2xl'`           | `'md'`      |             |
| align     | `'start' \| 'center' \| 'end' \| 'stretch' \| 'baseline'`           | `'stretch'` |             |
| justify   | `'start' \| 'center' \| 'end' \| 'between' \| 'around' \| 'evenly'` | `'start'`   |             |

Also accepts the props of `ViewProps`.
<!-- /api:Stack -->

### MotionProvider

Sets the motion policy for what is inside it. `WhileUIProvider` already renders one; use
it directly only without `WhileUIProvider`, or around a preview.

```tsx
import { MotionProvider } from '@thewhileloop/whileui';

<MotionProvider mode="disabled">{preview}</MotionProvider>;
```

<!-- api:MotionProvider -->

| Prop                | Type              | Default    | Description |
| ------------------- | ----------------- | ---------- | ----------- |
| children (required) | `React.ReactNode` | —          |             |
| mode                | `MotionMode`      | `'system'` |             |

<!-- /api:MotionProvider -->

### Textarea

Multi-line text input that grows with its text; inside a `KeyboardAwareScrollView`,
`SheetContent` or `FormModalScreen` its newest line stays above the keyboard.

```tsx
import { Textarea } from '@thewhileloop/whileui';

<Textarea placeholder="Notes for the instructor" value={notes} onChangeText={setNotes} />;
```

<!-- api:Textarea -->

| Prop         | Type                        | Default     | Description |
| ------------ | --------------------------- | ----------- | ----------- |
| aria-invalid | `boolean`                   | —           |             |
| className    | `string`                    | —           |             |
| size         | `'sm' \| 'lg' \| 'default'` | `'default'` |             |

Also accepts the props of `TextInputProps`.
<!-- /api:Textarea -->

### Label

A label for a control outside a `FormField`; inside one, use `FormLabel`.

```tsx
import { Label } from '@thewhileloop/whileui';

<Label>Kiln temperature</Label>;
```

<!-- api:Label -->

| Prop      | Type     | Default | Description |
| --------- | -------- | ------- | ----------- |
| className | `string` | —       |             |

Also accepts the props of `TextProps`.
<!-- /api:Label -->

### Toggle

A button that stays on or off. Text labels inherit `ToggleText` styling. For an icon, pass a function of
`{ pressed, color }`, where `color` matches the text on the current fill.
`ToggleGroupItem` takes the same function.

```tsx
import { Toggle } from '@thewhileloop/whileui';

<Toggle accessibilityLabel="Bold">
  {({ color }) => <Feather name="bold" size={16} color={color} />}
</Toggle>;
```

A sun and moon theme button is a `Toggle` pressed while dark, so it keeps one name and
exposes its state. Drawn plain with `bg-transparent`, colour the icon from the page rather
than the toggle:

```tsx
const { resolvedTheme, setMode } = useThemeBridge({ adapter });
const icons = useIconColors();
const dark = resolvedTheme === 'dark';

<Toggle
  accessibilityLabel="Dark theme"
  pressed={dark}
  onPressedChange={(next) => setMode(next ? 'dark' : 'light')}
  size="icon"
  className="bg-transparent"
>
  <Feather name={dark ? 'sun' : 'moon'} size={20} color={icons.foreground} />
</Toggle>;
```

<!-- api:Toggle -->

| Prop             | Type                                             | Default     | Description                                                                                                                                                                                                                            |
| ---------------- | ------------------------------------------------ | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| pressed          | `boolean`                                        | `false`     |                                                                                                                                                                                                                                        |
| defaultPressed   | `boolean`                                        | `false`     |                                                                                                                                                                                                                                        |
| onPressedChange  | `(pressed: boolean) => void`                     | —           |                                                                                                                                                                                                                                        |
| variant          | `VariantProps<typeof toggleVariants>['variant']` | `'default'` |                                                                                                                                                                                                                                        |
| size             | `VariantProps<typeof toggleVariants>['size']`    | `'default'` | `icon` is square with no padding, for a toggle that is only an icon.                                                                                                                                                                   |
| className        | `string`                                         | —           | Additional classes.                                                                                                                                                                                                                    |
| children         | `ToggleContent`                                  | —           | Content, or a function of `{ pressed, color }` to colour an icon with the toggle.                                                                                                                                                      |
| feedback         | `PressedVariant`                                 | —           | Semantic press feedback. `none` preserves a plain React Native Pressable.                                                                                                                                                              |
| loading          | `boolean`                                        | —           | Loading controls are busy and non-interactive, just like disabled controls.                                                                                                                                                            |
| disabledFeedback | `DisabledVariant`                                | —           | Opacity used while the control is unavailable.                                                                                                                                                                                         |
| focusIndicator   | `FocusIndicator`                                 | `'ring'`    | Web only: the keyboard focus style. `inset` inside a track, `none` when a proxy draws it. No effect on iOS or Android, where the platform draws focus itself.                                                                          |
| agentConfirm     | `string \| boolean`                              | —           | What a person must approve before an agent presses this, as a short sentence such as `Delete the project`; `true` uses its label. The bridge's guard sees it, and without a guard the press is refused. No effect on a person's press. |

Also accepts the props of `PressableProps`.
<!-- /api:Toggle -->

### ToggleGroup

A row of toggle items. `type="single"` is a radio group; `type="multiple"` is a set of
toggle buttons. For choice chips, add `flex-wrap`.

```tsx
import { ToggleGroup, ToggleGroupItem, ToggleGroupItemText } from '@thewhileloop/whileui';

<ToggleGroup
  type="single"
  variant="outline"
  size="sm"
  value={currency}
  onValueChange={(next) => setCurrency(next as string)}
  accessibilityLabel="Currency"
  className="flex-wrap"
>
  {['USD', 'EUR', 'GBP', 'JPY'].map((code) => (
    <ToggleGroupItem key={code} value={code}>
      <ToggleGroupItemText>{code}</ToggleGroupItemText>
    </ToggleGroupItem>
  ))}
</ToggleGroup>;
```

In single mode, pressing the checked item clears the choice and calls `onValueChange`
with `''`. Ignore `''` if the value is required.

<!-- api:ToggleGroup -->

| Prop          | Type                                  | Default     | Description |
| ------------- | ------------------------------------- | ----------- | ----------- |
| type          | `ToggleGroupType`                     | `'single'`  |             |
| defaultValue  | `string \| string[]`                  | —           |             |
| value         | `string \| string[]`                  | —           |             |
| onValueChange | `(value: string \| string[]) => void` | —           |             |
| variant       | `'default' \| 'outline'`              | `'default'` |             |
| size          | `'default' \| 'sm' \| 'lg'`           | `'default'` |             |
| className     | `string`                              | —           |             |

Also accepts the props of `ViewProps`.
<!-- /api:ToggleGroup -->

### Separator

A thin themed line between groups, horizontal or vertical.

```tsx
import { Separator } from '@thewhileloop/whileui';

<Separator className="my-4" />;
```

<!-- api:Separator -->

| Prop        | Type                         | Default        | Description |
| ----------- | ---------------------------- | -------------- | ----------- |
| orientation | `'horizontal' \| 'vertical'` | `'horizontal'` |             |
| className   | `string`                     | —              |             |

Also accepts the props of `ViewProps`.
<!-- /api:Separator -->

### Spinner

React Native's `ActivityIndicator` in the theme's colour. For a section that is loading,
`LoadingState` adds the label and layout.

```tsx
import { Spinner } from '@thewhileloop/whileui';

<Spinner size="sm" />;
```

<!-- api:Spinner -->

| Prop      | Type                        | Default     | Description                                                                                                                       |
| --------- | --------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------- |
| size      | `'sm' \| 'default' \| 'lg'` | `'default'` | The platform indicator's size: `lg` draws the large one, `sm` and `default` the small one, the only two the native indicator has. |
| className | `string`                    | —           |                                                                                                                                   |

Also accepts the props of `ActivityIndicatorProps`.
<!-- /api:Spinner -->

### Skeleton

A placeholder block for content still loading: `pulse` fades its opacity, `shimmer`
sweeps a highlight across it. Size it with classes.

```tsx
import { Skeleton } from '@thewhileloop/whileui';

<Skeleton className="h-4 w-32 rounded-md" />;
```

<!-- api:Skeleton -->

| Prop      | Type                   | Default   | Description |
| --------- | ---------------------- | --------- | ----------- |
| className | `string`               | —         |             |
| variant   | `'pulse' \| 'shimmer'` | `'pulse'` |             |

Also accepts the props of `ViewProps`.
<!-- /api:Skeleton -->

### AspectRatio

Keeps its child at a width-to-height `ratio`, such as a photo's 16:9.

```tsx
import { AspectRatio } from '@thewhileloop/whileui';

<AspectRatio ratio={16 / 9}>
  <SmartImage source={photo} alt="The studio's wheel room" className="h-full w-full" />
</AspectRatio>;
```

<!-- api:AspectRatio -->

| Prop      | Type     | Default | Description |
| --------- | -------- | ------- | ----------- |
| ratio     | `number` | `1`     |             |
| className | `string` | —       |             |

Also accepts the props of `ViewProps`.
<!-- /api:AspectRatio -->

### Collapsible

A section that opens and closes under its trigger, built on `useDisclosure`. Its parts
are `CollapsibleTrigger` and `CollapsibleContent`.

```tsx
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@thewhileloop/whileui';

<Collapsible>
  <CollapsibleTrigger>
    <Text>What the plan includes</Text>
  </CollapsibleTrigger>
  <CollapsibleContent>
    <Text>A shelf, glaze and firing, and a guest pass.</Text>
  </CollapsibleContent>
</Collapsible>;
```

`CollapsibleContent` renders only while open. With `forceMount` it stays mounted, so a
field keeps its state; closed, it takes no touches and leaves the accessibility tree,
layout and Tab order once its fade ends.

<!-- api:Collapsible -->

| Prop         | Type                      | Default | Description |
| ------------ | ------------------------- | ------- | ----------- |
| defaultOpen  | `boolean`                 | `false` |             |
| open         | `boolean`                 | —       |             |
| onOpenChange | `(open: boolean) => void` | —       |             |
| disabled     | `boolean`                 | `false` |             |
| className    | `string`                  | —       |             |

Also accepts the props of `ViewProps`.
<!-- /api:Collapsible -->

### Tooltip

A short label next to its trigger, drawn in the portal host. Its parts are
`TooltipTrigger` and `TooltipContent`.

```tsx
import { Tooltip, TooltipContent, TooltipTrigger } from '@thewhileloop/whileui';

<Tooltip>
  <TooltipTrigger>
    <Text>Cone 6</Text>
  </TooltipTrigger>
  <TooltipContent>
    <Text>About 1,220 °C</Text>
  </TooltipContent>
</Tooltip>;
```

<!-- api:Tooltip -->

| Prop                    | Type                      | Default | Description |
| ----------------------- | ------------------------- | ------- | ----------- |
| onOpenChange            | `(open: boolean) => void` | —       |             |
| delayDuration           | `number`                  | —       |             |
| skipDelayDuration       | `number`                  | —       |             |
| disableHoverableContent | `boolean`                 | —       |             |
| children (required)     | `React.ReactNode`         | —       |             |

<!-- /api:Tooltip -->

### FloatingBottomNav

A raised bottom tab bar that floats over the content, clear of the safe area. Its items
take a `key`, a `label` and an `icon`, as `BottomNav`'s do.

```tsx
import { FloatingBottomNav } from '@thewhileloop/whileui';

<FloatingBottomNav items={tabs} value={tab} onValueChange={setTab} />;
```

<!-- api:FloatingBottomNav -->

| Prop                     | Type                      | Default                | Description                                                            |
| ------------------------ | ------------------------- | ---------------------- | ---------------------------------------------------------------------- |
| aria-label               | `string`                  | —                      | Names the navigation group for assistive technology and agent actions. |
| items (required)         | `FloatingBottomNavItem[]` | —                      |                                                                        |
| value (required)         | `string`                  | —                      | Key of the selected item.                                              |
| onValueChange (required) | `(key: string) => void`   | —                      | Called with the key of the item the user chose.                        |
| className                | `string`                  | —                      |                                                                        |
| frosted                  | `boolean`                 | `false`                | Enable the optional frosted overlay.                                   |
| blurIntensity            | `number`                  | medium preset          | Override blur amount directly.                                         |
| blurTintToken            | `FrostedTintToken`        | `'surfaceTranslucent'` | Tint token used for frosted mode.                                      |

Also accepts the props of `ViewProps`.
<!-- /api:FloatingBottomNav -->

### TabBar

Tabs across the top of a screen, with an indicator under the chosen one; `scrollable`
for more tabs than fit.

```tsx
import { TabBar } from '@thewhileloop/whileui';

<TabBar
  items={[
    { key: 'upcoming', label: 'Upcoming' },
    { key: 'past', label: 'Past' },
  ]}
  value={tab}
  onValueChange={setTab}
/>;
```

<!-- api:TabBar -->

| Prop                     | Type                                  | Default     | Description                                     |
| ------------------------ | ------------------------------------- | ----------- | ----------------------------------------------- |
| items (required)         | `TabBarItem[]`                        | —           |                                                 |
| value (required)         | `string`                              | —           | Key of the selected item.                       |
| onValueChange (required) | `(key: string) => void`               | —           | Called with the key of the item the user chose. |
| variant                  | `'default' \| 'pills' \| 'underline'` | `'default'` |                                                 |
| scrollable               | `boolean`                             | `false`     |                                                 |
| className                | `string`                              | —           |                                                 |

Also accepts the props of `ViewProps`.
<!-- /api:TabBar -->

### FormModalScreen

The screen for a form in a modal: a Cancel · title · Save bar, a scrolling body that keeps
the focused field above the keyboard, and loading and saving states.

```tsx
import { FormModalScreen } from '@thewhileloop/whileui';

<FormModalScreen
  title="New class"
  onClose={() => router.back()}
  onSave={save}
  saveDisabled={!canSave}
  saving={busy}
>
  {fields}
</FormModalScreen>;
```

The title truncates between the buttons. When a save settles with a `FormField` marked
`invalid`, the first such field with a text control is focused, so a screen reader reads
its label and its error. Pass `dirty` while the form holds unsaved input:
Cancel then asks "Discard changes?" before calling `onClose`. A form that is a whole
expo-router route uses [`FormModalRoute`](#expo-router) instead.

<!-- api:FormModalScreen -->

| Prop                | Type                          | Default    | Description                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------- | ----------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| className           | `string`                      | —          |                                                                                                                                                                                                                                                                                                                                                                                   |
| title (required)    | `string`                      | —          |                                                                                                                                                                                                                                                                                                                                                                                   |
| subtitle            | `string`                      | —          |                                                                                                                                                                                                                                                                                                                                                                                   |
| leftSlot            | `React.ReactNode`             | —          | Replaces the Cancel button.                                                                                                                                                                                                                                                                                                                                                       |
| rightSlot           | `React.ReactNode`             | —          | Replaces the Save button.                                                                                                                                                                                                                                                                                                                                                         |
| onClose             | `() => void`                  | —          | Draws a Cancel text button that calls this.                                                                                                                                                                                                                                                                                                                                       |
| closeLabel          | `string`                      | `'Cancel'` |                                                                                                                                                                                                                                                                                                                                                                                   |
| dirty               | `boolean`                     | `false`    | The form holds input that Cancel would throw away: Cancel asks first. Under expo-router, `FormModalRoute` also asks before a swipe down or Back leaves.                                                                                                                                                                                                                           |
| onSave              | `() => void \| Promise<void>` | —          | Draws a primary Save button that calls this. A returned promise holds the form as `saving` does until it settles, so a second tap cannot save twice; a rejection leaves the form as it was, to save again. Show why it failed yourself. When it settles with a `FormField` marked `invalid`, the first such field that takes text is focused, so a screen reader reads its error. |
| saveLabel           | `string`                      | `'Save'`   |                                                                                                                                                                                                                                                                                                                                                                                   |
| saveDisabled        | `boolean`                     | `false`    | Disable Save, for a form that is not ready to submit.                                                                                                                                                                                                                                                                                                                             |
| loading             | `boolean`                     | `false`    | Draws a spinner in place of the form, while its data loads.                                                                                                                                                                                                                                                                                                                       |
| saving              | `boolean`                     | `false`    | Save shows its spinner and is busy; Cancel and scrolling wait.                                                                                                                                                                                                                                                                                                                    |
| loadingSpinnerColor | `string`                      | —          | The loading spinner's colour, as hex: `ActivityIndicator` takes no OKLCH.                                                                                                                                                                                                                                                                                                         |
| scrollEnabled       | `boolean`                     | `true`     |                                                                                                                                                                                                                                                                                                                                                                                   |
| children (required) | `React.ReactNode`             | —          |                                                                                                                                                                                                                                                                                                                                                                                   |

Also accepts the props of `ViewProps`.
<!-- /api:FormModalScreen -->

### ErrorState

What went wrong, a retry, and a way out.

```tsx
import { ErrorState } from '@thewhileloop/whileui';

<ErrorState
  description="Could not load this class."
  onRetry={refetch}
  secondaryAction={{ label: 'Back to classes', onPress: goBack }}
/>;
```

Give a full-screen error a `secondaryAction` that leaves.

<!-- api:ErrorState -->

| Prop            | Type                                      | Default                  | Description                                                                                                                                                                                    |
| --------------- | ----------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| icon            | `React.ReactNode`                         | —                        |                                                                                                                                                                                                |
| title           | `string`                                  | `'Something went wrong'` |                                                                                                                                                                                                |
| description     | `string`                                  | —                        |                                                                                                                                                                                                |
| error           | `Error \| string`                         | —                        |                                                                                                                                                                                                |
| onRetry         | `() => void \| Promise<void>`             | —                        | Draws a "Try again" button that calls this. A returned promise keeps the button busy until it settles; a rejection leaves it ready to retry. Show why it failed yourself.                      |
| retryLabel      | `string`                                  | `'Try again'`            |                                                                                                                                                                                                |
| secondaryAction | `{ label: string; onPress: () => void; }` | —                        | A way out, such as going back, for an error that retrying may not fix: a group that was deleted, an invite that expired. A full-screen error should never leave someone with only "Try again". |
| className       | `string`                                  | —                        |                                                                                                                                                                                                |

Also accepts the props of `ViewProps`.
<!-- /api:ErrorState -->

### LoadingScreen

`LoadingState` filling the screen, for a screen with no data yet.

```tsx
import { LoadingScreen } from '@thewhileloop/whileui';

<LoadingScreen message="Loading your classes" />;
```

<!-- api:LoadingScreen -->

| Prop      | Type                        | Default | Description                                                                    |
| --------- | --------------------------- | ------- | ------------------------------------------------------------------------------ |
| message   | `string`                    | —       | Read by assistive technology as the spinner's name; shown under it when given. |
| className | `string`                    | —       |                                                                                |
| size      | `'sm' \| 'default' \| 'lg'` | —       |                                                                                |

Also accepts the props of `LoadingStateProps`.
<!-- /api:LoadingScreen -->

### MinimalSplash

A `SplashScreen` preset: the logo and name fade in quickly, with no loading indicator.

```tsx
import { MinimalSplash } from '@thewhileloop/whileui';

<MinimalSplash appName="Clayhouse" logo={<StudioLogo />} onAnimationComplete={hideSplash} />;
```

<!-- api:MinimalSplash -->

| Prop                | Type              | Default | Description                                     |
| ------------------- | ----------------- | ------- | ----------------------------------------------- |
| duration            | `number`          | `600`   | Animation duration in ms.                       |
| showLoading         | `boolean`         | `false` | Whether to show loading indicator.              |
| className           | `string`          | —       |                                                 |
| appName             | `string`          | —       | App name displayed below logo                   |
| tagline             | `string`          | —       | Tagline displayed below app name                |
| logo                | `React.ReactNode` | —       | Logo element (icon, image, or custom component) |
| onAnimationComplete | `() => void`      | —       | Callback when animation completes               |
| loadingText         | `string`          | —       | Loading text                                    |

Also accepts the props of `SplashScreenProps`.
<!-- /api:MinimalSplash -->

### BrandedSplash

A `SplashScreen` preset: the logo scales in, with a loading indicator under the name.

```tsx
import { BrandedSplash } from '@thewhileloop/whileui';

<BrandedSplash
  appName="Clayhouse"
  tagline="Book the wheel, not the waitlist"
  logo={<StudioLogo />}
  onAnimationComplete={hideSplash}
/>;
```

<!-- api:BrandedSplash -->

| Prop                | Type              | Default | Description                                     |
| ------------------- | ----------------- | ------- | ----------------------------------------------- |
| duration            | `number`          | `800`   | Animation duration in ms.                       |
| className           | `string`          | —       |                                                 |
| appName             | `string`          | —       | App name displayed below logo                   |
| tagline             | `string`          | —       | Tagline displayed below app name                |
| logo                | `React.ReactNode` | —       | Logo element (icon, image, or custom component) |
| onAnimationComplete | `() => void`      | —       | Callback when animation completes               |
| loadingText         | `string`          | —       | Loading text                                    |

Also accepts the props of `SplashScreenProps`.
<!-- /api:BrandedSplash -->

### ChatMessageBubble

One message in a `Chat`, for a screen that composes its own conversation; its `role`
decides the side and colour.

```tsx
import { ChatMessageBubble } from '@thewhileloop/whileui';

<ChatMessageBubble
  message={{ id: 'm1', role: 'assistant', content: 'The next firing is Thursday.' }}
/>;
```

<!-- api:ChatMessageBubble -->

| Prop               | Type          | Default | Description                                                     |
| ------------------ | ------------- | ------- | --------------------------------------------------------------- |
| message (required) | `ChatMessage` | —       | The message to render; its `role` decides alignment and colour. |
| contentClassName   | `string`      | —       | Classes for the bubble's content wrapper.                       |

<!-- /api:ChatMessageBubble -->

### ChatSuggestions

One row of suggestion chips that scrolls sideways and fades at an end when they do not
fit. `Chat` draws it above the composer.

```tsx
import { ChatSuggestions } from '@thewhileloop/whileui';

<ChatSuggestions
  suggestions={['Find a beginner class', 'When is the next firing?']}
  onSelect={send}
/>;
```

<!-- api:ChatSuggestions -->

| Prop                   | Type                     | Default | Description                                                            |
| ---------------------- | ------------------------ | ------- | ---------------------------------------------------------------------- |
| suggestions (required) | `string[]`               | —       | Each chip's text, which is also what `onSelect` receives.              |
| onSelect (required)    | `(text: string) => void` | —       | Called with a chip's text when it is pressed.                          |
| className              | `string`                 | —       | Classes for the row, which scrolls sideways when the chips do not fit. |

<!-- /api:ChatSuggestions -->

### ListItem

A row with a title, an optional subtitle and icon, and something at the end: text, an
icon or an action. With `onPress` the whole row is one button.

```tsx
import { ListItem } from '@thewhileloop/whileui';

<ListItem
  title="Wheel throwing"
  subtitle="Tuesdays, 6 pm"
  rightText="4 seats"
  onPress={openClass}
/>;
```

<!-- api:ListItem -->

| Prop             | Type                | Default  | Description                                                                                                                                                                                                                            |
| ---------------- | ------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| icon             | `React.ReactNode`   | —        |                                                                                                                                                                                                                                        |
| title (required) | `string`            | —        |                                                                                                                                                                                                                                        |
| subtitle         | `string`            | —        |                                                                                                                                                                                                                                        |
| description      | `string`            | —        |                                                                                                                                                                                                                                        |
| rightIcon        | `React.ReactNode`   | —        |                                                                                                                                                                                                                                        |
| rightText        | `string`            | —        |                                                                                                                                                                                                                                        |
| action           | `React.ReactNode`   | —        | A control at the row's end, such as a `Switch`. Agents find it under the row's title.                                                                                                                                                  |
| showBorder       | `boolean`           | `true`   |                                                                                                                                                                                                                                        |
| compact          | `boolean`           | `false`  |                                                                                                                                                                                                                                        |
| loading          | `boolean`           | `false`  | Show a skeleton placeholder instead of content.                                                                                                                                                                                        |
| className        | `string`            | —        | Additional classes.                                                                                                                                                                                                                    |
| feedback         | `PressedVariant`    | —        | Semantic press feedback. `none` preserves a plain React Native Pressable.                                                                                                                                                              |
| disabledFeedback | `DisabledVariant`   | —        | Opacity used while the control is unavailable.                                                                                                                                                                                         |
| focusIndicator   | `FocusIndicator`    | `'ring'` | Web only: the keyboard focus style. `inset` inside a track, `none` when a proxy draws it. No effect on iOS or Android, where the platform draws focus itself.                                                                          |
| agentConfirm     | `string \| boolean` | —        | What a person must approve before an agent presses this, as a short sentence such as `Delete the project`; `true` uses its label. The bridge's guard sees it, and without a guard the press is refused. No effect on a person's press. |

Also accepts the props of `PressableProps`.
<!-- /api:ListItem -->

### NotificationItem

A notification row: who or what, the message, when, and a dot while unread.

```tsx
import { NotificationItem } from '@thewhileloop/whileui';

<NotificationItem
  avatarFallback="MO"
  title="Maya replied"
  message="The celadon test tiles are out of the kiln."
  time="2m"
  onPress={openThread}
/>;
```

<!-- api:NotificationItem -->

| Prop               | Type                | Default  | Description                                                                                                                                                                                                                            |
| ------------------ | ------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| icon               | `React.ReactNode`   | —        |                                                                                                                                                                                                                                        |
| avatarUrl          | `string`            | —        |                                                                                                                                                                                                                                        |
| avatarFallback     | `string`            | —        |                                                                                                                                                                                                                                        |
| title (required)   | `string`            | —        |                                                                                                                                                                                                                                        |
| message (required) | `string`            | —        |                                                                                                                                                                                                                                        |
| time (required)    | `string`            | —        |                                                                                                                                                                                                                                        |
| read               | `boolean`           | `false`  |                                                                                                                                                                                                                                        |
| showDot            | `boolean`           | `true`   |                                                                                                                                                                                                                                        |
| loading            | `boolean`           | `false`  | Show a skeleton placeholder instead of content.                                                                                                                                                                                        |
| className          | `string`            | —        | Additional classes.                                                                                                                                                                                                                    |
| feedback           | `PressedVariant`    | —        | Semantic press feedback. `none` preserves a plain React Native Pressable.                                                                                                                                                              |
| disabledFeedback   | `DisabledVariant`   | —        | Opacity used while the control is unavailable.                                                                                                                                                                                         |
| focusIndicator     | `FocusIndicator`    | `'ring'` | Web only: the keyboard focus style. `inset` inside a track, `none` when a proxy draws it. No effect on iOS or Android, where the platform draws focus itself.                                                                          |
| agentConfirm       | `string \| boolean` | —        | What a person must approve before an agent presses this, as a short sentence such as `Delete the project`; `true` uses its label. The bridge's guard sees it, and without a guard the press is refused. No effect on a person's press. |

Also accepts the props of `PressableProps`.
<!-- /api:NotificationItem -->

### SectionedList

Rows grouped under a heading wherever the section changes, such as a month. With every
row in one section it draws no heading. Headings are headers. Every item renders, so use
it for a bounded list such as one page of results, and React Native's `SectionList` for an
unbounded one.

```tsx
import { SectionedList, Pagination } from '@thewhileloop/whileui';

<>
  <SectionedList
    items={firings}
    sectionOf={(firing) => monthName(firing.date)}
    keyOf={(firing) => firing.id}
    renderItem={(firing) => <FiringRow firing={firing} />}
  />
  <Pagination page={page} totalPages={pages} totalItems={total} onPageChange={setPage} />
</>;
```

<!-- api:SectionedList -->

| Prop                  | Type                           | Default | Description                                                      |
| --------------------- | ------------------------------ | ------- | ---------------------------------------------------------------- |
| items (required)      | `readonly T[]`                 | —       | In display order; a section starts wherever `sectionOf` changes. |
| sectionOf (required)  | `(item: T) => string`          | —       | The heading an item belongs under, such as its month.            |
| keyOf (required)      | `(item: T) => string`          | —       |                                                                  |
| renderItem (required) | `(item: T) => React.ReactNode` | —       |                                                                  |
| separators            | `boolean`                      | `true`  | Draw a divider between rows in a section.                        |
| className             | `string`                       | —       |                                                                  |

Also accepts the props of `ViewProps`.
<!-- /api:SectionedList -->

### Pagination

"83 total · Previous · Page 2 of 4 · Next" under a paged list. It draws nothing for one
page and announces the new page after a press. `previousLabel` and `nextLabel` rename the
buttons ("Previous page", "Next page").

<!-- api:Pagination -->

| Prop                    | Type                     | Default      | Description                                         |
| ----------------------- | ------------------------ | ------------ | --------------------------------------------------- |
| page (required)         | `number`                 | —            | The current page, from 1.                           |
| totalPages (required)   | `number`                 | —            |                                                     |
| totalItems              | `number`                 | —            | Shown as "83 total" at the leading edge when given. |
| onPageChange (required) | `(page: number) => void` | —            |                                                     |
| previousLabel           | `string`                 | `'Previous'` |                                                     |
| nextLabel               | `string`                 | `'Next'`     |                                                     |
| className               | `string`                 | —            |                                                     |

Also accepts the props of `ViewProps`.
<!-- /api:Pagination -->

### TimelineFeed

Events down a vertical line, in the order you pass them, each with a title, a time and
optional content.

```tsx
import { TimelineFeed } from '@thewhileloop/whileui';

<TimelineFeed
  items={[
    { id: '1', title: 'Glaze firing started', time: '09:00' },
    { id: '2', title: 'Bisque unloaded', time: 'Yesterday' },
  ]}
/>;
```

<!-- api:TimelineFeed -->

| Prop             | Type             | Default | Description |
| ---------------- | ---------------- | ------- | ----------- |
| className        | `string`         | —       |             |
| items (required) | `TimelineItem[]` | —       |             |
| showConnector    | `boolean`        | `true`  |             |

Also accepts the props of `ViewProps`.
<!-- /api:TimelineFeed -->

### CheckoutSummary

The totals before payment: line items, subtotal, shipping, tax, discount and total, with
the checkout button.

```tsx
import { CheckoutSummary } from '@thewhileloop/whileui';

<CheckoutSummary
  items={[{ label: 'Speckled stoneware mug × 2', value: '$76.00' }]}
  subtotal="$76.00"
  shipping="$6.00"
  total="$82.00"
  onCheckout={placeOrder}
/>;
```

<!-- api:CheckoutSummary -->

| Prop                | Type                          | Default      | Description                                                                                                                                                       |
| ------------------- | ----------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| items (required)    | `CheckoutLineItem[]`          | —            |                                                                                                                                                                   |
| subtotal (required) | `string`                      | —            |                                                                                                                                                                   |
| shipping            | `string`                      | —            |                                                                                                                                                                   |
| tax                 | `string`                      | —            |                                                                                                                                                                   |
| discount            | `string`                      | —            |                                                                                                                                                                   |
| total (required)    | `string`                      | —            |                                                                                                                                                                   |
| buttonLabel         | `string`                      | `'Checkout'` |                                                                                                                                                                   |
| onCheckout          | `() => void \| Promise<void>` | —            | Draws the checkout button. A returned promise holds it as `loading` does until it settles; a rejection leaves it ready to try again. Show why it failed yourself. |
| loading             | `boolean`                     | `false`      | The order is processing: the button says so and cannot be pressed.                                                                                                |
| className           | `string`                      | —            |                                                                                                                                                                   |

Also accepts the props of `ViewProps`.
<!-- /api:CheckoutSummary -->

### MetricCard

One figure for a dashboard, with its label and an optional subtitle, progress bar or
segmented bar.

```tsx
import { MetricCard } from '@thewhileloop/whileui';

<MetricCard
  label="Kiln shelf space"
  value="64%"
  subtitle="Thursday's glaze firing"
  progress={0.64}
/>;
```

<!-- api:MetricCard -->

| Prop             | Type                                 | Default     | Description                                     |
| ---------------- | ------------------------------------ | ----------- | ----------------------------------------------- |
| className        | `string`                             | —           |                                                 |
| label (required) | `string`                             | —           |                                                 |
| value (required) | `string \| number`                   | —           |                                                 |
| subtitle         | `string`                             | —           |                                                 |
| progress         | `number`                             | —           |                                                 |
| segments         | `{ value: number; color: string }[]` | —           |                                                 |
| icon             | `React.ReactNode`                    | —           |                                                 |
| loading          | `boolean`                            | `false`     | Show a skeleton placeholder instead of content. |
| variant          | `'default' \| 'outlined'`            | `'default'` |                                                 |

Also accepts the props of `ViewProps`.
<!-- /api:MetricCard -->

## License

MIT — [Source](https://github.com/whileloophq/whileui)
