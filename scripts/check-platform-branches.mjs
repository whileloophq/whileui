/**
 * Holds the platform seams to the shape docs/architecture.md > Platform contract promises.
 *
 * A shared component file may branch on the web a few times — a mocked native API, a
 * keyboard behaviour, one DOM call — but past that it is two implementations interleaved,
 * and the right shape is a platform pair: the base file for native and a `.web.tsx` beside
 * it for the browser. Select grew to thirteen branches before it was split; this fails the
 * next file at four, and holds every pair to the two rules a pair needs to stay honest.
 *
 * Styling differences do not count: Uniwind's `web:` selector is the sanctioned tool for
 * those and docs/architecture.md says so. Only `Platform.OS` compared to 'web' and `Platform.select`
 * are behaviour.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname, basename, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const BUDGET = 3;

const BRANCH = /Platform\.OS\s*[!=]==?\s*['"]web['"]|Platform\.select\s*\(/;
const PLATFORM_FILE = /\.(web|native|ios|android)\.tsx?$/;
const TEST_FILE = /\.test\.tsx?$/;

/** How many lines of a source file branch on the web. */
export function countBranches(source) {
  return source.split('\n').filter((line) => BRANCH.test(line)).length;
}

/** Every `.ts`/`.tsx` source under `dir`, test files and the test harness left out. */
export function sourceFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'test' && entry.name !== 'cli') out.push(...sourceFiles(full));
    } else if (/\.tsx?$/.test(entry.name) && !TEST_FILE.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

/**
 * The problems in a set of files, each as one line naming the file. `read` and `exists`
 * are injectable so the rules can be tested without a filesystem.
 */
export function findViolations(
  files,
  { read = (f) => readFileSync(f, 'utf8'), exists = existsSync } = {}
) {
  const problems = [];
  for (const file of files) {
    const name = basename(file);
    if (PLATFORM_FILE.test(name)) {
      if (!/\.web\.tsx?$/.test(name)) continue;
      // A pair is the base file plus `.web`; the base is what tsc and Jest see.
      const base = file.replace(/\.web\.(tsx?)$/, '.$1');
      if (!exists(base)) {
        problems.push(`${file}: has no base file; the base is the native implementation`);
        continue;
      }
      // Nothing else holds the two signatures together: a test must import both.
      const stem = basename(base).replace(/\.tsx?$/, '');
      const dir = dirname(file);
      const tests = readdirSync(dir).filter((entry) => TEST_FILE.test(entry));
      const paired = tests.some((test) => {
        const source = read(join(dir, test));
        return source.includes(`'./${stem}'`) && source.includes(`'./${stem}.web'`);
      });
      if (!paired) {
        problems.push(
          `${file}: no test in its folder imports both './${stem}' and './${stem}.web'`
        );
      }
      continue;
    }
    const count = countBranches(read(file));
    if (count > BUDGET) {
      problems.push(
        `${file}: ${count} web branches, budget is ${BUDGET}; split it into a base file and a .web.tsx`
      );
    }
  }
  return problems;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const src = join(root, 'packages/ui/src');
  const problems = findViolations(sourceFiles(src)).map((line) => relative(root, line));
  if (problems.length > 0) {
    console.error('Platform seams out of shape:\n' + problems.map((p) => `  ${p}`).join('\n'));
    process.exit(1);
  }
  console.log(
    `Platform seams in shape: ${sourceFiles(src).length} files within ${BUDGET} web branches`
  );
}
