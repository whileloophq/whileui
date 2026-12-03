/**
 * A caller's class must beat the theme's value for the same property
 * (`docs/guidelines/controls.md`). A component that sets radius, height, padding or type
 * size inline from a token recipe, without `withoutClassOverrides`, silently ignores
 * `rounded-full` or `text-[17px]` from its caller: Uniwind applies inline style after
 * `className`, and nothing errors.
 *
 * This is the static half of that rule, and it is coarse: it works per file, so one
 * `withoutClassOverrides` anywhere clears a file that leaves another token style bare.
 * The colocated tests and `lib/class-sweep.test.tsx`, which render a part with a class
 * and read the style back, prove the behaviour; this catches a file that never adopted
 * the pattern at all.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = join(fileURLToPath(import.meta.url), '..', '..', 'packages', 'ui', 'src');

/** Calls and reads that put a token value inline: the recipes, and `visual.radius…` and
 * the like read straight off the token set. */
const RECIPE =
  /\b(?:controlRecipe|fieldRecipe|surfaceRecipe|surfaceRadius|surfacePadding|typographyStyle|useControlRecipe|useFieldRecipe|useSurfaceRecipe|useTypography)\(|\bvisual\.(?:radius|control|surfacePadding|borderWidth|fontSize)\w*/;

/**
 * A file whose token styles all sit on parts the caller cannot put a class on says so,
 * with the reason, on one line: `// class-overrides: none -- <reason>`.
 */
const EXEMPT = /\/\/ class-overrides: none -- \S/;

/** True when a source sets a token style inline and never hands it to the override helper. */
export const skipsOverrides = (source) =>
  RECIPE.test(source) && !source.includes('withoutClassOverrides') && !EXEMPT.test(source);

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return files(full);
    return /\.tsx$/.test(entry.name) && !/\.test\.tsx$/.test(entry.name) && !full.includes('/test/')
      ? [full]
      : [];
  });
}

test('a recipe without the override helper is caught; with it, or with no recipe, it is not', () => {
  assert.equal(skipsOverrides('const s = controlRecipe(visual, size);'), true);
  assert.equal(
    skipsOverrides('withoutClassOverrides(controlRecipe(visual, size), className)'),
    false
  );
  assert.equal(skipsOverrides('const s = useThemeColors();'), false);
  assert.equal(
    skipsOverrides(
      '// class-overrides: none -- only the inner label is styled\nconst s = typographyStyle(visual, "label");'
    ),
    false
  );
  assert.equal(
    skipsOverrides('// class-overrides: none --\nconst s = typographyStyle(visual, "label");'),
    true
  );
});

test('no file sets a token style a class cannot beat', () => {
  const found = ['components', 'blocks', 'behavior', 'parts', 'lib']
    .flatMap((dir) => files(join(SRC, dir)))
    .filter((file) => skipsOverrides(readFileSync(file, 'utf8')))
    .map((file) => relative(SRC, file))
    .sort();

  assert.deepEqual(
    found,
    [],
    'Pass the token style through withoutClassOverrides(tokenStyle, className), caller style last, or add `// class-overrides: none -- <reason>` when no caller class reaches it.'
  );
});
