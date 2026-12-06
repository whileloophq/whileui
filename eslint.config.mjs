import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import jest from 'eslint-plugin-jest';
import tseslint from 'typescript-eslint';

/**
 * One config for the whole workspace. Each package runs `eslint .` from its own
 * directory; ESLint walks up to this file, so the rules are the same everywhere and
 * there is one place to change them.
 *
 * The type-aware rules are enumerated rather than pulled in as a preset. React Native's
 * types hand back `any` often enough that `recommended-type-checked` reports mostly
 * noise, and a lint task people learn to ignore is worse than no lint task.
 */
/**
 * React Native's primitives that WhileUI replaces: its `Text` carries the app font, its
 * `Pressable` the role, focus ring and web target, its overlays the host that layers and
 * names them, `SmartImage` the loading lifecycle. Apps and the library import WhileUI's;
 * each primitive has one or two owner files, which build the replacement.
 */
const PRIMITIVES = {
  Text: "WhileUI's Text, which carries the app font (docs/guidelines/text-and-fonts.md).",
  Pressable:
    "WhileUI's Pressable, which supplies the role, focus ring, web target and Space key. Backdrops use parts/overlay-backdrop.",
  TouchableOpacity: "WhileUI's Pressable with `feedback`.",
  TouchableHighlight: "WhileUI's Pressable with `feedback`.",
  TouchableWithoutFeedback: "WhileUI's Pressable.",
  TouchableNativeFeedback: "WhileUI's Pressable.",
  Modal:
    'Sheet, Dialog or AlertDialog, which host on parts/overlay-host and are named by their title.',
  Image: 'SmartImage, which has a loading, loaded and error lifecycle and alt text.',
};

/** `no-restricted-imports` for every primitive except the ones a file owns. */
function primitivesExcept(...owned) {
  const names = Object.keys(PRIMITIVES).filter((name) => !owned.includes(name));
  return [
    'error',
    {
      paths: names.map((name) => ({
        name: 'react-native',
        importNames: [name],
        message: `Use ${PRIMITIVES[name]}`,
      })),
      patterns: [
        {
          group: ['react-native/Libraries/**'],
          message: "Import from 'react-native' itself, so the primitive rule can see it.",
        },
      ],
    },
  ];
}

/**
 * `react-native-safe-area-context`'s `SafeAreaView` is a native view Uniwind does not wrap,
 * so a class on it compiles and then does nothing on a device (docs/guidelines/uniwind-metro.md).
 */
