# Catalog looks

The component catalog (`apps/catalog`) ships seven looks. A look changes the
theme every component reads and the catalog's frame around the demos. The demos stay the
same, so switching looks shows every component reading one token contract under seven
themes.

## What a look is

| Part    | Where                         | What it holds                                                     |
| ------- | ----------------------------- | ----------------------------------------------------------------- |
| Palette | `themes/palette.ts`           | Seed colours, overrides and visual tokens, as a `ThemePreset`     |
| Type    | `themes/fonts.ts`             | The text face every component uses, and the chrome's display face |
| Picture | `themes/art.ts`, `assets/art` | Generated artwork, with a night version for a light piece         |
| Shell   | `shell/shells/<look>.tsx`     | Backdrop, chrome, navigation skin, cover and section frame        |

`bun run theme` turns the palettes into `theme.generated.css`: one Uniwind variant per look
and scheme (`paper-light`, `paper-dark`, and so on). `metro.config.js` lists the same names
in `extraThemes`, because Uniwind compiles only the variants it is told about.
`shell/theme.tsx` sets the variant for the chosen look and scheme, and loads the look's
fonts into `FontProvider` the first time it is chosen.

## The seven

| Look     | Genre                | Type                             | Surface                                     | Signature                                       |
| -------- | -------------------- | -------------------------------- | ------------------------------------------- | ----------------------------------------------- |
| Paper    | Swiss specimen sheet | Inter Tight, Bricolage Grotesque | Flat, hairlines, dot grid                   | Poster-red numeral and square marker            |
| Atelier  | Magazine spread      | Geist, Instrument Serif          | Sharp corners, real shadows                 | Serif headline, italic deck, margin headings    |
| Dusk     | Poster over a photo  | Inter Tight, Instrument Serif    | Clear and dimmed glass, real blur on device | ASCII-dithered dusk photograph, never veiled    |
| Tungsten | Instrument panel     | Space Grotesk, Space Mono        | Milled pockets, amber glow                  | Monospace legends and an indicator dot          |
| Grain    | Film still           | Geist, Space Grotesk             | Matte prints                                | Grain over everything, sprockets, frame numbers |
| Mono     | Brutalist print      | Space Mono                       | Square, two-pixel rules, hard shadows       | Black band, inverted active row                 |
| Bloom    | Cut paper            | Urbanist                         | Paper cards, coloured shadows               | Scalloped paper edge, tilted title tag, bounce  |

## Rules

- **Never a line box shorter than the type.** The web lets glyphs overflow their line box;
  iOS and Android clip them. Display sizes use a line height of at least 1.1.
- **A light picture needs a night version.** A bright picture faded into a dark page
  leaves a smear across the top of the screen.
- **Glass comes from a registered BlurView.** The app registers expo-blur on iOS and
  Android; the web uses the library's CSS backdrop blur.
- **Check every look on a device.** Clipped glyphs, a native module version mismatch and
  an unresolved blur module show only on a simulator or emulator, never on the web.
- **Metro with `CI=1` does not watch files.** A scripted session that sets it keeps serving
  the first bundle.

## Adding a look

1. Add its palette to `themes/palette.ts` and its key to `ThemeKey`. Run `bun run theme`
   and fix any contrast pair it reports.
2. Add its fonts to `themes/fonts.ts` and the packages to `package.json`.
3. Add its name to `THEMES` in `metro.config.js`.
4. Generate its picture, and a night version if it is light, as WebP under `assets/art`,
   and list them in `themes/art.ts`. Abstract or photographic, no text, nothing
   third-party.
5. Write `shell/shells/<look>.tsx` against the `LookShell` contract in
   `shell/shells/types.ts`, using the shared parts in `shell/shells/parts.tsx`, and register
   it in `shell/shells/index.ts`.
6. Screenshot it at 390 and 1280 in light and dark with `bun run snap`, then on an iOS
   simulator and an Android emulator.
