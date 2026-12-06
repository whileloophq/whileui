# Component contract

Rules for `packages/ui`. The repository rules in the root `AGENTS.md` apply too; the traps
behind these rules are in `docs/guidelines/`.

## Adding, changing or removing an export

1. Export from its own `index.ts` under `src/components/<name>/` or
   `src/blocks/<category>/`, and re-export from `src/index.ts`.
2. Add it to its table in `docs/components.md`; the build reads those tables and fails on
   a name the package does not export.
3. Document its props: a doc comment on each prop, then a `docs/reference.md` section with
   an empty `<!-- api:Name -->` / `<!-- /api:Name -->` pair. `bun run docs:api` fills the
   table from the types; a hand-written table fails the build. A hook or part documented
   inside its family's section is mapped to it in `SECTION_OF` in
   `scripts/build-agent-docs.mjs`; every other export, a helper or a constant, is named
   in the section it belongs to. The build fails on an index entry with no section and on
   an export no doc names.
4. Add a demo to `apps/catalog`, as a product scene with real copy.
5. Declare its maturity in `docs/stability.md`: anything new starts `experimental`
   (`docs/architecture.md` > Maturity and lifecycle).
6. A block that introduces a flow goes in the Flow patterns table in `docs/reference.md`.

Changing a prop: update its doc comment and `@default`, run `bun run docs:api`, update the
demo. Removing: remove it from `docs/components.md`, the reference, the README and the
showcase, leaving no orphan reference. A block extracted from an app is not done until the
app imports it in the same change.

## Theme and tokens

- Components use semantic classes (`bg-background`, `text-foreground`); no theme code in
  the library. Theme switching goes through `useUniwind()` and `Uniwind.setTheme()`, never
  local React state.
- `src/core/` is canonical for token names, types and derivation; it imports nothing
  outside itself and reads no host global (`docs/architecture.md` > The core entry, >
  Tokens). Colours are
  `oklch(L C H)` inside `@layer theme { :root { @variant light/dark { … } } }`. Every
  colour token has a `*-foreground` pair.
- A custom theme defines every token in the contract or components fall back to unstyled
  values with no build error. `themeFromSeeds` builds a complete one; run
  `checkThemeContrast` on any palette before shipping it.
- Radii, control heights and padding come from the preset through the recipes:
  `controlRecipe(visual, size)` for controls, `surfaceRadius(visual, 'lg')` for overlays,
  `surfaceRadius(visual, 'xl')` with `surfacePadding` for cards. Never a literal.
- A component reads its theme once: `useVisualTokens()` and `useThemeColors()` at the top,
  passed to the recipes and to `getFrostedSurface`, because each read costs a pass over
  every variable on the web. `scripts/theme-reads.test.mjs` fails a second read.
- Every inline token style goes through `withoutClassOverrides(tokenStyle, className)` with
  the caller's raw `className`, and the caller's `style` goes last, so a class beats the
  theme's value for the same property. A file with no such part says why:
  `// class-overrides: none -- <reason>`.
- Fonts: React Native needs a family per weight, so every part that draws words renders
  WhileUI's `Text` or calls `useResolveFontFamily()`, every field applies
  `useFieldFont(itsTextClass)` to its style and class, and nothing passes `fontWeight`
  beside `fontFamily`. Never import React Native's `Text`.

## Component patterns

- Variants through `tv()`; export `*Variants` for consumers who extend styles.
- Children that may be strings render through `Text`; elements pass through.
- A parent (Button, Badge, Toggle) provides context so its text part inherits `variant`.
- `asChild`: prefer wrapping in `Pressable` over `cloneElement`; never `asChild` on a `View`.
- Every control renders through `components/pressable`, never React Native's. It derives
  role, Tab stop, focus ring and the 24px web target from its handlers; state goes through
  `aria-*` only, never `accessibilityState`. A control sized by `controlRecipe` takes
  `hitSlop` from `controlHitSlop` beside it; one sized by classes sets its own to reach
  48dp.
- Composite widgets (RadioGroup, SegmentedControl, ToggleGroup, Tabs) take roving focus
  from `@rn-primitives`; single controls (Checkbox, Switch, Toggle, Accordion,
  Collapsible) take role, `aria-*` and Space from the base.
- Overlays host on `parts/overlay-host`, never a bare `Modal`; a panel is a `View` beside one
  `OverlayBackdrop`; every overlay is named by its title (`useOverlayTitleId` or `label`).
- Shadows come from the shared recipe, never `shadow*` props or `elevation`.
- Icon libraries need a concrete colour: `useIconColors()`. Spinner and the fields default
  their native colour props from `useThemeColors()`.
- Safe areas come from `react-native-safe-area-context`, kept bare, with classes on a
  child `View`.
- Focus: `focusRing` on controls, `focusRingInset` inside a track, `focusField` on text
  fields. Never bare `outline-none`.
- Press feedback on everything interactive: `active:bg-*/90` on buttons,
  `active:opacity-70` on nav items, `active:scale-95` on floating elements,
  `active:bg-state-pressed` on menu items and icon buttons. Never `active:bg-accent`.
- Never toggle font weight between states (`docs/guidelines/controls.md`).
- An async callback prop says so in its type: `() => void | Promise<void>`.
- Model phases, not flags: one discriminated union where two booleans could describe an
  impossible state. Derive a controlled value instead of mirroring it into state in an
  effect; latch on a prop change during render. Copy `ref.current` into a local at the top
  of an effect whose cleanup reads it.
- Animation progress and scroll-following live in refs or shared values, never React
  state per frame.

## Platforms

Three questions decide a component's shape, asked per component:

1. **Same primitive everywhere?** One shared file. A cosmetic difference is a `web:` class;
   one small behavioural difference is a `Platform.OS` branch.
2. **Same primitive, different interaction contract** (focus ownership, keyboard,
   dismissal, DOM APIs)? A platform pair (`docs/architecture.md` > Platform contract):
   `.web.tsx` beside the native base file, a `*.platform.test.ts` holding them to one
   signature, the `*Props` in one shared file. The browser suite proves the web half, Jest
   and Maestro the native half.
3. **A capability that does not exist everywhere** (camera, contacts, blur)? Never a
   branch in the library. The component renders the states and the app supplies the
   capability through a prop or a registered adapter, as `registerFrostedBlurView` does.

Prefer a constraint that is inert on the other platform over a branch: `Container` caps
width on web and is a plain `View` on a phone.

## Width and composition

Screens render in `<Container size="lg">`, forms and auth in `sm`; a scroll view puts the
column on `contentContainerClassName`, not on itself. Follow `docs/reference.md` >
Composition grammar: semantic `Text` variants and the three `Surface` levels over one-off
size, radius, shadow and background classes. Do not invent a compound component for a
composition that has not repeated. Blocks are copy-paste compositions on semantic tokens;
components are imported dependencies and must be themeable.
