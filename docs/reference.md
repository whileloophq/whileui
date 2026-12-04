# WhileUI reference

Every component and block with its API, plus setup, theming and layout details. The
component list is in [components.md](components.md). The API tables are generated from the
props types, so they match the installed version.

## Installation

In an Expo app on SDK 58:

```bash
npx @thewhileloop/whileui init --brand '#0f766e'
```

`init` installs WhileUI and its peers at the versions your SDK expects, writes
`metro.config.js`, adds the imports below to your `global.css` (or creates one) and
generates a light and dark theme around your brand colour. It never changes or removes
anything already in a file. It ends by checking the app and naming what is left, which is
usually the two lines your root component needs (step 3 below).

`npx @thewhileloop/whileui doctor` runs the same check on any app and exits non-zero on a
problem. It catches each setup mistake that otherwise fails without an error: a missing
peer, a Metro config without `withWhileUIMetro`, a stylesheet that never imports WhileUI's
classes, a theme missing tokens, a stylesheet nothing imports, and no `PortalHost`.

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

> `withWhileUIMetro` calls Uniwind's `withUniwindConfig(config, options)` for you — same
> options, config first, `cssEntryFile` a relative path — and keeps `expo-asset`,
> `expo-font` and `@expo/vector-icons` on the real `react-native`. Without that, Uniwind's
> import rewrite leaves every icon glyph silently missing on iOS and Android while web
> renders fine. Pass `exemptFromUniwindRewrite: ['pkg']` for any other package that
> imports a `react-native` export Uniwind's wrapper lacks. It must be the outermost wrapper.

2. **global.css** at app root, imported from `App.tsx`:

```css
@import 'tailwindcss';
@import 'uniwind';
/* Points Tailwind at WhileUI's components. Tailwind does not look in node_modules, so
   without it every component renders unstyled. */
@import '@thewhileloop/whileui/whileui.css';
/* Your theme: generate it rather than writing tokens by hand: see Theming. */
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
draw in, toasts with their container, and the motion policy, which follows the system's
reduce-motion setting. Inside a Dialog, Sheet, menu or picker, those parts use that
overlay's own layer automatically, and Android back or Escape closes the innermost layer
first. Pass `fonts` for your font families, and `portalHost` only to target a host you
placed yourself, such as in a modal screen your navigator presents.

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

Caps content width and centres it. Without a cap, a phone-first layout stretches to the
viewport: right at 390px, wrong at 1600px, where lines grow too long to read and related
controls drift apart.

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

On phones every size is wider than the screen, so on iOS and Android it renders as a
full-width `View`.

For a scroll view, put the column on the content container so the scrollbar stays at
the window edge:

```tsx
<ScrollView contentContainerClassName="w-full max-w-5xl self-center" />
```

## Full-screen composition

Standard pattern: `AppShell` with `header`, scrollable `children`, and `bottomNav`.

```tsx
import { AppShell, Header, BottomNav, ScrollView } from '@thewhileloop/whileui';

<AppShell
  header={<Header title="Home" rightActions={headerActions} />}
  bottomNav={<BottomNav items={tabs} value={tab} onValueChange={setTab} />}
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

Ask once, in proportion to what is lost, and the same way everywhere in the app:

- **A write the person sees and can correct** (add, edit, archive): no confirmation. Say it
  happened with a toast.