const SAFE_AREA_CLASS = {
  selector: "JSXOpeningElement[name.name='SafeAreaView'] > JSXAttribute[name.name=/className$/i]",
  message:
    'Uniwind drops classes on SafeAreaView on iOS and Android. Keep it bare (style={{ flex: 1 }}) and put the classes on a child View.',
};

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/build/**',
      '**/node_modules/**',
      '**/.expo/**',
      '**/.delta/**',
      '**/.experiments/**',
      '**/.turbo/**',
      '**/*.generated.*',
      // Uniwind's Vite plugin writes it on every run.
      '**/uniwind-types.d.ts',
    ],
  },

  js.configs.recommended,
  tseslint.configs.recommended,
  reactHooks.configs.flat['recommended-latest'],

  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // A dropped `await` on an RNTL call does not throw — the state update simply never
      // lands and the assertion reads stale UI. This rule is the only thing standing
      // between that and a green suite that proves nothing.
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-misused-promises': 'error',

      // `AGENTS.md` requires replacing deprecated APIs rather than carrying them. This
      // reads the `@deprecated` tag straight from the dependency's types, so an SDK bump
      // surfaces its removals here instead of in a red-screen months later.
      '@typescript-eslint/no-deprecated': 'error',

      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],

      // `interface FooProps extends ViewProps {}` is how a component publishes a named
      // prop type it does not yet extend. Adding a member to satisfy the rule would be
      // worse than the empty body.
      '@typescript-eslint/no-empty-object-type': [
        'error',
        { allowInterfaces: 'with-single-extends' },
      ],

      // `require` is how React Native resolves a bundled asset — an ES import would need
      // the generated `expo-env.d.ts`, which is not checked in.
      '@typescript-eslint/no-require-imports': [
        'error',
        { allow: ['\\.(png|jpg|jpeg|gif|webp|svg)$'] },
      ],

      // Removed in React Native 0.86.
      'no-restricted-properties': [
        'error',
        {
          object: 'StyleSheet',
          property: 'absoluteFillObject',
          message: 'Removed in React Native 0.86. Use StyleSheet.absoluteFill.',
        },
      ],
    },
  },

  // The control contract (`docs/guidelines/controls.md`), enforced. Every
  // defect a consumer reported through 4.4–4.7 was a control that skipped one of these;
  // a rule fails the change instead of waiting for someone to see it.
  {
    files: ['packages/ui/src/**/*.{ts,tsx}'],
    ignores: ['**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-imports': primitivesExcept(),
      'no-restricted-syntax': [
        'error',
        SAFE_AREA_CLASS,
        {
          selector: "JSXAttribute[name.name='accessibilityState']",
          message:
            'Use aria-checked, aria-selected, aria-expanded or aria-disabled. React Native folds them into accessibility state and React Native Web emits them; it dropped the accessibilityState mapping.',
        },
        {
          selector: 'Literal[value=/(^|\\s)outline-none(\\s|$)/]',
          message:
            'A bare outline-none removes the focus indicator (WCAG 2.4.7). Use focusRing, focusRingInset or focusField from lib/focus-ring.',
        },
        {
          // A props type's own callback, alone or in a union with null; not a callback
          // that one of its parameters takes.
          selector:
            ':matches(TSInterfaceDeclaration[id.name=/Props$/], TSTypeAliasDeclaration[id.name=/Props$/]) TSPropertySignature[key.name=/^on(Save|Confirm|Retry|Send|Submit|Refresh|Checkout|Upgrade|Complete)$/] > TSTypeAnnotation > TSFunctionType > TSTypeAnnotation > TSVoidKeyword',
          message:
            'This callback is usually async. Type it to return void | Promise<void>, so an async handler type-checks honestly, and call it as `void onX()`, so a rejection still surfaces as an unhandled-rejection warning.',
        },
        {
          selector:
            ':matches(TSInterfaceDeclaration[id.name=/Props$/], TSTypeAliasDeclaration[id.name=/Props$/]) TSPropertySignature[key.name=/^on(Save|Confirm|Retry|Send|Submit|Refresh|Checkout|Upgrade|Complete)$/] > TSTypeAnnotation > TSUnionType > TSFunctionType > TSTypeAnnotation > TSVoidKeyword',
          message:
            'This callback is usually async. Type it to return void | Promise<void>, so an async handler type-checks honestly, and call it as `void onX()`, so a rejection still surfaces as an unhandled-rejection warning.',
        },
        {
          selector:
            ':matches(TSInterfaceDeclaration[id.name=/Props$/], TSTypeAliasDeclaration[id.name=/Props$/]) TSMethodSignature[key.name=/^on(Save|Confirm|Retry|Send|Submit|Refresh|Checkout|Upgrade|Complete)$/] > TSTypeAnnotation > TSVoidKeyword',
          message:
            'This callback is usually async. Type it to return void | Promise<void>, so an async handler type-checks honestly, and call it as `void onX()`, so a rejection still surfaces as an unhandled-rejection warning.',
        },
      ],
    },
  },

  // The core needs no renderer (`docs/architecture.md` > The core entry): it imports only its own
  // modules, and none of the globals that exist only where something draws, since it also
  // runs under Bun. Its tests may read files and use a reference colour library.
  {
    files: ['packages/ui/src/core/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\./)',
              message:
                'The core imports only its own modules (./name): no package and nothing outside src/core/.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        ...['requestAnimationFrame', 'cancelAnimationFrame', 'window', 'document', 'navigator'].map(
          (name) => ({
            name,
            message: `${name} exists only where something draws; the core also runs under Bun, with no renderer.`,
          })
        ),
      ],
    },
  },

  // The showcase apps and the templates are consumers: the same primitives rule as the library.
  {
    files: ['apps/catalog/**/*.{ts,tsx}', 'apps/showcase/**/*.{ts,tsx}', 'templates/**/*.{ts,tsx}'],
    ignores: ['**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-imports': primitivesExcept(),
      'no-restricted-syntax': ['error', SAFE_AREA_CLASS],
    },
  },

  // The owner files, each building the replacement for its primitive.
  {
    files: [
      'packages/ui/src/components/text/text.tsx',
      // Both resolve the app font themselves (`useResolveFontFamily`).
      'packages/ui/src/components/label/label.tsx',
      'packages/ui/src/components/button/button.tsx',
    ],
    rules: { 'no-restricted-imports': primitivesExcept('Text') },
  },
  {
    files: [
      'packages/ui/src/components/pressable/pressable.tsx',
      'packages/ui/src/parts/overlay-backdrop.tsx',
    ],
    rules: { 'no-restricted-imports': primitivesExcept('Pressable') },
  },
  {
    files: ['packages/ui/src/parts/overlay-host.tsx'],
    rules: { 'no-restricted-imports': primitivesExcept('Modal') },
  },
  {
    files: ['packages/ui/src/components/avatar/avatar.tsx'],
    rules: { 'no-restricted-imports': primitivesExcept('Image') },
  },

  {
    files: ['**/*.test.{ts,tsx}', '**/src/test/**/*.{ts,tsx}'],
    ...jest.configs['flat/recommended'],
    rules: {
      ...jest.configs['flat/recommended'].rules,
      // A stray `.only` turns a full suite into one test and still prints green.
      'jest/no-focused-tests': 'error',
      'jest/no-disabled-tests': 'error',
    },
  },

  // Config and script files live outside every tsconfig, so type-aware rules have no
  // program to consult.
  {
    files: ['**/*.{js,cjs,mjs}'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: {
      globals: {
        module: 'writable',
        require: 'readonly',
        __dirname: 'readonly',
        console: 'readonly',
        process: 'readonly',
      },
    },
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },

  // These scripts pass functions to Playwright's `page.evaluate`, which run in the browser.
  {
    files: ['scripts/snap.mjs', 'scripts/control-audit.mjs'],
    languageOptions: {
      globals: { document: 'readonly', window: 'readonly', getComputedStyle: 'readonly' },
    },
  }
);
