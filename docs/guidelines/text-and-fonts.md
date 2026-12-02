# Text and fonts

`FontProvider`, Android synthetic bold, line heights, and classes on third-party components.

**Gate:** `packages/ui/src/lib/font-sweep.test.tsx` renders every part that draws words
under an app font; the design check holds the apps to their type scale, and lint bans
React Native's `Text` outside the three files that resolve the font themselves.

Paths under `lib/` are relative to `packages/ui/src/`.

- **Never import React Native's `Text` into a component or an app.** It reads nothing
  from `FontProvider`, so a title, label or menu item drawn with it stays in the system
  font under an app font. Every part that draws words renders WhileUI's `Text` or, like `ButtonText`
  and `Label`, calls `useResolveFontFamily()`, which applies the family via `style` and
  strips font-weight classes so Uniwind does not override it.
- **A `TextInput` reads nothing from `FontProvider` either**, so every field applies
  `useFieldFont()`, given the class on its text: its `style` carries the family and its
  `className` replaces the field's class. Without it a field types in the system font on
  device, and a weight class such as `font-semibold` on `inputClassName` draws regular;
  only web looks right. Gate: `lib/field-font.test.tsx` holds every field to both.
- **Never pass `fontWeight` beside `fontFamily`.** With discrete font files
  (`Nunito_700Bold`) the family name encodes the weight. Passing both on Android triggers
  synthetic bold and distorts B, D, P and R. When changing fonts, update both `--font-sans`
  in `@theme` and the `.font-*` classes in `global.css`.
- **Avoid `leading-none`.** It clips ascenders. Labels use `leading-tight` or
  `leading-snug`.
- **A single-line text field never carries a line height.** On iOS one field's line
  height moves another field's placeholder. Symptom:
  after a sheet with a large amount field closes, a search field on another screen draws
  its placeholder half a line low, clipped by its border; typed text is fine. Cause: React
  Native reuses a text field's native view for the next one to mount, and the reused view
  keeps the line height for its placeholder; `text-5xl` carries one. Fix: a single-line
  field never carries a line height; `Input` and `NumericInput` end their style with
  `SINGLE_LINE_FIELD` (`lib/single-line-field`). Reproduce by opening and closing the
  sheet, then visiting the other screen; a first visit looks right.
- **A class on a third-party component does nothing on device.** Uniwind styles React
  Native's own components only, so `className="h-full w-full"` on expo-image's `Image`
  leaves it with no size: no picture on iOS, while the web looks fine. Size such a component through its own props or `style`.
- **Icons take a colour value from `useIconColors()`.** `@expo/vector-icons` takes a
  colour value, not a class; read the theme's from `useIconColors()` rather than writing
  one.
- **Shrink-to-fit is native only.** `adjustsFontSizeToFit` with `numberOfLines={1}` keeps
  a long figure whole on iOS and Android; React Native Web has no such prop, so the same
  line ends in an ellipsis in a browser. Check a figure at its largest expected value at
  the narrowest web width that ships, and give it room there.
- **A word a container cuts is a defect, not a crop.** A chip cut in half at the window
  edge, or a code block cut mid-key, reads as broken where a fade reads as more to scroll. A row that scrolls sideways is a `ScrollFade`,
  which fades the edge that has more past it (on native, once the app calls
  `registerEdgeFadeMask`) and lists the faded sides in its web scroller's
  `data-edge-fade`. Gate: `e2e/clipped-text.spec.ts` walks every catalog screen in every
  look at 320, 390 and 768px and fails on text an ancestor cuts, unless the text
  ellipsizes itself, a vertical scroller cuts it, or a row cuts it at a side it fades.
  `snap --audit` runs the same check on any screen.