- **A reversal or a removal** (void, remove a member, undo an import, discard changes):
  `ConfirmActionSheet`, its description saying what changes for whom ("Priya loses access
  to the Spring glazes board"). Give it an async `onConfirm`: the sheet waits, and a
  failure stays on screen instead of closing as if it worked.
- **An assertion the person must check** (mark an invoice as paid): no second step. The
  action's own button states it in full, "Mark invoice 1042 (£240.00) as paid", and takes
  `agentConfirm`, so an agent waits for a person.
- **A decision that needs reading** (more than a line, or more than two ways out):
  `AlertDialog`.

An inline "Are you sure?" row is none of these: each screen draws its own, and none waits
for the request. A form's open state on a tab's first screen belongs in a modal route or a
`Sheet`, not in that screen's state: the screen stays mounted when the tab is left, so the
form is still open when the person comes back.

### Component-level loading

Many blocks take a `loading` prop that renders a skeleton in the block's own shape, so no
separate skeleton component is needed. The other required props still need values;
they are not drawn while loading.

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
  [`apps/showcase/catalog/templates/auth/`](../apps/showcase/catalog/templates/auth).
- **Root:** Wrap the app in `<WhileUIProvider>`, which renders the `PortalHost` that
  Select, Popover, Tooltip and HoverCard draw in, the motion policy and toasts. Inside any
  WhileUI overlay they render into that overlay's layer without configuration.
- **Motion:** use `useMotionPolicy()` for semantic durations, the responsive spring and
  reduced-motion behaviour.
- **Metro:** `withWhileUIMetro(config, { cssEntryFile: './global.css' })` from
  `@thewhileloop/whileui/metro` — wraps Uniwind and keeps icon fonts loading on device.
  `global.css` at app root, imported in `App.tsx`, with
  `@import '@thewhileloop/whileui/whileui.css';` after Tailwind and Uniwind or every
  component renders unstyled. `npx @thewhileloop/whileui doctor` checks the setup.
- **States:** `LoadingState`, `EmptyState` and `ErrorState` share one shape; `ErrorState`
  takes `onRetry`, and `secondaryAction` for a way out when retrying may not help.
  `Text variant="eyebrow"` is the muted section label above a title.
- **Reference:** block props are in each block's API section below and in the package's
  type declarations. Copy-paste templates (auth, profile) are in
  [`apps/showcase/catalog/templates`](../apps/showcase/catalog/templates); flows are in
  [Flow patterns](#flow-patterns).

### Composition grammar

- **These are defaults for a screen with no design to match.** Given a reference (a
  mockup, a screenshot, a design file), match its sizes, shapes, spacing, type and layout,
  and use the rules below only where it is silent.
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
- Import Markdown and code rendering from their optional subpaths. Do not make the root
  package pay for content rendering when the screen does not use it.

## Bundle size

Metro bundles every module an import reaches, used or not, unless tree shaking is on. An
app that imports from the root entry therefore carries all of WhileUI by default. Two ways
to carry only what you use:

- **Expo's tree shaking** (SDK 52 and later, experimental): set
  `EXPO_UNSTABLE_TREE_SHAKING=1` and `EXPO_UNSTABLE_METRO_OPTIMIZE_GRAPH=1` for
  production exports; SDK 54 and later need no Metro change. WhileUI ships ES modules and
  declares `"sideEffects": false`, so unused components drop out with no change to your
  imports. It is experimental, so test the production build on a device before you ship
  with it.
- **Per-component imports**: `@thewhileloop/whileui/components/button` reaches only the
  modules a button needs. Blocks have the same form (`@thewhileloop/whileui/blocks/layout`).
  Hooks and providers come from the root entry.

Both can be mixed: every path leads to the same files, so nothing loads twice. Measure an
app's own bundle with `EXPO_ATLAS=true npx expo export`, then `npx expo-atlas
.expo/atlas.jsonl`.

## Theme reads on the web

Components read their colours and sizes from the theme's CSS variables through Uniwind's
`useCSSVariable`, each component once per render. On the web, Uniwind 1.14 answers every
read with a computed-style lookup, and it checks every variable of a themed section on
each one, so a screen that re-renders many components at once can drop frames on a slow
phone: a slider that restyles a page of cards, for example.

WhileUI ships an optional patch for `uniwind@1.14.0` that keeps each section's reads until
something that can change them happens: a theme, colour scheme or direction change, a
stylesheet loading, `Uniwind.updateCSSVariables`, or a media query switching. On a page of
cards restyled by a slider it cut the computed-style reads per step from about 16,000 to
300, and the worst stall on a laptop slowed to a quarter of its speed from as much as
500 ms to under 170 ms. It changes nothing on iOS or Android.

To use it with Bun, pin Uniwind exactly and copy the file from the installed package:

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

Then run `bun install`. The file is a plain diff, which other package managers' patch
support also reads, but only Bun is tested. The patch is temporary: when a Uniwind release
keeps these reads itself, WhileUI will require that release and drop the patch, and so
should your app.

## Vite and React Native Web

Use the WhileUI Vite compatibility helper in any Vite app. It:

- maps `react-native` to React Native Web;
- picks WhileUI's `.web` platform files before their native base;
- transforms the dependencies that publish raw JSX, which Vite otherwise refuses to parse;
- defines `__DEV__` and `global`, which React Native libraries read as they load;
- for `./charts`, hands react-native-svg React Native Web's asset registry.

1. Install Vite + RN web basics:

```bash
bun add react-dom react-native-web
bun add -d vite @vitejs/plugin-react
```

2. `vite.config.ts`:

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { withWhileUIViteCompat } from '@thewhileloop/whileui/vite';

export default defineConfig(withWhileUIViteCompat({ plugins: [react()] }));
```

It merges into the config you pass: plugins, aliases, extensions, prebundled packages and
`build.commonjsOptions.ignore` add up (an id either side names is ignored), and any
other key you set wins, `optimizeDeps.esbuildOptions.jsx` included. The one exception is
`build.commonjsOptions.transformMixedEsModules`, which stays `true`: react-native-svg,
behind the charts, mixes `require` and `import` in one file.

3. Render the app inside `SafeAreaProvider` (from `react-native-safe-area-context`) and
   `WhileUIProvider`, as on native: toasts, sheets and docked bars read the insets, and
   Select, Popover, Tooltip and HoverCard draw in its portal host.

Troubleshooting:

| Symptom                                                  | Likely cause                                              | Fix                                                                                                 |
| -------------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `Unexpected token <` from `@rn-primitives/*/dist/*.mjs`  | rn-primitives ships raw JSX in dist for some packages     | Use `withWhileUIViteCompat(...)` in `vite.config.ts`                                                |
| `className` rejected on RN primitives in consumer TS app | RN `className` augmentation not loaded from package entry | Import components from `@thewhileloop/whileui` (or side-effect import the package entry before use) |
| Theme token resolves differently on native/web           | Missing `--app-color-*` fallback for non-RN-native values | Add `--app-color-*` fallbacks in `global.css` for any `oklch(...)` token used by native APIs        |

## Theming

A theme is a set of CSS variables in `global.css`, in OKLCH, with a `light` and a `dark`
variant. Every component reads the same contract. Generate the CSS with
`themePresetToCss`, which writes every token: a hand-written block that leaves a token
out falls back to an unstyled value at runtime, with no build error. You choose only the
25 base colours, or three seeds; `createThemePreset` and `themeFromSeeds` derive the rest.

### Generate a theme

From the command line, around one brand colour, with any contrast failures listed:

```bash
npx @thewhileloop/whileui theme --brand '#0f766e' --out theme.css
```

In code, for more control:

`themeFromSeeds` builds a complete light and dark theme from three colours, and
`themePresetToCss` writes every token, including the hex fallbacks React Native APIs need,
ready to paste into `global.css`:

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

Seeds are kept as given; the colours it derives (muted text, text on each fill, status
colours) are tuned to WCAG AA. `checkThemeContrast` checks any palette, hand-written ones
included: every text pairing at 4.5:1 and the focus ring at 3:1. It measures each colour
as the screen draws it, clipped to sRGB, so a vivid `oklch()` outside the gamut is judged
by the colour that shows. `ratio` is rounded to two places for reading; `pass` compares the
exact ratio, so 4.496:1 fails 4.5. A failing seed is
reported, never changed, because a brand colour is a brand decision. The built-in presets,
`WHILEUI_PRESET_SOFT` and `WHILEUI_PRESET_ATELIER`, go through `themePresetToCss` the same
way.

A design with a light look only: call `Uniwind.setTheme('light')` once at startup.
Otherwise a device in dark mode switches WhileUI's surfaces to the dark tokens while the
colours you set yourself stay light.

Switch at runtime with `Uniwind.setTheme('dark')` (or `'light'`, `'system'`), or let
`useThemeBridge` hold the choice. It returns the chosen `mode`, the `resolvedTheme` on
screen, `setMode`, `toggleTheme` and `cycleMode`. A sun/moon button calls `toggleTheme`,
which always flips what is on screen; `cycleMode` steps light → dark → system and suits
a control that shows all three, because a step into `system` that resolves to the
current theme looks like a dead tap. Pass an `adapter` to keep the choice across launches:

```tsx
const { resolvedTheme, toggleTheme } = useThemeBridge({
  adapter: {
    loadThemeMode: () => storage.getItem('theme') as ThemeMode | null,
    saveThemeMode: (mode) => storage.setItem('theme', mode),
  },
});
```

If `loadThemeMode` fails, the bridge starts in `initialMode`; if `saveThemeMode` fails, the
mode on screen stands and the failure is not thrown at the app.

A named extra theme is registered with `extraThemes: ['name']` in `metro.config.js` and
defined with `@variant name`. An app whose looks are named themes (`paper-light`,
`paper-dark`) passes them, and the bridge shows the one for the chosen scheme, following
the device in `system`:

```tsx
<ThemeBridge mode={mode} themes={{ light: `${look}-light`, dark: `${look}-dark` }} />
```

`themePresetsToCss` writes those looks into one file. Each preset becomes `<name>-light`
and `<name>-dark` with its colours, visual tokens and utility radii, and the default (the
first, or `default`) also fills the built-in `light` and `dark`, so the app opens in it.
List every name in `extraThemes`:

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
spacing size from the preset, so classes in your own markup match the components:
`rounded-md` is the preset's medium radius, and `h-control-sm`, `h-control` and
`h-control-lg` (or `min-h-*`) are its control heights. Without them `rounded-md` is
Tailwind's fixed 6px, whatever the preset says. A `darkVisual` radius or control height
moves these in dark mode too, in both `themePresetToCss` and `themePresetsToCss`. To keep
a different class scale, define those variables after importing the generated file.

The literal form asks for all 52 colours per scheme, including every active variant, soft
variant, overlay, surface, interaction state and shadow. Those are exactly what
`deriveThemeColors` computes, so hand-writing them produces a second derivation that
drifts from the library's. Override a derived value by assigning to the result.

`WHILEUI_PRESET_SOFT` is the airy default. `WHILEUI_PRESET_ATELIER` is the stronger
product preset: tighter geometry, opaque surfaces, firmer borders, real shadows, and no
blur.

### Tokens without a renderer

`@thewhileloop/whileui/core` is everything that needs no renderer. It imports no React,
React Native or Uniwind, so a theme script, a test or another renderer can use it. It runs
anywhere JavaScript does once bundled, and under Bun as built; plain Node cannot load it,
because its module loader wants file extensions the build does not write. It holds:

- the theme and visual contracts, the presets, `themeFromSeeds` and the colour maths;
- `lightOnEdge(angle, edge)` and `shadowOffset(angle, distance)`, the maths behind
  `--ui-light-angle`, for art of your own that should agree with the shadows and lit edges;
- `deriveThemeColors(base, scheme)`, which takes the 25 base colours an app defines and
  returns all 52 with the default presets' ratios. `useThemeColors()` uses it too, so a
  missing `--color-primary-soft` derives from the app's own primary;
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

One light falls on the whole interface: `--ui-light-angle` says where it comes from, 0
above and 90 from the right. Every shadow falls away from it, and a frosted surface lights
each edge as directly as that edge faces it, so the default lights only the top.

For a frosted look across a whole theme, make `surface-elevated`, `surface-border` and
`surface-highlight` translucent, in your light and dark variants or in a separate theme.
The tuning tokens:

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

`colorWithOpacity(color, opacity)` returns a theme colour at an opacity as `rgba()`, for a
gradient that fades into the page or a tint over a photo. It reads any colour the theme
holds, `oklch` included, and returns a value it cannot parse unchanged.

```tsx
const colors = useThemeColors();
const scrim = [colorWithOpacity(colors.background, 0), colors.background];
```

Input, Textarea, NumericInput and SmartInput pick theme colours when you omit
`placeholderTextColor`, and Spinner, LoadingState and LoadingScreen when you omit the
spinner's `color`.

### Interaction and motion

Press opacity, disabled opacity, motion durations, the responsive spring, and the drawer
open and close durations are package constants on `INTERACTION_TOKENS`. They are not CSS
variables, so a theme does not change them.

Build a custom control on `Pressable`, whose `feedback` and `disabledFeedback` apply
those opacities. To read the values yourself, use `useInteractionTokens()`.

`WhileUIProvider` sets the motion policy through its `motion` prop (`'system'` by
default). It renders `MotionProvider` itself, so do not wrap the app in both.

- `system` follows the device's reduced-motion setting while the app runs.
- `reduced` keeps non-spatial feedback and asks Reanimated to skip motion.
- `disabled` also resolves semantic durations to zero, for animation-free tests and
  previews.

Without either provider, `useMotionPolicy` reports the durations and spring from
`INTERACTION_TOKENS` and the reduced-motion setting as it was when the app started, which
is what Reanimated reads.

```tsx
import { WhileUIProvider, useMotionPolicy } from '@thewhileloop/whileui';

<WhileUIProvider motion="system">{/* application */}</WhileUIProvider>;

function Bounce() {
  const motion = useMotionPolicy();
  // motion.durations.normal, motion.springs.responsive
}
```

## Focus rings

Every interactive component draws a themed focus ring on web. It uses `:focus-visible`,
so it appears for keyboard users and not after a mouse click, and it is driven by the
`--color-ring` token — restyle it with your theme, not with component overrides.

Your own controls get the same ring by rendering through WhileUI's `Pressable`, which
adds it whenever the control has a press handler (`focusIndicator="inset"` inside a
track). The classes below stay exported for the rare control that cannot be a
`Pressable`, such as one built on a third-party primitive.

| Export           | Use for                                                                         |
| ---------------- | ------------------------------------------------------------------------------- |
| `focusRing`      | Standalone controls — buttons, inputs, cards, nav items                         |
| `focusRingInset` | Controls flush inside a track, where an offset ring would clip (segments, tabs) |

Keyboard behaviour follows the WAI-ARIA patterns. A radio group, `SegmentedControl`,
single-choice `ToggleGroup` and tab list are one Tab stop with the arrow keys moving
inside; Space toggles a checkbox, switch or toggle and selects a radio or tab; Enter
presses a button. A `Pressable` with the `checkbox`, `switch`, `radio` or `tab` role
answers Space by itself.

Do not use a bare `outline-none`. It removes the browser's indicator and leaves keyboard
users with nothing, which fails WCAG 2.4.7. `focusRing` removes the default and
supplies a themed replacement in the same class. The one exemption is a visually hidden
input, where a visible proxy shows the focus instead — `OTPInput` does this with its
blinking cursor.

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
React Native's `Pressable`. It decides from its handlers whether it is a control:

- With `onPress`, `onLongPress`, `onPressIn` or `onPressOut` it is a `button` unless you
  pass another role. On web it is also a Tab stop with a focus ring, and at least 24px,
  since `hitSlop` does nothing there.
- Without a handler it is plain content: no role, no feedback and no Tab stop.

Express state with `aria-checked`, `aria-selected` or `aria-expanded`; React Native maps
them to native accessibility state and React Native Web emits them as written.

It preserves React Native's event, ref, accessibility and function-style `style`
contracts. Feedback changes opacity without changing layout. Native press state comes
directly from React Native; web adds a motion-policy-aware opacity transition.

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

A row of tabs or toolbar buttons is one Tab stop on web, and the arrow keys move inside
it. A design whose group no WhileUI component draws, such as an icon-only tab bar, gets
that from `useRovingFocus` on the container and `rovingTabIndex` on each item. The arrows
move focus; the item's press selects. For one choice among several, use `ToggleGroup
type="single"` or `RadioGroup` instead: they select on the arrow keys too, as the radio
pattern asks, and take classes for any shape.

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

Native has no Tab key and screen readers move by swipe, so both do nothing there.

## useMultiSelection

Experimental behaviour for custom multi-select controls. Use it when you own the layout,
such as a card picker or a row of filter chips. Pass every choice as `items`, then spread
`getItemProps(id)` onto each WhileUI `Pressable`: it supplies the checkbox role, checked
state, disabled state and activation. Each item is named by its own words, so a
description beside the label is heard too. Use `selected` to render a summary or apply
filters. Your layout supplies a visible checked state and a touch target of at least 48dp
for each item.

```tsx
import { cn, Pressable, Text, useMultiSelection, View } from '@thewhileloop/whileui';

const TOPICS = [
  { id: 'local', label: 'Local events' },
  { id: 'studio', label: 'Studio stories' },
  { id: 'offers', label: 'Member offers', disabled: true },
];

function Topics() {
  const { getItemProps } = useMultiSelection({
    items: TOPICS,
    label: 'Digest topics',
    defaultValue: ['local'],
  });
  return (
    <View className="flex-row flex-wrap gap-2">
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

Each item is independently focusable. Keep the same ID when an item moves or its label
changes. For externally managed selection, pass `value` with `onValueChange`. Filtering
or disabling an item does not clear its selection. List items that are not on screen yet,
such as the cards inside a closed sheet, so an agent can still read and choose them.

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

Experimental behaviour for a custom one-of-many control: plan cards, a segmented picker
drawn your way, or a tab bar. Spread `getGroupProps()` on the container and
`getItemProps(id)` on each WhileUI `Pressable`. With `role: 'radio'` (the default) the
items are radios in a radio group; with `role: 'tab'` they are tabs in a tab list. Either
way the group is one Tab stop on the web, the arrow keys move between items, and the
chosen item carries its state. `TabBar`, `BottomNav` and `FloatingBottomNav` are built on
it.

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

| Prop             | Type                             | Default        | Description                                                                                                                                                                                                                             |
| ---------------- | -------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| items (required) | `readonly SingleSelectionItem[]` | —              | Every item the user can choose from.                                                                                                                                                                                                    |
| role             | `'radio' \| 'tab'`               | `'radio'`      | `radio` for a choice among options, `tab` for switching between views: the roles a screen reader announces, and the state each carries (`checked`, `selected`).                                                                         |
| orientation      | `'horizontal' \| 'vertical'`     | `'horizontal'` | Which arrow keys move between items on the web.                                                                                                                                                                                         |
| label            | `string`                         | —              | Names the group for screen readers and for agents.                                                                                                                                                                                      |
| value            | `string`                         | —              | The chosen ID, supplied by the caller. Omit for uncontrolled selection.                                                                                                                                                                 |
| defaultValue     | `string`                         | —              | The chosen ID at first, in uncontrolled mode.                                                                                                                                                                                           |
| onValueChange    | `(value: string) => void`        | —              | Called with the ID a press or an agent chose.                                                                                                                                                                                           |
| reselect         | `boolean`                        | `false`        | A press on the chosen item is an action of its own, as on a navigation bar, where it returns the tab's stack to the top. An agent's `select` of it then calls `onValueChange` as the press does, instead of being refused as unchanged. |

<!-- /api:UseSingleSelection -->

## useToggle

Experimental on/off behaviour for a custom checkbox, switch or toggle button. Spread
`getToggleProps()` on a WhileUI `Pressable` and draw the state from `checked`. `role`
picks what a screen reader hears: `checkbox` (the default), `switch`, or `button` for a
toggle button, which is pressed on the web and selected on native. `label` names it for
agents; its accessible name still comes from its words, so a description beside the
label is still read. `Checkbox`, `Switch` and `Toggle` are built on it.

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

Experimental show/hide behaviour for a custom disclosure, such as a "What the plan
includes" row. Spread `getTriggerProps()` on a WhileUI `Pressable`, which then says
whether its content is expanded, and render the content while `open`. `Collapsible` is
built on it.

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

Experimental. A press that steps once, and keeps stepping while held, faster after about
a second, as the plus and minus of a phone's stepper do. Spread the result on a WhileUI
`Pressable`. Each repeat calls the latest `onStep`, so it reads the value the last step
rendered. Pass `disabled` at a bound: the hold stops there, since a control disabled
mid-press may never hear the press end. A screen reader or a keyboard presses once per
step. `NumericInput`'s steppers are built on it.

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

## Writing a behaviour

Experimental. When no hook fits (a slider, a rating, a reorderable list), write the
behaviour the way the four hooks are written, so the control works for touch, keyboard,
screen readers and agents from its first day:

1. **Reuse first.** A press, an on/off, one of many, several of many and show/hide are
   `Pressable`, `useToggle`, `useSingleSelection`, `useMultiSelection` and
   `useDisclosure`. Compose them before writing a new one.
2. **State.** `value` / `onValueChange`, with a `defaultValue` for uncontrolled use, as
   every WhileUI control names them.
3. **Props, not pixels.** Return the props a control needs (role, `aria-*` state, name,
   disabled, activation) for the caller to spread on WhileUI's `Pressable` or a `View`.
   The caller draws everything.
4. **`useAgentControl`.** Give it a `kind`, the `label` a screen reader says, a `read()`
   of what a person can see, and `actions` that state the result wanted (`set(4)`, not
   "up one"). Throw to refuse, saying what the control takes. It already keeps to the
   overlay a person can reach, honours `AgentHidden` and the bridge's guard, finds the
   control by label and waits for each step to render.
5. **A test.** Drive it with `agentAct` from `@thewhileloop/whileui/agent` outside React's
   `act()`, as the bridge runs, and assert what the screen shows.

Call a behaviour hook in the component that draws its control. A hook registers with
agents when it runs, so one called at the top of a screen, above a condition that hides
its control, offers agents a control nobody can see. Move the hook and its control into
one small component and render that component under the condition.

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

Experimental. `@thewhileloop/whileui/agent` lets an agent read and operate a screen by
calling the actions WhileUI's controls declare, instead of tapping through it. Install it
in development, before the first render:

```tsx
import { installAgentBridge } from '@thewhileloop/whileui/agent';

if (__DEV__) installAgentBridge();
```

Every control in the library registers itself, with no change at the call site, once agents
are turned on. `installAgentBridge` turns them on; an app whose own assistant drives its
screens in a release build calls `enableAgentControls()` instead, also before the first
render, since a control that mounted earlier is not registered. Until one of them runs, no
control registers, so an app that never uses agents keeps no registry of its screens.

| Kind                                                                     | Registered by                                                                                                  | Actions                           | State                                             |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | --------------------------------- | ------------------------------------------------- |
| `button`, `link`, `menuitem`                                             | Every `Pressable` with an `onPress`: `Button`, menu items, rows, cards                                         | `press()`                         | `disabled`, `busy` while `loading`                |
| `checkbox`, `switch`, `toggle`, `disclosure`                             | `Checkbox`, `Switch`, `Toggle`, `Collapsible`, `useToggle`, `useDisclosure`                                    | `set(true \| false)`              | `checked`, `pressed` or `open`                    |
| `radio-group`, `segmented-control`, `tabs`, `toggle-group`, `navigation` | Those components, `TabBar`, `BottomNav`, `FloatingBottomNav`, `DrawerMenu` (even closed), `useSingleSelection` | `select(id)`                      | `value`, `items` with `selected`                  |
| `toggle-group` (`multiple`), `multi-selection`, `accordion`              | `ToggleGroup`, `useMultiSelection`, `Accordion`                                                                | `toggle(id)`                      | `value`, `items` with `selected`                  |
| `select`, `option`                                                       | `SelectTrigger` (and `SelectField`), each open `SelectItem`                                                    | `press()`                         | `value`, `expanded`; `selected`                   |
| `context-menu`                                                           | `ContextMenuTrigger`                                                                                           | `open()`, `press()`               | `expanded`, `disabled`                            |
| `text-field`                                                             | `Input`, `SearchField`, `Textarea`                                                                             | `set(text)`                       | `value`; `secret` for a password                  |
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
| `status`                                                                 | A visible `Toast`, on every layer                                                                              | `dismiss()`, `action()`           | `description`, `variant`, `action`                |

A `Pressable` that carries state (`aria-checked`, `aria-pressed`, `aria-expanded`,
`aria-selected`, `aria-current`) or a role with its own meaning is left to the component
that owns the state, so a checkbox registers once, as a checkbox. An app's own
`Pressable`s register the same way, so one that sets `aria-expanded` or `aria-checked` by
hand is invisible to agents: take the state from `useDisclosure`, `useToggle` or
`useSingleSelection` instead, which register it.

A control's `label` is what a screen reader would call it: the caller's `aria-label` or
`accessibilityLabel`, then a field's `FormLabel`, then its words, then a field's
placeholder.

- A pressable's words are read from its own children, not from inside a child component,
  so a card that draws its text in a component of its own reaches agents unnamed, by
  `ref`. Name it with an `accessibilityLabel` only when that label contains every word the
  card shows, as voice control needs (WCAG 2.5.3, label in name).
- A group without a name has none; find it with `query` by an item's label.
- A `DrawerMenu` without a `label` is `Menu`.

Two controls often share a label: an `Email` field in a sign-in form and in a sign-up form,
a `Mute` button on every row. Each control carries its `section`, the named parts of the
screen it sits in, outermost first, and a step names it with its section in front:
`Sign in > Email`. The nearest section is enough; the whole path also works. A label that
names several controls fails with each one's full name, so the agent can retry with one.

```tsx
import { AgentSection } from '@thewhileloop/whileui';

<AgentSection label="Sign in">
  <SignInForm />
</AgentSection>;
```

Name a section after the heading a person sees over it. `SectionedList` names each run of
rows after its heading, and `ListItem` names the control in its `action` slot after the
row's `title`, so `Ama Mensah > Mute` reaches one row's button. A tab's panel, an accordion
section and a collapsible's content are sections too, named after their group and trigger:
the `Card name` field in a `Tabs` labelled `Settings` is `Settings > Billing > Card name`.
A name known only after mount takes a function as `label`, read each time an agent asks;
keep it stable with `useCallback`. An overlay starts its sections afresh: it is a window of
its own.

It answers three calls. `snapshot()` lists every reachable control with a `ref`, its
`label`, its `section`, its `state` and the `actions` it accepts. When the screen has
closed tabs, accordion sections or collapsibles, its last entry, of kind `closed`, names
them in `state.places`, so an agent can plan steps for what it cannot see yet.
`query(text)` returns the controls whose label, section or item labels contain `text`, and
the closed places whose names do. `act(steps)` runs `{ ref | label, action, args }` steps in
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

`expect` is a step every control takes: it passes when the control's state holds the
values given, matching only the keys named, and waits up to 1.5 seconds for them, as a
save may land after its press. It never runs the guard, since it changes nothing. An agent
confirms its work in the same call instead of taking a second snapshot.

A step waits up to 1.5 seconds for its control to mount. `act` stops at the first step
refused and returns each step's state as rendered. It refuses what a person could not do
or the control would not take, with a message the agent can act on:

- an undeclared action, or a disabled or busy control;
- an unknown item (the message lists the known ones), a number out of range, a code that
  is not digits, or text past `maxLength`;
- a read-only field, or a controlled field with no `onChangeText`;
- a label that names two controls, unless only one of them takes the action;
- a `set`, `select`, `toggle`, `move` or `go` that leaves the control's state as it was:
  either it already was, or the app's `onValueChange` ignored the change, which a person
  would see as a control that did nothing. A `press` may change nothing of its own.

Setting an on/off control states the wanted state rather than flipping it.

Fields:

- A picker registers itself as a field, so its trigger button is left out. It is set to
  `YYYY-MM-DD` (two of them for a range) or a 24-hour `HH:MM`, checked against its bounds
  and minute step; the calendar and wheels stay a person's way to the value. While a
  picker is open, its draft is the field an agent sets, as a tap on a day would, and its
  confirm button keeps it.
- A controlled field changes through its `onChangeText`, so the form validates the text as
  it would a person's. An uncontrolled one holds the agent's text from then on and keeps
  taking keystrokes.
- A password's or a secure code's text is never read.

A navigator keeps a tab's screen mounted after you leave it, so its controls stay
registered while another tab shows: an agent would read them, and a label two screens
share would name two controls. With expo-router, pass `focusedScreenLayout` from
[`@thewhileloop/whileui/expo-router`](#expo-router) as each navigator's `screenLayout`.
Elsewhere, wrap each screen in `AgentHidden` with `hidden` set while it is out of view; an
outer `AgentHidden` still wins.

An agent reaches what a person can. While a modal overlay (a sheet, a dialog, an open
drawer, a select, a menu) is open, only its controls are in the snapshot, and a step aimed
at the screen behind it is refused as "behind an open overlay". An overlay's controls
leave the moment it starts closing, though its exit animation still shows them. Menus
and selects are operated as a person does: press the trigger, then the item; a select's
options are listed only while it is open. A toast is an announcement, readable on every
layer, so an agent can see a save confirmed.

The open overlay is itself the first control listed, of kind `dialog`: its `label` is its
title and its `state` holds its `description`, so an agent reads what a confirmation asks
before it answers. Where a person can dismiss the overlay, with Android back or Escape, it
takes `dismiss`, which closes it the same way: a sheet asking about unsaved changes still
asks. A `Dialog`, `AlertDialog`, `Sheet` or `FormModalScreen` reports the text of its
title and description parts; give an overlay without a title a `label`.

Each step's result lists the toasts it raised, in order, as `statuses`: each a `kind`,
`label` and `state`, as a snapshot shows it, without a `ref`. The list is absent when the
step raised none. A toast raised after the step's render, such as by a save that resolves
later, is not in it; a snapshot finds it. Every toast holds its timer from the start of an
`act` call to its answer, then gets its full time, so the agent can still act on it. A
toast waiting for a closing `FormModalRoute` is listed though not yet on screen: take its
`ref` from a later snapshot to press its action.

```json
{
  "ref": "c12",
  "action": "press",
  "ok": true,
  "state": {},
  "statuses": [{ "kind": "status", "label": "Invoice sent", "state": { "action": "View" } }]
}
```

`<AgentHidden>` keeps everything inside it out of the snapshot while a person sees and
uses it as usual: for a payment form, an admin tool, anything an agent must neither read
nor operate.

A control that needs a person's approval says so with `agentConfirm` on its `Pressable`
(and so on `Button` and `AlertDialogAction`): a short sentence saying what the person
approves, or `true` for its label. A `destructive` `Button` or `AlertDialogAction` sets it
to `true` for you; pass `agentConfirm={false}` to let an agent press one freely, such as a
trigger that only opens a confirming dialog. The snapshot shows it as `confirm`. Without a
guard, a step on such a control is refused, saying it waits for a person, and every other
step runs.

A guard decides what an agent may do. It runs before every step with the control's `kind`,
`label`, `state`, `confirm`, the `action` and its `args`, and `look` when the step only
opens a closed place to look (below); `true` lets the step run, `false`
or a message refuses it, and a promise can wait for a person. A guard that throws or
rejects refuses the step with the error's message. A guard that returns `true` without
reading `confirm` approves for the person:

```tsx
installAgentBridge({
  guard: ({ confirm }) => (confirm ? askPerson(confirm) : true),
});
```

A handler can tell an agent's change from a person's with `isAgentActing()`, true while a
step runs: log it, or offer an undo. Read it before the handler's first `await`.

`act` calls run one at a time, in the order they were made, so a second call's steps never
run between a first call's. Each takes an `AbortSignal` as `{ signal }`: a cancelled call
that has not started never runs, and one running stops before its next step, or at once
while its guard waits for a person, whose answer then changes nothing.

`subscribe(listener)` calls `listener` after each frame that changed the snapshot, with
`added` (controls that came within reach), `changed` (a label, state or actions that
changed) and `removed` (refs that left), and returns the function that stops it. An agent
waits for a save to land, or follows a person's edits, without polling. A control that
changes while out of reach is not reported; reaching it or leaving reach is. Nothing is
watched while nothing subscribes.

A control whose state moves on its own, many times a second, as a playhead, a timer or an
upload's progress does, passes `live: true` to `useAgentControl`. Subscribers then hear of
its changes at most twice a second, always ending on the latest, and the snapshot marks it
`live`, so an agent reads it rather than waits for it to hold a value.

A step that names a closed place in front of its label, as `Settings > Billing > Card name`
or just `Billing > Card name`, opens that place; one whose label names nothing on screen
looks for it. A step that still names nothing fails with up to five names on screen that
share a word with it, so the agent can fix that one step without another snapshot. The
search looks behind the screen's closed places, as find in page does: the closed tabs of a `Tabs`, the closed sections of an
`Accordion`, a closed `Collapsible`, and one level inside each, at most 24 places or 3
seconds. It waits for the screen to stay still a moment first, so it never searches a
screen still mounting; an `expect` step never looks, as it only reads. Each place it opens
to look is a step of its own for the guard, under the control's own action (`select`,
`toggle` or `set`) and marked `look: true`; a place the guard refuses, or a disabled one,
stays closed. Every place is put back as it was, and when exactly one holds the control,
that place opens again, the step runs there, and its result lists it:
`"opened": ["Settings > Billing"]`. That last opening stays, so the guard is asked again
without `look`: a guard that asks a person may let looks through and still ask about it.
When several places hold the control, the step fails and names each. Subscribers hear only
the place left open. Navigation, selects, menus and anything that opens an overlay are
never opened to look: those change the screen or the data. A caller-drawn disclosure takes
part with `useDisclosure({ inPlace: true })`.

A look has limits to design around:

- It waits one frame after opening a place. Content that mounts later, such as a tab that
  fetches before it draws its fields, is not found; open it with a step of its own.
- Opening and putting back run the control's own handlers, as a person's taps would. A
  handler with side effects, such as analytics or a fetch on `onValueChange`, can skip them
  while `isAgentActing()` is true. A `snapshot` or `read` taken while a look runs, from
  another client, sees the place it has open.
- A place that cannot close again, such as the open section of an `Accordion` with
  `collapsible={false}` when none was open before, stays open.
- Opening another tab unmounts the open one for a moment, as a person switching tabs does,
  and a field there that keeps its own state loses what was typed. A step that names its
  place, as `Show fees > Fee note`, looks only in places with those names first, so it
  leaves the rest alone; keep a form's values in its owner's state when an agent fills it
  across tabs.

`read()` returns the text a person can see: the open overlay's when one is open,
otherwise the screen's, grouped by section in the order each section first appears, top to
bottom within it, with headings marked. Every `Text`, `Label` and `ButtonText` reports its
words while the bridge is installed; text inside `AgentHidden` or marked `aria-hidden`
does not. A `Text` holding only strings and other texts is read as one line; one holding
anything else, such as a component that draws its own words, gives its own words and
leaves each text inside to give its own. A screen longer than about a thousand words stops
at the first line that does not fit and ends with `more`, the lines left out, and a single
line longer than that is shortened; `read({ section: 'Billing' })` reads one part. Text
keeps the place it had when first drawn: text that mounts later, such as a banner that
appears at the top, is read after what was already there.

```json
{
  "sections": [
    { "lines": [{ "text": "Account", "heading": true }] },
    { "section": "Balance", "lines": [{ "text": "You have 3 payments waiting." }] }
  ]
}
```

Text drawn with React Native's own `Text`, as a chart or a Markdown renderer from another
library may do, is not read. Wrap it in `AgentText` with the words a person sees; WhileUI
texts inside it leave their words to it:

```tsx
import { AgentText } from '@thewhileloop/whileui';

<AgentText text={`Revenue rose ${change}% this quarter`}>
  <ThirdPartyChart data={revenue} />
</AgentText>;
```

- **Web:** the calls are on `window.__agent`, with `subscribe`; `act` returns a promise.
- **iOS and Android:** the app joins the Expo dev server's plugin channel, found from the
  bundle URL, so an agent on the computer reaches a simulator, an emulator or a device
  through the server it already runs. The repository's
  [`scripts/agent.mjs`](../scripts/agent.mjs) is a client for that channel: `snapshot`,
  `query`, `read`, `act` (Ctrl-C cancels it in the app), `watch`, which prints each change for a
  minute or `--timeout` milliseconds, and `audit`, which lists unnamed controls, names
  several controls share once their sections are counted, and a screen with no usable way
  out, and exits non-zero on any of them.

An app's own assistant drives its screens the same way, in the app and with no dev server.
`agentTools` describes the four calls as model tools, each a `name`, a `description` and a
JSON Schema `inputSchema`, the shape MCP and most model SDKs take. Send them with the
conversation; when the model calls one, run it in the app and send back the result. Set
the guard with `setAgentGuard`, which `installAgentBridge` calls for you:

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

Actions change state the way a press or a keystroke does but do not touch the screen, so
they prove nothing about gestures, focus, the keyboard or the OS accessibility tree. Test
those on a device or in a browser.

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

`size="icon"` is a square at the default control height. `size="icon-sm"` is a square at
the small one, for an icon button inside a field or a dense row, such as a composer's
send; it reaches the 48dp touch target through `hitSlop` on every side. Name an icon
button with `accessibilityLabel`.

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

One primary action, raised above the content. It owns no icon dependency: pass the glyph
as children and colour it from `useIconColors()`, because icon libraries need a concrete
colour rather than a class.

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

`FABGroup` stacks secondary actions above one, bottom-right. The group floats and lays out
the FABs inside it in a column, whatever their `placement`. Sizes start at 48dp, so a FAB
never needs `hitSlop`.

<!-- api:FabGroup -->

| Prop      | Type      | Default | Description                                                    |
| --------- | --------- | ------- | -------------------------------------------------------------- |
| safeArea  | `boolean` | `false` | As on `FAB`: add the safe-area insets, for a full-screen view. |
| className | `string`  | —       |                                                                |

Also accepts the props of `ViewProps`.
<!-- /api:FabGroup -->

A floating FAB sits 24dp from the bottom and side of its positioned ancestor.

A floating FAB covers whatever scrolls under it, so a list behind one ends with room for
it: `contentContainerStyle={{ paddingBottom: fabClearance() }}`, passing the FAB's `size`
when it is not the default. For a `safeArea` FAB pass the bottom inset too:
`fabClearance('default', useSafeAreaInsets().bottom)`.

## Text

`Text` maps semantic roles to the active visual typography tokens, so normal hierarchy
needs no font-size classes. A size class (`text-6xl`, `text-[60px]`) still wins over the
variant's size, so a design's display type keeps the variant's weight, colour and role.
`heading` also sets `accessibilityRole="header"` unless the caller supplies another role.

`display` is the largest size, for an amount, a total or a metric that leads its screen
(`<Text variant="display">{formatMoney(total)}</Text>`). It reads the
`--ui-font-size-display` token (36 by default), so a preset can change it. It is not a
heading; give it a role yourself if it titles the screen.

Custom fonts: React Native needs one family per weight, so wrap the app in
`FontProvider` with a `FontFamilyMap`. Every WhileUI part that draws words picks the
family from its weight class, dialog and menu text included; `Input`, `Textarea`,
`NumericInput`, `SearchField` and `SmartInput` type in `font-normal`. Never pass
`fontWeight` with a family: Android draws a synthetic bold.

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
text, and any `Text` with the `font-display` class: a serif or a poster face for
headlines while the interface stays in the text face. `'font-mono'` draws
`variant="code"` and any `Text` with `font-mono`. A face wins over the weight beside it;
leave a key out and that text keeps the family of its weight, as before.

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

On iOS and Android, Input, Textarea, NumericInput and SmartInput draw the caret and
selection in the theme's primary colour; pass `selectionColor` (and `cursorColor` on
Android) to override it. On web, filled surfaces keep their themed background,
foreground and caret when the browser autofills them.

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

`onValueChange` reports the figure as it is typed. Leaving the field, or submitting it with
Return, brings it into `min` and `max` and reports it again before `onSubmitEditing` runs.
The figure is never rounded to `step`, which sets only how far the steppers move: 12.99
stays 12.99 with a step of 1, and a stepper takes it to 13.99.

<!-- api:NumericInput -->

| Prop           | Type                              | Default     | Description                                                                                                                                                |
| -------------- | --------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| aria-invalid   | `boolean`                         | —           |                                                                                                                                                            |
| className      | `string`                          | —           |                                                                                                                                                            |
| inputClassName | `string`                          | —           |                                                                                                                                                            |
| prefix         | `React.ReactNode`                 | —           |                                                                                                                                                            |
| suffix         | `React.ReactNode`                 | —           |                                                                                                                                                            |
| value          | `number \| null`                  | —           | Controlled numeric value.                                                                                                                                  |
| defaultValue   | `number`                          | —           |                                                                                                                                                            |
| onValueChange  | `(value: number \| null) => void` | —           | Called with the figure as it is typed, then again with it brought into `min` and `max` when the field is left or submitted, before `onSubmitEditing` runs. |
| min            | `number`                          | —           | The lowest value; a typed figure below it is raised to it on leaving the field.                                                                            |
| max            | `number`                          | —           | The highest value; a typed figure above it is lowered to it on leaving the field.                                                                          |
| step           | `number`                          | `1`         | How far a stepper moves the value. Typing is not held to it: 12.99 stays 12.99 with a step of 1.                                                           |
| showSteppers   | `boolean`                         | `false`     | Show decrement/increment controls.                                                                                                                         |
| unstyled       | `boolean`                         | `false`     | Drop the field shell (border, background, radius, padding) for embedding inside another field shell like LabeledField.                                     |
| size           | `'default' \| 'compact'`          | `'default'` |                                                                                                                                                            |
| variant        | `'default' \| 'error'`            | `'default'` |                                                                                                                                                            |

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

An `onComplete` that rejects is caught and the field stays editable, so the person can
enter the code again; show why with `variant="error"`, which also marks the field invalid
for screen readers. The field is named "Enter 6-digit verification code" (its length); an
`aria-label` or `accessibilityLabel` you pass names the field instead. The cursor blinks
while the field has focus and holds still when motion is reduced.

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

`invalid` and `disabled` are inherited by `Input`, `Textarea`, `NumericInput`, and
`Select`. An explicit control prop wins. `useFormFieldState()` exposes the same state for
custom controls; labels, hints, messages, density, and required indicators remain part
of the compound field rather than each input.

`FormLabel` names the `Input`, `Textarea` or `NumericInput` beside it for assistive
technology:

- On the web and Android the field links to the label with `aria-labelledby`.
  `useFormFieldState().labelId` gives a custom control the same id.
- iOS has no such link, so the field carries the label's text as its own name and
  VoiceOver skips the label, which it would otherwise read twice. The field rotor and Voice
  Control ("tap Email") find the field by that name. It needs the label to be plain text,
  which `useFormFieldState().labelText` holds.
- A label passed to the control itself wins, and the `FormLabel` then stays readable.

Pressing the `FormLabel` focuses that field, as a label does on the web, so a tap on it
moves the keyboard there instead of closing it. A label with no editable text field
beside it, such as one above a `Select`, a `Switch` or a disabled field, stays plain text.

## useFocusChain

Experimental. Return moves to the next field of a form. Every field but the last shows
Next and keeps the keyboard up while focus moves on; the last shows `submitKey`, closes the
keyboard and runs `onSubmit`.

- Name the fields on screen, in the order a person fills them. Leave out a field the form
  hides, such as one a toggle shows, so the field before it shows `submitKey` rather than
  a Next that would submit. A named field missing when Return is pressed is skipped.
- Spread `field(name)` on an `Input`, `NumericInput`, `AmountInput` or any field that
  forwards its ref and takes `returnKeyType`, `submitBehavior` and `onSubmitEditing`.
- A `Textarea` takes `field(name, { multiline: true })`: Return keeps adding lines there,
  and the field before it still moves to it.
- It works inside `Sheet`, `Dialog` and `FormModalScreen`, which keep the newly focused
  field in sight.
- In a `FormModalRoute`, leave `onSubmit` out: Return in the last field closes the
  keyboard and Save stays a tap away. Calling the save from the chain skips the route's
  own, and its discard guard then stops the leave that follows.
- On iOS the number and decimal pads have no Return key, so the chain moves into such a
  field but not out of it. Put a number field last where the order allows.
- `focus(name)` focuses a field from code, as after a failed save. Agents set each field's
  text directly and are unaffected.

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

By default (`wrap="auto"`) the segments share one row while every label fits its equal
share, and wrap onto more rows when one would not. The control measures its labels before
it first paints, and decides again when its width, its labels or the text size change.
When the labels do not fit a phone, `wrap="scroll"` keeps them on one row at full width
and scrolls sideways, fading the edge that has more past it, instead of wrapping or
truncating them.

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

Give a row `onPress` and the whole row becomes one button: it gets the button role, the
shared pressed background and a focus ring, and a screen reader reads its content as the
button's name. Without `onPress` it stays plain content, so a row that does nothing
never looks disabled. Do not wrap a row in your own `Pressable`.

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

Experimental. One stored value at rest, its label above it, for a record's details: who
made it, when, the method. A screen reader reads it as one element, "Glazed by, Maya". A
grid of facts is a wrapping row with each one taking about half the width.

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

Experimental. A picture or icon on a tinted tile, leading a row or standing for a group.
It is decorative, since the row names what it shows. The corner grows with the tile, as an
app icon's does, but is never rounder than the theme's largest radius, so a square theme
draws square tiles. `dimmed` fades it for an entry that no longer counts.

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

A list in a card is `flush`, not `className="p-0"`: a pressed row at its edge otherwise paints
square corners over the rounded card, and clipping the card with `overflow-hidden` drops its
shadow on iOS. Put a row's chevron inside the `DataRow`, so the whole row presses as one.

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

`Alert` owns status semantics, announcement behaviour, typography and semantic border
colour; it draws no border or surface of its own. Add `border-b`, a full outline or a
background where you use it. `icon` draws one beside the text when it adds meaning; mark an
icon-font glyph `aria-hidden` so it does not join the alert's spoken text.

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

Without a trigger, control it: `<Dialog open={open} onOpenChange={setOpen}>`, and open it
from anything that sets `open`. Its `DialogTitle` is the dialog's accessible name, so a
screen reader announces "Reviews, dialog" rather than "dialog"; give every dialog a title.
The same holds for `AlertDialogTitle` and `SheetHeader`'s `title`, and the date and time
pickers are named by their `title`. A title with a value in it, `Delete {count} photos?`,
reads as it is drawn. On iOS, VoiceOver stays inside the panel of either dialog.

A dialog with a field centres in the space above the keyboard on iOS and Android, so the
field and the buttons under it stay in sight; `AlertDialog` does the same. Opening it
blurs the field focused behind it, as `Sheet` does; `returnFocus` on `DialogContent` or
`AlertDialogContent` focuses that field again once it has closed.

`DialogContent` supports frosted props:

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

`AlertDialogContent` supports the same frosted props as `DialogContent`.
`AlertDialogAction variant="destructive"` uses the destructive theme tokens in the themed
presentation and the operating system's destructive action style in the native presentation.
In the native presentation, an `AlertDialogAction asChild` runs its child's own `onPress`
as well as its own, as the themed panel does, and the alert shows once per opening
however often its owner re-renders. A class or `style` on `AlertDialogAction` or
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

Render a confirmation inside the overlay it belongs to. An `AlertDialog` or `Dialog`
nested in a `Sheet` opens above it, and Android back or Escape closes the confirmation
before the sheet. iOS does not show a second `Modal` opened as a sibling of a full-screen
one. When an `AlertDialog` cannot be nested, use `presentation="overlay"` inside that
`Modal`, or `presentation="native"` for a system `Alert.alert` when themed UI is not
required.

## Slider

Experimental. A value along a track, such as a distance or a volume, and `RangeSlider` for
two, such as a price range. A thumb follows a drag on the UI thread, a tap on the track
moves the nearest thumb there, and `onValueChange` reports each step it lands on, with
`onValueCommit` once it stops. On the web the thumb is a slider: the arrows move a step,
Page Up and Page Down a tenth, Home and End to the ends. A screen reader adjusts it with
swipes, and hears `formatValue`'s words. A vertical swipe across it still scrolls the
screen. If `onValueChange` clamps the value, the thumb settles at the clamped value on
release. `label` is required: a slider has no words of its own.

An agent's `set` rounds to `step`, as a drag does, refuses a value outside `min` and `max`,
and calls `onValueChange` and `onValueCommit` once with the new value. The thumb glides
there rather than jumping, so a person sees what changed, unless the motion policy turns
animation off. A value that rounds to where the thumb already is fails, saying so.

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
`label` unless `thumbLabels` says otherwise. To draw a slider your own way, `useSlider`
gives the same behaviour: put `trackGesture` and `onTrackLayout` on the track, spread
`getThumbProps(i)` on each thumb, and place everything from `fractions`, which move on the
UI thread. The thumb is at least 24px, the web's smallest target.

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

Experimental. A text field whose suggestions narrow as the person types: a city, a
colleague, a tag. Matching ignores case and accents; pass `filter` to change it, or have it
return `true` when `options` come already filtered from a server, with `loading` while they
arrive. Choosing fills the field with the option's label; editing the text afterwards
un-chooses it, and `onValueChange` reports `null`. A `value` you set or clear from outside,
or options that arrive after it, show in the field too, unless you hold `inputValue`; text
the person typed stays theirs.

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

The suggestions sit in the flow under the field, never in an overlay, so the keyboard
stays up and nothing clips them. On the web the field is a combobox: the arrows move
through the suggestions while focus stays in the field, Enter chooses, Escape closes. A
screen reader hears how many suggestions there are as they change. Each suggestion is
named by its own words, label and description together. Inside React Native's plain
`ScrollView`, set `keyboardShouldPersistTaps="handled"`, as WhileUI's scroll views do, or the
first tap on a suggestion only closes the keyboard. The suggestions close as the field
loses focus; a press on one, however slow, keeps it. `useCombobox` gives the same behaviour
for a field drawn your own way: spread `getListProps()` on the list, which on the web keeps
a press in it from taking focus out of the field.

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

Experimental. A field that turns what is typed into tokens: tags on a piece, recipients of
an invite, a member's skills. Return or a comma adds the text, Backspace in the empty
field removes the last token, and each token has a remove button named "Remove" and the
token. With `suggestions`, matches show under the field as in `Autocomplete`, without the
ones already added; `allowCustom={false}` takes only those. A token is added once, ignoring
case, and a suggestion keeps its own spelling. Each addition and removal is announced.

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

Agents see one control, its `tokens`, and set the whole list with `set(...tokens)`, checked
as a person's typing would be: no empty or repeated token, at most `maxTokens`, and only
suggestions when custom text is off. At `maxTokens` the field takes no more text and
offers no suggestions, the addition that reaches it is announced with the limit, and
Backspace still removes the last token.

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

Experimental. The amount a money screen leads with: the figure at the preset's display size,
the currency before it, and that currency's decimals and keyboard. Euros take two decimals
and the decimal pad, yen none and the number pad; a keystroke past the decimals is refused.
A comma is the decimal point, as the decimal pad types one in much of the world. `signed`
takes a minus sign, for an adjustment or a refund.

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

The value is the decimal text, `"12.50"`, which is what money APIs take; `amountToMinor`
gives the minor units for arithmetic, exactly, with no floating point. `currencyDecimals`
reads a currency's decimals from `Intl`. Agents see one `amount-field` and `set` it as
decimal text, held to the same rules. `useAmountInput` gives the same behaviour for a field
drawn your own way.

`size="field"` draws one field among others, such as the amount on a payment row: the
`Input` shell at body size, the currency as its prefix, the same rules. Give it a
`FormLabel` through `FormField` or `LabeledField` like any field.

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

Experimental. A list row with actions behind it: swipe toward the start for the
`trailing` actions, toward the end for the `leading` ones. A short swipe springs back, a
flick opens, and a press on an open row closes it. A full swipe never runs an action, so a
delete is always a second, deliberate press; pair it with a toast that can undo.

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

Nobody is left out by the gesture. A screen reader finds every action in the row's
actions menu and double-taps for `onPress`. On the web the buttons are in the Tab order
after the row, each named with its row ("Delete, Inês: …"), and the row slides open as one
takes focus. Agents run an action by its `id`, or `press`. Keep the row's content
presentational: its words name it, and a control inside it would sit inside another. A
vertical swipe across the row still scrolls the list. `useSwipeActions` gives the same
behaviour for a row drawn your own way.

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

Experimental. Rows a person puts in order: a playlist, priorities, a kiln's loading order.
Drag a row by its grip and the rows it passes slide aside on the UI thread; the order
changes once, when it lands. The grip is the only drag area, so the rest of a row still
scrolls the list. Keep the order in state and set it in `onReorder`, which receives every
ID in the new order.

```tsx
import { ReorderableList, Text } from '@thewhileloop/whileui';

<ReorderableList
  label="Kiln loading order"
  items={pieces}
  onReorder={(order) => setPieces(order.map((id) => byId[id]))}
  renderItem={(piece) => <Text>{piece.label}</Text>}
/>;
```

Every way of moving a row ends in the same place. A screen reader finds Move up and Move
down on the grip, named "Reorder" and the item's label, and hears its new place. On the
web the arrow keys on a focused grip move its row, focus goes with it, and a live region
says where it landed. Agents call `move(id, index)`. For rows drawn your own way,
`useReorder` holds the list and `useReorderRow(list, index)` gives each row its gesture,
its animated style and its grip's props.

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

Experimental. A row that scrolls sideways, such as filter chips or a strip of categories,
and fades at an end with more beyond it, so a chip cut by the edge reads as "more this
way" instead of as a mistake. The fade goes as the row reaches that end, and nothing fades
when it all fits. It takes a `ScrollView`'s props and its ref.

The web fades the row itself with a CSS mask, over any background. React Native has no
mask, so on iOS and Android the app registers one, once, before the first render:
`registerEdgeFadeMask(MaskedView)` with the Expo SDK's
`@react-native-masked-view/masked-view`. The row then fades itself over a picture, glass or
a texture. Without a mask it scrolls unfaded. Start and end follow the reading direction,
so a right-to-left row fades its left side first.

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

| Prop      | Type     | Default | Description                                                                                                                                                                                                                        |
| --------- | -------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| className | `string` | —       | Places and sizes the row, as `style` does; pad what scrolls with `contentContainerStyle`. With a mask registered on iOS and Android, both go on the box the mask draws in, so a negative margin moves the fade out with the chips. |

Also accepts the props of `ScrollViewProps`.
<!-- /api:ScrollFade -->

## Carousel

Experimental. Slides a page wide that a person swipes between: featured classes, a
product's photos, onboarding. The scroll view snaps a slide at a time, and the dots under
it are tabs: one Tab stop on the web, the arrow keys between them, Enter to choose, and a
screen reader hears which slide is current. Each slide is announced by its place, "2 of 3",
and its `label`. It never advances on its own: autoplay moves the page from someone still
reading it.

```tsx
import { Carousel } from '@thewhileloop/whileui';

<Carousel
  label="Featured classes"
  slides={classes}
  renderSlide={(lesson) => <ClassCard lesson={lesson} />}
/>;
```

Pass `index` and `onIndexChange` to control it. A jump from a dot scrolls past the slides
between without stopping on them. `renderSlide` runs for the current slide, the ones
beside it and every slide already shown. The rest are empty pages until the carousel comes
near them, so a long carousel of photos loads only those it has reached, and it takes the
height of its tallest drawn slide. `useCarousel` gives the paging for a carousel drawn your
own way; draw its dots with `useSingleSelection` and `role: 'tab'`.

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
star gives that many, a screen reader swipes it up and down and hears "3 of 5 stars", the
web moves it with the arrow keys, Home and End, and agents `set` it. The stars themselves
are out of the Tab order and hidden from assistive technology, so no control sits inside
another. Read-only, it shows a fractional rating, such as an average, as an image named by
its value.

```tsx
import { Rating } from '@thewhileloop/whileui';

<>
  <Rating label="Average rating" value={4.5} readOnly size="sm" />
  <Rating label="Rate this class" value={stars} onValueChange={setStars} />
</>;
```

The stars are the ★ character in the theme's warning colour, so no icon set or drawing
library ships with it. `useRating` gives the same behaviour for stars drawn your own way.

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

With `label`, the whole row is one checkbox: the text names it and pressing the text
toggles it. Do not wrap a checkbox in your own `Pressable` with a label beside it; that
nests a checkbox inside a checkbox, which Android and web expose as two. For a row that
leads with an avatar or icon, such as a member of a class, pass it as `leading`: it stays
part of the one row, hidden from screen readers, and the label still names the control,
with `description` after it. An `aria-label` or `accessibilityLabel` you pass replaces
that name. A labelled row reaches the 48dp touch target from its own measured height,
above and below, so rows in a list do not reach into each other.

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

With `label`, the row is one radio named by its text, so do not put a separate `Label`
beside it. An unlabelled item needs an `accessibilityLabel`. On web the group is one Tab
stop and the arrow keys move the selection, as in `SegmentedControl` and single-choice
`ToggleGroup`; behaviour comes from `@rn-primitives/radio-group`.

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

On a phone the options rise as a sheet from the bottom edge, with tall rows, the chosen
row tinted and checked, and the backdrop fading behind it; the sheet leaves the same way.
Past twelve options the sheet offers a search field that filters as you type; pass
`searchable` to decide, and `searchPlaceholder` and `emptyText` to word it. On a tablet
and on the web the options open as a popover beside the trigger, with typeahead on the
web. The trigger's chevron turns as the options open, and on a phone the sheet closes on a
pull down, as `Sheet` does. Motion follows the app's motion policy.

Focused and pressed options use the subtle interaction-state tokens; the primary token
marks the selected indicator without replacing the option's foreground colour. Long
selected values stay on one line and truncate without displacing the trigger chevron.
For popover presentation on web, the options panel matches the trigger width, caps
itself to the collision-available viewport, and wraps long option labels inside it.

`onValueChange` reports the chosen item's `value` and `label` on every platform. Pass
`value={null}` to show the placeholder while the Select stays controlled, as after a form
reset; `undefined` leaves it uncontrolled, holding whatever was last chosen.

The package carries no haptics. For a tap on choosing, call your own in `onValueChange`,
for example `Haptics.selectionAsync()` from expo-haptics.

Opening a Select, or a Popover, closes the on-screen keyboard first, so options opened
from a form are never hidden behind it. Both draw in a portal, where the platform would
otherwise leave the keyboard up; the Modal-hosted overlays close it on their own.

`SelectContent` supports optional frosted props:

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

`SelectContent` keeps its listbox inside the safe area by default; pass `insets` only to
change that margin. A list taller than the screen scrolls inside the listbox or sheet on
every platform. Give the sheet an accessible name with `label`, such as the field's
label. On the web the trigger is a `combobox` named by its value (after the `FormLabel`
inside a `FormField`), and the listbox takes the same name unless `label` is set. Inside a
Dialog, Sheet or other WhileUI overlay it renders in that overlay's layer automatically.
Option values must be non-empty strings: the web primitive rejects `""`, so model "none"
as an explicit value such as `'none'`, or use `SelectField`, which carries `''` for you.

## SearchField

A text field for searching: a leading magnifier, a clear button once there is text, and a
search return key. Pair it with `useDebouncedSearch`, which returns the query to run:
trimmed, `''` under two characters, and 300ms behind the keys, so a server is asked once
per pause rather than once per letter.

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

The placeholder names the field for screen readers; pass `accessibilityLabel` to name it
differently. `icon` replaces the drawn magnifier.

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
below it. It draws what `Input` and `Select` draw, from the same recipe, so it cannot
drift from the fields beside it: their radius, fill, border, height, press colour and
focus ring, with `FormField`'s disabled and invalid states. It holds no state; spread
`useDisclosure().getTriggerProps()` on it, and its chevron turns while it is open.
Agents see the disclosure, once. Its name is what it shows, so a screen reader hears the
choice. `icon` draws before the text; `children` replace the value and description.
`DatePickerModal`, `TimePickerModal` and `DateRangePickerModal` draw their triggers with
it.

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

A labelled single choice built from an `options` array: a label over a trigger that shows
the chosen option, with an optional hint or error under it. It is the field most forms
need, without composing `FormField`, `Select`, `SelectTrigger`, `SelectContent` and an
item per option.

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

An option's `value` may be `''`, for choices such as "None" or "All"; the `Select`
primitive cannot hold an empty value, so `SelectField` carries it through for you. A
`value` that matches no option shows the placeholder, so resetting a form clears the
field. The trigger is named by the label and the current choice ("Studio, Any studio").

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

A string label is drawn as `TabsTriggerText`, which is in the foreground on the active tab
and muted on the others, at the same weight in both. Put it inside the trigger yourself when
the label sits beside an icon; a plain `Text` does not know which tab is active.

On web the tab list is one Tab stop, the arrow keys move between tabs and select them,
and each panel is a `tabpanel` named by its tab; behaviour comes from
`@rn-primitives/tabs`.

<!-- api:Tabs -->

| Prop                    | Type                      | Default | Description                                       |
| ----------------------- | ------------------------- | ------- | ------------------------------------------------- |
| defaultValue (required) | `string`                  | —       | The tab shown first, before any choice.           |
| value                   | `string`                  | —       | The tab shown, when you hold the choice yourself. |
| onValueChange           | `(value: string) => void` | —       | Called with a tab's `value` when it is chosen.    |
| className               | `string`                  | —       | Additional classes.                               |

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

Each trigger is a button that says whether its panel is open (`aria-expanded`). It is not
wrapped in a heading: the right level depends on your page, so wrap it yourself where the
outline needs one. An `onPress` on `AccordionTrigger` runs before the panel toggles, and
a `style` on `AccordionContent` joins its fade rather than replacing it.

<!-- api:Accordion -->

| Prop         | Type                 | Default    | Description |
| ------------ | -------------------- | ---------- | ----------- |
| type         | `AccordionType`      | `'single'` |             |
| defaultValue | `string \| string[]` | —          |             |
| collapsible  | `boolean`            | `true`     |             |
| className    | `string`             | —          |             |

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

`AvatarImage` keeps `AvatarFallback` visible while loading or after an error: the image
fills the circle behind it, and the fallback goes once the image has loaded. A new source
shows the fallback until it loads, and removing the image, as `{url && <AvatarImage …/>}`
does, shows it again. Its `onLoadingStatusChange` callback reports `'loading'`,
`'loaded'`, and `'error'`, including when a changed source begins loading, while the
standard image event callbacks still run.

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

- **Not for a result the person can see.** A saved profile whose card shows the new name,
  a row that appears in the list, a switch that flipped: the screen already says it. A
  toast on top is noise.
- **For an outcome out of sight**, with an action that goes to it: "Invoice sent" with
  View, "Moved to Archive" with Undo, "Link copied".
- **Not for what must stay.** A failure the person has to fix, a warning they must read
  before going on, or anything they may need to find again belongs inline, next to what it
  is about. A toast leaves on its own.

### Behaviour

Look:

- A bar on the inverse surface (the theme's `foreground` as fill, `background` as ink),
  with the overlay shadow and the `lg` surface radius. It is the container's width less
  the screen gutter, up to `max-w-md`, and one steady height for one line.
- The title is one line; a `description` adds a second, smaller one. Both truncate.
- `success` and `destructive` lead with a filled check or exclamation.
- An `action` is a text button at the end in the bar's ink; pressing it dismisses the
  toast.

Placement:

- `ToastContainer` comes from the bottom by default, above whichever reaches highest:
  WhileUI's `BottomNav`, `FloatingBottomNav`, `TabBar` or `DockedInput` along the bottom
  edge, the software keyboard, or the home indicator. For a bar of your own along the
  bottom edge, pass its height as `offset`. `position="top"` clears the status bar
  instead. Do not pad the container.
- On a wide web window the stack sits in the corner of its edge, and opens into a list
  when hovered or focused.

Timing and stacking:

- Each toast's timer runs independently. Up to three show, newest in front, each older one
  a step smaller behind it; the rest wait until those in front leave.
- A timer holds, then restarts in full, while a finger is on the toast, while the pointer
  is over the stack or a toast has keyboard focus, and while an agent's `act` call runs.
- On a phone a toast is swiped away. The web keeps a close button, as does a toast with
  `duration: 0`; Escape dismisses the front toast while focus is inside it.
- A toast raised while a `FormModalRoute` saves appears once the route has closed; see
  [Expo Router](#expo-router).

Accessibility and motion:

- `default` and `success` are polite status messages; `destructive` is an alert,
  announced at once. On iOS, which has no live regions, a toast is announced when it
  appears. None takes focus.
- Its words are one element with a Dismiss action; its `action` stays a separate button.
- It rises a little as it fades in and sinks as it leaves; with reduced motion it appears
  and goes without moving.

<!-- api:ToastContainer -->

| Prop      | Type                | Default    | Description                                                                                                                                                                                                                                                                                    |
| --------- | ------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| position  | `'top' \| 'bottom'` | `'bottom'` | The edge toasts come from. At the bottom they sit above WhileUI's `BottomNav`, `FloatingBottomNav`, `TabBar` or `DockedInput` along that edge, and above the keyboard while it is open, whichever reaches higher. On the web from 768 points wide they stack in that edge's right-hand corner. |
| offset    | `number`            | `0`        | At the bottom: how far up from the edge a bar of the app's own reaches, in points, so toasts sit above it. Only for a bar not built from WhileUI; WhileUI's bars report themselves.                                                                                                            |
| className | `string`            | —          |                                                                                                                                                                                                                                                                                                |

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

`PopoverContent` supports frosted props:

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

On the web the popover is a dialog named by its trigger. Pass `aria-label` or
`aria-labelledby` to `PopoverContent` to name it yourself, and do so when the trigger has
its own `nativeID`.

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
opened three ways: a press, a long press, or a menubar button. Choosing an item runs its
`onPress` and closes the menu; call `event.preventDefault()` in the handler to keep it
open. The trigger says whether the menu is open (`aria-expanded`). On web, opening from
the keyboard puts focus on the first item, the arrow keys, Home and End move between
items, and Escape closes the menu and returns focus to the trigger. A long press has no
keyboard or mouse equivalent, so on web `ContextMenuTrigger` also opens on right-click,
the context-menu key, Shift+F10, Enter and Space. An agent opens it with `open()`; a
trigger with its own `onPress`, such as a row that opens a thread, also takes `press()`,
which runs that tap.

`DropdownMenuContent`, `ContextMenuContent` and `MenubarContent` take the same frosted
props as `PopoverContent` (default blur preset: medium). Each menu is announced by its
trigger's name; pass `label` to the content to name it yourself, and do so when the trigger
has its own `nativeID`.

## HoverCard

More about its trigger, such as a profile behind a name, drawn in the portal host. It opens
on hover on the web; `openDelay` and `closeDelay` set the timing. `HoverCardContent` takes
the same frosted props as `PopoverContent` (default blur preset: subtle).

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

`MenubarLabel` is a non-interactive section heading. It takes a string or elements, and
announces as a heading to assistive technology, as do `DropdownMenuLabel` and
`ContextMenuLabel`.

## Block API

Application-shaped compositions built from the components above.

## SignInForm

Copy `sign-in-form.tsx` and its sibling `auth-form-footer.tsx` from
[`apps/showcase/catalog/templates/auth/`](../apps/showcase/catalog/templates/auth), then:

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
[`apps/showcase/catalog/templates/auth/`](../apps/showcase/catalog/templates/auth), then:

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

## BottomNav

```tsx
import { BottomNav } from '@thewhileloop/whileui';

<BottomNav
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

Pass `icon` as a function of `{ active, color }` so the icon takes the tab's colour: an
icon font needs a colour value, not a class, so a fixed-colour element stays grey on the
active tab. `BottomNav`, `FloatingBottomNav` and `TabBar` all accept it, and a plain
element still works. Selection is shown by colour alone. Inside `AppShell` the shell's
safe area pads the bottom inset. A bar at the foot of the screen with nothing under it,
such as expo-router's `tabBar`, takes `safeArea`: the home indicator's strip then stands
for the space under the labels, as on the system's own bar.

An app's one main action, such as booking a class, goes in the bar as `action`: a circle
between two halves of the tabs, so it never covers a row the way a floating button does.
It is a button beside the tablist, named by its `label`; give the bar an even number of
items.

```tsx
<BottomNav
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

An item's `badge` draws a count on the icon's top-right corner (`99+` above 99); a longer
count grows away from the icon. The count is part of the tab's name ("Inbox, 12").

On iOS the bar carries the tab bar trait the system's own bar has, which is what lets
VoiceOver announce each item as a tab and give its place; `Tabs` does the same. An item's
`testID` finds the tab in a UI test even where a heading shares its label;
`FloatingBottomNav` and `TabBar` items take it too.

With expo-router, draw it as the `Tabs` navigator's `tabBar` with `tabsFromRouter` from
[`@thewhileloop/whileui/expo-router`](#expo-router). The navigator's own bar does not
follow the theme and agents cannot operate it; this one does both.

<!-- api:BottomNav -->

| Prop                     | Type                    | Default | Description                                                                                                                                                                                                                                |
| ------------------------ | ----------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| items (required)         | `BottomNavItem[]`       | —       |                                                                                                                                                                                                                                            |
| value (required)         | `string`                | —       | Key of the selected item.                                                                                                                                                                                                                  |
| onValueChange (required) | `(key: string) => void` | —       | Called with the key of the item the user chose.                                                                                                                                                                                            |
| safeArea                 | `boolean`               | `false` | Pads the bar for the home indicator, for a bar at the foot of the screen with nothing under it, such as expo-router's `tabBar`. Leave it off inside `AppShell`, whose safe area pads it already.                                           |
| action                   | `BottomNavAction`       | —       | The app's main action, drawn as a circle in the middle of the bar, so it never covers the screen as a floating button does. A button beside the tabs, not one of them; give the bar an even number of items so it sits between two halves. |
| className                | `string`                | —       |                                                                                                                                                                                                                                            |

Also accepts the props of `ViewProps`.
<!-- /api:BottomNav -->

On a wide screen the tabs keep a maximum width and centre in the bar, as a tablet's own bar
does; a phone's tabs are narrower than the cap, so nothing changes there.

## SideNav

The same places down the left edge, for a window wide enough to spare it: the desktop and
tablet form of `BottomNav`. It takes the same `items`, `value`, `onValueChange` and
`action`, and gives agents the same control, so their steps work at any width. The main
action becomes a full button above the places, with its `label` as its text; `header` sits
above everything, such as the app's mark.

`useNavLayout()` answers which one the window has room for: `bar` below 1024px, `rail`
from there. Choose between the two with it:

```tsx
import { BottomNav, SideNav, useNavLayout } from '@thewhileloop/whileui';

function AppNav(props: NavProps) {
  return useNavLayout() === 'rail' ? (
    <SideNav safeArea {...props} />
  ) : (
    <BottomNav safeArea {...props} />
  );
}
```

With expo-router, put the navigator's bar where the rail goes with `useTabBarPosition()`
from [`@thewhileloop/whileui/expo-router`](#expo-router).

<!-- api:SideNav -->

| Prop                     | Type                    | Default | Description                                                                                                             |
| ------------------------ | ----------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------- |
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

The root every app sets up, once, around its navigator: `FontProvider` when you pass
`fonts`, `MotionProvider`, `ToastProvider` with its `ToastContainer`, and `PortalHost`,
in the order they need. The parts stay exported for a root that needs another order.

- Your own providers go inside it, so they can raise toasts.
- A provider that portalled content reads goes outside it. A `Select`, `Popover`, `Tooltip`
  or `HoverCard` draws in the portal host and sees only the providers above it, so a query
  client that a `Popover`'s content uses must wrap `WhileUIProvider`.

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

<!-- /api:WhileUIProvider -->

## AppShell

Layout shell for full-screen pages. Keep the header and navigation mounted and swap only
the content with `loading` and `skeleton`.

```tsx
import { AppShell, PageSkeleton } from '@thewhileloop/whileui';

<AppShell
  header={<Header title="Settings" />}
  bottomNav={<BottomNav items={tabs} value="settings" onValueChange={setTab} />}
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

Use one keyboard-aware root for the screen, then place the composer in a bottom dock. Feed
the dock height into the scroll content inset so the last item remains visible.

`KeyboardAwareScreen` is for a screen with controls docked to its bottom edge. It
shortens itself by the keyboard on iOS and Android, so a `DockedInput` pinned to its
bottom edge rises above the keyboard. It does not scroll, and it is the wrong root for a
form: use `KeyboardAwareScrollView` below.

Inside a WhileUI `Sheet` or `Dialog`, which lift themselves above the keyboard, it does
nothing. While the keyboard is up, `DockedInput` and `SmartInput` drop the home
indicator's inset, which the keyboard covers.

Known limit: inside a native iOS sheet (a `pageSheet` modal, or a stack screen presented
as a modal) a docked bar stops short of the keyboard by the sheet's distance from the top
of the screen. `KeyboardAvoidingView`, which this wraps, cannot see where iOS placed the
sheet. Put a docked composer on a full screen or in a WhileUI `Sheet`, or pass that
distance as `keyboardVerticalOffset`.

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

- On iOS the native scroll view insets its content by whatever the keyboard covers and
  scrolls the field into view.
- On Android, where an edge-to-edge app's window does not shrink for the keyboard, the
  scroll view ends at the keyboard's top edge, measured on screen so a header above it
  counts, and scrolls the focused field above the keyboard once it is up.
- Inside a WhileUI `Sheet` or `Dialog`, which lift themselves above the keyboard, it takes
  no keyboard inset of its own, and the surface scrolls the focused field into view.

A form scrolls in this in place of `KeyboardAwareScreen`, never inside one: both would
avoid the keyboard, and `KeyboardAwareScreen` misjudges it inside a native iOS sheet (see
the known limit above).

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
- `placeholderExamples` rotates through example prompts after `placeholderPrefix`, which
  stays put: each character is typed every `placeholderTypingInterval` ms, the whole
  example holds for `placeholderPauseDuration` ms, and each is cleared every
  `placeholderClearInterval` ms. It holds still with reduced motion.

The field starts one line tall and grows with what is typed up to `smartInputMaxHeight`,
on the web as well; the slots stay on the last line. In a `card`, the text starts just past
a slot's glyph and focus colours the card's border; in a `bar`, the field's own border.
Pass slots that are `size="icon"` buttons so one line sits on their centre line.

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

`ChatConversation` is the low-level viewport for custom conversation screens. Its content
keeps to a column on wide windows, follows new or streaming output while the reader is
near the bottom, and stops following once the reader scrolls up. Compose it with
`SmartInput`; the application owns message data, streaming, tools, approvals and sources.

It is a `ScrollView` for a bounded active transcript. Paginate or window older messages,
and use a virtualised list when the full history can grow without a bound.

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
with a send button. Use `renderMessage` for Markdown, code, tool calls, reasoning or
sources, and `loadingIndicator` for streaming feedback.

Until the first message, `emptyTitle` and `emptyDescription` sit in the middle of the
conversation and `suggestions` sit in one row just above the composer, where the thumb is;
the row scrolls and fades when the chips do not fit (`ChatSuggestions`). On a wide window
the composer and the suggestions keep to the conversation's column.

`Chat` lifts its composer above the keyboard on iOS and Android by the part of the keyboard
that covers it, measured where Chat sits on screen, so a header or safe-area inset above it
needs no offset. Inside a `Sheet` or `Dialog` the surface lifts it instead.

Chat never clears `value`: your `onSend` does, when it suits. A send that returns a
promise keeps the send button busy until it settles, so a second tap cannot send twice; a
rejection is caught and the button is ready to send again, so show why it failed. A
`rightSlot` replaces the built-in send button, and with it that busy state.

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

These are explicit subpaths so the root package remains independent of a Markdown
parser. Install `markdown-it` only in applications that render Markdown.

```tsx
import { Markdown } from '@thewhileloop/whileui/markdown';
import { CodeBlock } from '@thewhileloop/whileui/code';

<>
  <Markdown onLinkPress={openLink}>{assistantText}</Markdown>
  <CodeBlock code={source} language="TypeScript" actions={<CopyButton />} />
</>;
```

`Markdown` supports headings, paragraphs, emphasis, links, lists, quotes, rules, inline
code, and fenced code. It never opens links or writes to the clipboard itself:
`onLinkPress` and `codeActions` keep those capabilities in the application. `CodeBlock`
is dependency-free and accepts an application-owned `actions` slot. Its header reads as
"TypeScript code" to a screen reader, and the code reads as itself.

## Expo Router

`@thewhileloop/whileui/expo-router`, for apps routed with expo-router, an optional peer that
such an app already has. A navigator's own tab bar is not a WhileUI control, and a
navigator keeps the screens it is not showing mounted; these two pieces make an agent see
what a person sees.

`tabsFromRouter(props)` turns the props expo-router passes a `tabBar` into the tabs, the
active one and an `onValueChange` for `BottomNav`, `FloatingBottomNav` or `TabBar`. A press
emits `tabPress` as the navigator's bar does, so a screen can still stop the switch or pop
its stack to the top. Tabs are selected by route name, so an agent asks for `settings`, not
a generated key. Give the bar `safeArea`, since the bottom inset was the navigator's own
bar's to pad. Each tab keeps its place when you leave it, as on iOS, and a second press on
the tab showing returns its stack to the top, for an agent's `select` of it too; for tabs
that open on their first screen every time, set `popToTopOnBlur: true` in the navigator's
`screenOptions`.

A tab whose screen is a `Stack` names its first screen as the stack's anchor:
`export const unstable_settings = { anchor: 'index' }` in that stack's `_layout.tsx`. A
link straight to a screen inside it (a reload on the web, a deep link, a notification)
otherwise builds the stack from that one screen, so returning to the top, by leaving the
tab with `popToTopOnBlur` or pressing it again, lands on the linked screen and Back has
nowhere to go.

On a wide window, draw a `SideNav` instead of the bar (`useNavLayout()`), and pass
`useTabBarPosition()` as the navigator's `tabBarPosition` so the rail sits beside the
screens rather than under them. Both read the same breakpoint.

`focusedScreenLayout` is each navigator's `screenLayout`: it hides from agents the controls
of every screen not in focus, the tab you left and the screen under the one on top.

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
  While it runs, Save is busy and a second tap does nothing.
- Once `onSave` resolves, the route leaves without asking, even though `dirty` is still
  true. A rejection keeps the guard, since the input is still unsaved.
- A form that stays open after saving passes `dirty={false}` once the saved input is its
  new baseline; the guard returns with the next edit.

<!-- api:FormModalRoute -->

| Prop                | Type                          | Default    | Description                                                                                                                                                                                                                             |
| ------------------- | ----------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| holdToasts          | `boolean`                     | `true`     | Toasts raised by the save wait until the route has gone, so one thing moves at a time and the toast is not missed behind the closing modal. False shows them as they are raised, for an app that wants the toast with the save itself.  |
| className           | `string`                      | —          |                                                                                                                                                                                                                                         |
| title (required)    | `string`                      | —          |                                                                                                                                                                                                                                         |
| subtitle            | `string`                      | —          |                                                                                                                                                                                                                                         |
| leftSlot            | `React.ReactNode`             | —          | Replaces the Cancel button.                                                                                                                                                                                                             |
| rightSlot           | `React.ReactNode`             | —          | Replaces the Save button.                                                                                                                                                                                                               |
| onClose             | `() => void`                  | —          | Draws a Cancel text button that calls this.                                                                                                                                                                                             |
| closeLabel          | `string`                      | `'Cancel'` |                                                                                                                                                                                                                                         |
| dirty               | `boolean`                     | `false`    | The form holds input that Cancel would throw away: Cancel asks first. Under expo-router, `FormModalRoute` also asks before a swipe down or Back leaves.                                                                                 |
| onSave              | `() => void \| Promise<void>` | —          | Draws a primary Save button that calls this. A returned promise holds the form as `saving` does until it settles, so a second tap cannot save twice; a rejection leaves the form as it was, to save again. Show why it failed yourself. |
| saveLabel           | `string`                      | `'Save'`   |                                                                                                                                                                                                                                         |
| saveDisabled        | `boolean`                     | —          | Disable Save, for a form that is not ready to submit.                                                                                                                                                                                   |
| loading             | `boolean`                     | —          | Draws a spinner in place of the form, while its data loads.                                                                                                                                                                             |
| saving              | `boolean`                     | —          | Save shows its spinner and is busy; Cancel and scrolling wait.                                                                                                                                                                          |
| loadingSpinnerColor | `string`                      | —          | The loading spinner's colour, as hex: `ActivityIndicator` takes no OKLCH.                                                                                                                                                               |
| scrollEnabled       | `boolean`                     | —          |                                                                                                                                                                                                                                         |
| children (required) | `React.ReactNode`             | —          |                                                                                                                                                                                                                                         |

Also accepts the props of `FormModalScreenProps`.
<!-- /api:FormModalRoute -->

A toast raised during the save waits until the route has unmounted, so it appears after
the modal has gone, not over it while it slides away. It shows at once when the save
fails, and after a second when the route stays open; `holdToasts={false}` shows it as it
is raised. Raise one only for an outcome the screen it returns to does not show
([When to use a toast](#when-to-use-a-toast)).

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

A small chart set for dashboards and summaries: a line over time, bars side by side, parts
of a whole, a sparkline and a progress ring. They draw with `react-native-svg`, an optional
peer, so they live on their own subpath and an app without charts installs nothing extra.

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

Each chart draws itself in once as it appears (instantly when motion is reduced) and
takes its colour from the theme's primary unless given one. To a screen reader a chart is
one image named by a summary of its data, such as "Line chart, 12 values, highest $73,328
at Nov, lowest $58,200 at Dec, from $58,200 to $73,328."; pass `formatValue` so amounts
are read as money, or `accessibilityLabel` to say it better. `ProgressRing` is a progress
bar with its percentage as its value. `DonutChart` colours its segments in steps from the
primary; `useDonutColors(segments)` returns them for a legend, and a segment's own `color`
wins. A segment of zero or less is no part of the whole: it is not drawn and not read.
`BarChart` grows a bar up from zero for a value above it and down for one below. Line and
bar charts measure their width from layout, so they fill their container; pass `width` to
fix it.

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

The skeleton returns whenever the primary image starts loading again. A failed primary
source switches to `fallbackSource` when supplied without re-entering a primary/fallback
loop. A new `source` (another `uri`) starts over from the skeleton, even after an earlier
source fell back.

## DatePickerModal / DatePickerInline / DateRangePickerModal / TimePickerModal

The date pickers come from `@thewhileloop/whileui/datepicker` and draw their calendar with
`react-native-calendars`, an optional peer: install it only if you import that entry
(`npx expo install react-native-calendars`). `TimePickerModal` needs nothing extra and is
in the root entry.

The calendar follows the light or dark theme through `useCalendarTheme`. To set its
colours yourself, pass `theme` with React Native colour strings (hex, rgb, hsl or named).
`CalendarTheme` maps to react-native-calendars' `Theme`, including `arrowColor`,
`disabledArrowColor` and the font keys.

- **DatePickerModal**: a field-like trigger that opens a calendar in a bottom sheet. Use
  `DatePickerTrigger` as the trigger.
- **DatePickerInline**: a calendar inside the page, for a form or a dashboard.
- **DateRangePickerModal**: picks a start and an end, marking the days between. Use
  `DateRangePickerTrigger` as the trigger.
- **TimePickerModal**: hour and minute wheels (plus AM/PM under a 12-hour `hourCycle`) in
  the same bottom sheet, so a form's date and time fields open the same way. `value` is
  always `HH:MM` in 24-hour form. `minuteStep` is rounded to a whole number from 1 to 30,
  and a `value` between two of its minutes opens on the earlier one, which Done saves.
  Each wheel is one adjustable element for assistive technology and the keyboard, and
  selects the row it comes to rest on, on the web as well. Use `TimePickerTrigger` as the
  trigger.

Each modal's draft starts from `value` every time it opens; a cancel discards it. The
trigger stays on the page while the sheet is open, so on the web focus returns to it when
the sheet closes.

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

An `onConfirm` (or an action's `onPress`) that returns a promise keeps the sheet open
until it settles: its button shows it is busy, the others and the backdrop wait, and a
rejection stays open with the error's message under the description. A plain function
closes the sheet at once. `description` takes a string, drawn as muted text, or any
content. `destructive` is on by default. For when to use it, see
[Choosing a confirmation](#choosing-a-confirmation).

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

On iOS and Android it follows a pull down, on the UI thread: it closes when released past
a third of its height or on a quick flick, and springs back otherwise, while the backdrop
lightens with the pull. A pull that starts in `SheetContent` scrolls the content until it
reaches the top and only then moves the sheet, and pushing back up hands the scroll back.
The backdrop, Android back and the close button still close it, so nothing depends on the
gesture. The web closes on Escape and a click outside instead.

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

`SheetContent` is a `ScrollView` and accepts its props. It enables nested scrolling and
keeps taps on inputs while the keyboard is open (`keyboardShouldPersistTaps="handled"`).
Your `contentContainerStyle` is merged after the default padding. Tapping the backdrop
closes the sheet; a drag across the backdrop does not, so a missed scroll never dismisses
it. A Select, Popover or confirmation Dialog placed inside the sheet opens above it, and
back or Escape closes that inner layer before the sheet.

The keyboard, on iOS and Android:

- The sheet rises with the keyboard, footer included, so a field and the buttons under it
  stay in sight. It moves on the keyboard's own duration, and jumps when motion is
  reduced.
- Its height stops below the status bar, so the header stays on screen and `SheetContent`
  scrolls; once the sheet has arrived, the focused field is scrolled into view.
- A `KeyboardAwareScrollView`, `KeyboardAwareScreen` or `Chat` inside a sheet leaves the
  keyboard to it.
- Opening a sheet blurs the field focused behind it, and closing one closes the keyboard,
  so no field shows a caret without a keyboard. A field with `autoFocus` inside takes
  focus as the sheet opens.
- A sheet opened mid-form passes `returnFocus`: once it has closed, the field that was
  focused when it opened is focused again, with the keyboard. The web keeps the browser's
  own focus handling.
- A pull down with the keyboard up moves the sheet under the keyboard and closes it as
  usual.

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

The heading at the top of a screen's content. `Header` is the app bar; `PageHeader` sits
inside the scroll view under it: a kicker over the title, an optional mark and back
button leading, actions trailing, and anything under the row (tabs, a search field) as
children. The title is announced as a header.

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

A placeholder in the shape of the content to come, from a few presets. Use it in place
of a spinner when the layout is known.

```tsx
import { ContentSkeleton } from '@thewhileloop/whileui';

<ContentSkeleton variant="list" rows={4} />;
```

It draws `PageSkeleton`'s list, card and generic layouts with `padding="sm"`; reach for
`PageSkeleton` directly to change the padding or add a header.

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

A screen led by a picture: the hero fills the top of the screen under the status bar, the
content rises over it on a sheet with rounded top corners, and a compact bar with the title
takes over once the hero has scrolled away. The hero drifts at half the scroll speed and,
pulled down, stretches from the top of the screen to stay under the sheet; under reduced
motion it moves with the page.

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

- The `overlay` sits on a soft gradient at the bottom of the hero, so light text reads on
  any photograph; the gradient is a style, with no gradient package. The overlay pads its
  own sides, to line up with the content below.
- The compact bar repeats the title, so it is hidden from screen readers: the overlay's
  title is the one they meet.
- The hero is drawn behind the scroll view and never takes a touch; put controls in
  `leading` and `trailing`, which float over the hero and the bar.
- `onScrollDirectionChange` fires on a change of direction, not every frame, for a
  floating control that shrinks while the reader scrolls down.

<!-- api:HeroScrollView -->

| Prop                    | Type                                  | Default | Description                                                                                                                                                                                                       |
| ----------------------- | ------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| hero (required)         | `React.ReactNode`                     | —       | The picture, edge to edge under the status bar: usually an image filling its box. It drifts at half the scroll speed and stretches when pulled down; with reduced motion it moves with the page.                  |
| heroHeight              | `number`                              | `0.62`  | The hero's height: a fraction of the window's height, or points.                                                                                                                                                  |
| overlay                 | `React.ReactNode`                     | —       | Laid on the bottom of the hero over a soft gradient, and scrolled with the page: the screen's title, a line under it. Light text reads on the gradient. It pads its own sides, to line up with the content below. |
| scrim                   | `boolean`                             | `true`  | The gradient under `overlay`, in the hero's darkest tone.                                                                                                                                                         |
| title                   | `string`                              | —       | Shown in a bar across the top once the hero has scrolled away, so the reader keeps their place. It repeats the title, so it is hidden from screen readers.                                                        |
| leading                 | `React.ReactNode`                     | —       | Floating controls in the top corners, over the hero and over the bar: back, share.                                                                                                                                |
| trailing                | `React.ReactNode`                     | —       |                                                                                                                                                                                                                   |
| onCompactChange         | `(compact: boolean) => void`          | —       | Called when the bar appears (`true`) or goes (`false`), to switch the status bar.                                                                                                                                 |
| onScrollDirectionChange | `(direction: 'up' \| 'down') => void` | —       | Called when the reader changes scroll direction: `down` to read, `up` to look back. For a floating control that shrinks while reading. Called on a change, not every frame.                                       |
| sheetClassName          | `string`                              | —       | Classes for the sheet the content sits on.                                                                                                                                                                        |
| children (required)     | `React.ReactNode`                     | —       |                                                                                                                                                                                                                   |
| className               | `string`                              | —       |                                                                                                                                                                                                                   |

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

Also accepts the props of `ScrollViewProps`.
<!-- /api:PullToRefreshScrollView -->

The scroll view owns the refresh gesture; don't pass `refreshControl`. Inside a `Sheet` or
`Dialog` it leaves the keyboard to the surface, as `KeyboardAwareScrollView` does. It bounces even
when content is shorter than the screen, so a short list can still be pulled. Screen
reader users get the same refresh as a Refresh accessibility action, since they
cannot pull. It is ignored while `refreshing` is true, and any `accessibilityActions` you
pass are kept. An `onRefresh` that rejects is caught; `refreshing` stays yours to turn off,
and showing why is yours too.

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

The in-flow counterpart of `EmptyState` and `ErrorState` for a section that is still
fetching. The spinner is named for assistive technology by `label` (default "Loading").

<!-- api:LoadingState -->

| Prop      | Type                        | Default     | Description                                                                    |
| --------- | --------------------------- | ----------- | ------------------------------------------------------------------------------ |
| label     | `string`                    | —           | Read by assistive technology as the spinner's name; shown under it when given. |
| size      | `'sm' \| 'default' \| 'lg'` | `'default'` |                                                                                |
| className | `string`                    | —           |                                                                                |

Also accepts the props of `ViewProps`.
<!-- /api:LoadingState -->

## ProfileHeader

Copy from [`apps/showcase/catalog/templates/profile/profile-header.tsx`](../apps/showcase/catalog/templates/profile/profile-header.tsx), then:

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

## SettingsSection / SettingsItem

Copy from [`apps/showcase/catalog/templates/profile/`](../apps/showcase/catalog/templates/profile), then:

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

An `onUpgrade` that returns a promise keeps Upgrade busy until it settles; a rejection is
caught and Upgrade is ready again, so show why it failed.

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

Pass `children` to show the locked content dimmed behind the upgrade prompt. An
`onUpgrade` that returns a promise keeps the button busy until it settles; a rejection is
caught and the button is ready again, so show why it failed.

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

A two-segment `SegmentedControl` underneath: a radio group with one Tab stop and the
arrow keys, read-only without `onValueChange`. It passes its other props to the control.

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

Closes from the backdrop, an item, Android back or Escape on web. It is hosted in a modal
on every platform, so keyboard focus stays inside it while it is open. The row for `value`
is the current page on the web (`aria-current="page"`) and selected on iOS and Android, so
a screen reader names the screen showing.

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
it directly only in a root that does not use `WhileUIProvider`, or around a preview.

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

Multi-line text input. It grows with its text, and while focused inside a
`KeyboardAwareScrollView`, `SheetContent` or `FormModalScreen` it keeps its newest line
above the keyboard. Return
adds a line; in a `useFocusChain` form, give it `field(name, { multiline: true })`.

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

A label for a control outside a `FormField`. Inside one, use `FormLabel`, which also names
the field for assistive technology.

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

A button that stays on or off. Put words in `ToggleText`. For an icon, pass a function: it
gets `{ pressed, color }`, and `color` is what the text would use, so the icon turns light
on the accent fill as the text does. An icon font takes a colour value, not a class, so an
icon with a fixed colour stays dark there. `ToggleGroupItem` takes the same function.

```tsx
import { Toggle } from '@thewhileloop/whileui';

<Toggle accessibilityLabel="Bold">
  {({ color }) => <Feather name="bold" size={16} color={color} />}
</Toggle>;
```

A sun and moon theme button is a `Toggle` too, pressed while dark, so it keeps one name,
screen readers hear its state, and an agent sets it with `set(true)`. A button whose label
flips between "Switch to dark" and "Switch to light" has neither. Drawn plain, with
`bg-transparent` in place of the pressed fill, the icon takes the page's colour rather
than the one `Toggle` hands it, which is meant for the fill:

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

A row of toggle items. `type="single"` is a radio group: one item is checked, and a
screen reader says which. `type="multiple"` is a set of toggle buttons, each pressed or
not. For choice chips, add `flex-wrap` so they flow onto the next line.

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
field in it keeps its state, and closed it takes no touches, is hidden from screen
readers, and leaves the layout and the Tab order once its fade has finished.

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

| Prop                     | Type                      | Default                | Description                                     |
| ------------------------ | ------------------------- | ---------------------- | ----------------------------------------------- |
| items (required)         | `FloatingBottomNavItem[]` | —                      |                                                 |
| value (required)         | `string`                  | —                      | Key of the selected item.                       |
| onValueChange (required) | `(key: string) => void`   | —                      | Called with the key of the item the user chose. |
| className                | `string`                  | —                      |                                                 |
| frosted                  | `boolean`                 | `false`                | Enable the optional frosted overlay.            |
| blurIntensity            | `number`                  | medium preset          | Override blur amount directly.                  |
| blurTintToken            | `FrostedTintToken`        | `'surfaceTranslucent'` | Tint token used for frosted mode.               |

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

`onClose` and `onSave` draw text buttons; `leftSlot` and `rightSlot` replace them. Each
side keeps the width its button needs and the title truncates between them. While
`saving`, both buttons are disabled, the body does not scroll, and Save shows a spinner;
nothing is added under the header to push the form down. An `onSave` that returns a promise
does the same until it settles, so a second tap cannot save twice; a rejection is caught
and the form is ready to save again, so show why it failed.

Pass `dirty` while the form holds input it has not saved: Cancel then asks "Discard
changes?" before calling `onClose`. A screen that is a whole expo-router route uses
`FormModalRoute` from `@thewhileloop/whileui/expo-router` instead, which also asks before
a swipe down, Android back or the browser's back leaves.

<!-- api:FormModalScreen -->

| Prop                | Type                          | Default    | Description                                                                                                                                                                                                                             |
| ------------------- | ----------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| className           | `string`                      | —          |                                                                                                                                                                                                                                         |
| title (required)    | `string`                      | —          |                                                                                                                                                                                                                                         |
| subtitle            | `string`                      | —          |                                                                                                                                                                                                                                         |
| leftSlot            | `React.ReactNode`             | —          | Replaces the Cancel button.                                                                                                                                                                                                             |
| rightSlot           | `React.ReactNode`             | —          | Replaces the Save button.                                                                                                                                                                                                               |
| onClose             | `() => void`                  | —          | Draws a Cancel text button that calls this.                                                                                                                                                                                             |
| closeLabel          | `string`                      | `'Cancel'` |                                                                                                                                                                                                                                         |
| dirty               | `boolean`                     | `false`    | The form holds input that Cancel would throw away: Cancel asks first. Under expo-router, `FormModalRoute` also asks before a swipe down or Back leaves.                                                                                 |
| onSave              | `() => void \| Promise<void>` | —          | Draws a primary Save button that calls this. A returned promise holds the form as `saving` does until it settles, so a second tap cannot save twice; a rejection leaves the form as it was, to save again. Show why it failed yourself. |
| saveLabel           | `string`                      | `'Save'`   |                                                                                                                                                                                                                                         |
| saveDisabled        | `boolean`                     | `false`    | Disable Save, for a form that is not ready to submit.                                                                                                                                                                                   |
| loading             | `boolean`                     | `false`    | Draws a spinner in place of the form, while its data loads.                                                                                                                                                                             |
| saving              | `boolean`                     | `false`    | Save shows its spinner and is busy; Cancel and scrolling wait.                                                                                                                                                                          |
| loadingSpinnerColor | `string`                      | —          | The loading spinner's colour, as hex: `ActivityIndicator` takes no OKLCH.                                                                                                                                                               |
| scrollEnabled       | `boolean`                     | `true`     |                                                                                                                                                                                                                                         |
| children (required) | `React.ReactNode`             | —          |                                                                                                                                                                                                                                         |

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

A screen that fails to load should never leave someone with only "Try again": a deleted
class or an expired invite stays failed however often they retry. Give a full-screen error
a `secondaryAction` that leaves, as `EmptyState` takes one. An `onRetry` that returns a
promise keeps "Try again" busy until it settles; a rejection is caught and the button is
ready again, so say why on the screen.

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

`LoadingState` filling the screen on the background colour, for a screen with no data yet.
The `message` names the spinner for assistive technology and shows under it.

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

Rows grouped under a heading wherever the section changes: a month, a day, a letter. With
every row in one section it draws no heading, which would only repeat what the reader can
see. Headings are headers, so a screen reader can jump between them. Every item renders,
so use it for a bounded list such as one page of results; use React Native's virtualised
`SectionList` for a list that can grow without limit.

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

"83 total · Previous · Page 2 of 4 · Next" under a paged list. It draws nothing when there
is one page, disables Previous and Next at the ends, and announces the new page after a
press. The buttons are named "Previous page" and "Next page"; change the words with
`previousLabel` and `nextLabel`.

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

An `onCheckout` that returns a promise holds the button as `loading` does until it
settles, so a second tap cannot place a second order; a rejection is caught and the button
is ready again, so show why it failed.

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
