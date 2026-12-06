/**
 * Reads a component's props from its TypeScript types, so the docs' API tables are
 * generated instead of hand-maintained.
 *
 * A row comes from each prop the component declares itself (inherited React Native
 * props are summarised, not listed), plus its `tailwind-variants` options. The default is
 * an `@default` doc tag, else the parameter's default in the component, else the variant's
 * `defaultVariants` entry. The description is the prop's doc comment.
 */
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const PKG = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(PKG, 'src');

// The root entry and every optional subpath with components or functions to document.
const ENTRIES = [
  'index.ts',
  'charts.ts',
  'datepicker.ts',
  'markdown.ts',
  'code.ts',
  'expo-router.tsx',
  'agent.ts',
  'core/index.ts',
  'vite.ts',
];

export function createApiReader() {
  const program = ts.createProgram(
    ENTRIES.map((entry) => join(SRC, entry)),
    {
      jsx: ts.JsxEmit.ReactJSX,
      strict: true,
      skipLibCheck: true,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    }
  );
  const checker = program.getTypeChecker();
  const ours = (file) => file.startsWith(SRC + sep) && !file.includes(`${sep}test${sep}`);
  const interfaces = new Map();
  for (const file of program.getSourceFiles()) {
    if (!ours(file.fileName)) continue;
    ts.forEachChild(file, (node) => {
      if (ts.isInterfaceDeclaration(node) && node.name.text.endsWith('Props')) {
        interfaces.set(node.name.text, node);
      }
    });
  }

  /**
   * Default values written as destructuring defaults in the props' file, then in the
   * other source files of its folder. A component split into a platform pair declares its
   * props in one file and reads them in another, so the folder is the unit. The base of a
   * pair stands for both halves; the `.web` file is not read.
   */
  function parameterDefaults(propsFile, propsName) {
    const folder = dirname(propsFile.fileName);
    const siblings = program
      .getSourceFiles()
      .filter(
        (file) =>
          file !== propsFile &&
          dirname(file.fileName) === folder &&
          ours(file.fileName) &&
          // Only a file that uses these props: a platform pair's other half does, an
          // unrelated block in the same folder does not, and its defaults are not ours.
          file.text.includes(propsName) &&
          !/\.(test|web|native|ios|android)\.tsx?$/.test(file.fileName)
      )
      .sort((a, b) => a.fileName.localeCompare(b.fileName));
    const defaults = new Map();
    // A parameter typed as another component's props holds that component's defaults: two
    // components in one file each destructure their own.
    const own = new RegExp(`\\b${propsName}\\b`);
    const foreign = (binding) => {
      const parameter = binding.parent?.parent;
      const type = parameter && ts.isParameter(parameter) ? parameter.type?.getText() : undefined;
      return type !== undefined && /Props\b/.test(type) && !own.test(type);
    };
    const visit = (node) => {
      if (
        ts.isBindingElement(node) &&
        node.initializer &&
        ts.isIdentifier(node.name) &&
        !foreign(node)
      ) {
        if (!defaults.has(node.name.text)) defaults.set(node.name.text, node.initializer.getText());
      }
      // Frosted components pass their defaults to useFrostedSurface rather than destructure.
      if (ts.isPropertyAssignment(node) && node.name.getText() === 'defaultTintToken') {
        defaults.set('blurTintToken', node.initializer.getText());
      }
      if (ts.isPropertyAssignment(node) && node.name.getText() === 'defaultBlurPreset') {
        defaults.set('blurIntensity', {
          plain: `${node.initializer.getText().replace(/'/g, '')} preset`,
        });
      }
      if (ts.isPropertyAssignment(node) && node.name.getText() === 'defaultVariants') {
        for (const prop of node.initializer.properties ?? []) {
          if (ts.isPropertyAssignment(prop) && !defaults.has(prop.name.getText())) {
            defaults.set(prop.name.getText(), prop.initializer.getText());
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(propsFile);
    for (const sibling of siblings) visit(sibling);
    return defaults;
  }

  // One line, no trailing `| undefined`, and single-quoted literals as the README writes them.
  const clean = (text) =>
    text
      .replace(/\s+/g, ' ')
      .replace(/\s*\| undefined$/, '')
      .replace(/"([^"]*)"/g, "'$1'")
      .trim();

  /** Rows for `<Name>Props`, or null when no such interface exists. */
  function propsOf(name) {
    const node = interfaces.get(`${name}Props`);
    if (!node) return null;
    const type = checker.getTypeAtLocation(node);
    const defaults = parameterDefaults(node.getSourceFile(), `${name}Props`);
    const rows = [];
    let inherits = false;
    const heritage = node.heritageClauses?.flatMap((clause) => clause.types) ?? [];
    // `VariantProps<typeof xVariants>` is a mapped type: its options have no declaration
    // of their own, so read them from the clause.
    const variantOptions = new Set(
      heritage
        .filter((t) => t.expression.getText() === 'VariantProps')
        .flatMap((t) =>
          checker.getPropertiesOfType(checker.getTypeAtLocation(t)).map((p) => p.name)
        )
    );
    for (const symbol of checker.getPropertiesOfType(type)) {
      const declaration = symbol.declarations?.[0];
      const file = declaration?.getSourceFile().fileName ?? '';
      const variantOption = variantOptions.has(symbol.name);
      if (!ours(file) && !variantOption) {
        inherits = true;
        continue;
      }
      const propType = checker.getTypeOfSymbolAtLocation(symbol, node);
      const tags = symbol.getJsDocTags(checker);
      const tagged = tags.find((tag) => tag.name === 'default');
      const fallback = defaults.get(symbol.name);
      // The type as written ("React.ReactNode", "ShadowTier") reads better than its expansion.
      const written =
        declaration && ts.isPropertySignature(declaration)
          ? declaration.type?.getText()
          : undefined;
      rows.push({
        name: symbol.name,
        type: clean(written ?? checker.typeToString(checker.getNonNullableType(propType))),
        optional: (symbol.flags & ts.SymbolFlags.Optional) !== 0,
        default:
          typeof fallback === 'object' && !tagged
            ? fallback
            : (tagged ? ts.displayPartsToString(tagged.text) : fallback)?.replace(/^`|`$/g, ''),
        description: ts
          .displayPartsToString(symbol.getDocumentationComment(checker))
          .replace(/\s+/g, ' '),
      });
    }
    // Name the parent that supplies the props left out of the table, not one already listed.
    const base = heritage
      .filter((t) =>
        checker.getPropertiesOfType(checker.getTypeAtLocation(t)).some((p) => {
          const file = p.declarations?.[0]?.getSourceFile().fileName ?? '';
          return !ours(file) && !variantOptions.has(p.name);
        })
      )
      .map((t) => /\b(\w+Props)\b/.exec(t.getText())?.[1])
      .find(Boolean);
    return { rows, inherits, base, file: relative(PKG, node.getSourceFile().fileName) };
  }

  /** Every name an entry exports as a value, which a consumer can import and call. */
  function valueExports() {
    return ENTRIES.flatMap((entry) => {
      const module = checker.getSymbolAtLocation(program.getSourceFile(join(SRC, entry)));
      return checker
        .getExportsOfModule(module)
        .filter((symbol) => {
          const target =
            symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
          return target.flags & ts.SymbolFlags.Value;
        })
        .map((symbol) => symbol.name);
    });
  }

  return { propsOf, valueExports, interfaceNames: () => [...interfaces.keys()] };
}

const cell = (text) => text.replace(/\|/g, '\\|');

/** A README table for one component's props. */
export function renderTable({ rows, inherits, base }) {
  const lines = [
    '| Prop | Type | Default | Description |',
    '| ---- | ---- | ------- | ----------- |',
    ...rows.map((row) => {
      const name = row.optional ? row.name : `${row.name} (required)`;
      const fallback =
        typeof row.default === 'object'
          ? row.default.plain
          : row.default
            ? `\`${cell(row.default)}\``
            : '—';
      return `| ${name} | \`${cell(row.type)}\` | ${fallback} | ${cell(row.description)} |`;
    }),
  ];
  if (inherits) {
    // `RNViewProps` is an import alias for React Native's own `ViewProps`.
    const source = !base
      ? 'the underlying primitive'
      : base.startsWith('RN')
        ? `React Native's \`${base.slice(2)}\``
        : `\`${base}\``;
    lines.push('', `Also accepts the props of ${source}.`);
  }
  return lines.join('\n');
}
