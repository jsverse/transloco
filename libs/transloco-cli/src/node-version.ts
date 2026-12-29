import { readPackageJson } from './package-info';

type Version = [major: number, minor: number, patch: number];

/**
 * A comparator of the `engines.node` range: the versions from `min` up to
 * the next major (`^x.y.z`), or all of the ones from `min` on (`>=x`).
 */
interface Comparator {
  min: Version;
  caret: boolean;
}

const CARET = /^\^(\d+)\.(\d+)\.(\d+)$/;
const AT_LEAST = /^>=(\d+)(?:\.(\d+)\.(\d+))?$/;

/**
 * Reads the range of `engines.node`, which has to be written in the grammar
 * it is today and no other: alternatives joined by `||`, each one `^x.y.z`,
 * `>=x` or `>=x.y.z`. Anything else throws, as a range this check can't read
 * would otherwise let every Node.js version through.
 */
export function parseNodeRange(range: string): Comparator[] {
  return range.split('||').map((alternative) => {
    const text = alternative.trim();
    const caret = CARET.exec(text);

    if (caret && Number(caret[1]) > 0) {
      return { caret: true, min: toVersion(caret.slice(1)) };
    }

    const atLeast = AT_LEAST.exec(text);

    if (atLeast) {
      return { caret: false, min: toVersion(atLeast.slice(1)) };
    }

    throw new Error(
      `The Node.js range "${range}" can't be checked: only alternatives joined by "||" of "^x.y.z" (x above 0), ">=x" and ">=x.y.z" are supported, got "${text}"`,
    );
  });
}

function toVersion(parts: (string | undefined)[]): Version {
  const [major, minor, patch] = parts.map((part) => Number(part ?? 0));

  return [major, minor, patch];
}

function compare(a: Version, b: Version) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/** Whether the Node.js version is in the range, as `engines.node` writes it. */
export function satisfiesNodeRange(version: string, range: string) {
  const parsed = /^v?(\d+)\.(\d+)\.(\d+)/.exec(version);

  if (!parsed) {
    throw new Error(`The Node.js version "${version}" can't be read`);
  }

  const current = toVersion(parsed.slice(1));

  return parseNodeRange(range).some(
    ({ min, caret }) =>
      compare(current, min) >= 0 && (!caret || current[0] === min[0]),
  );
}

/**
 * Ends the process with one line on stderr and the code `1` when the Node.js
 * it runs on is outside of the `engines.node` range of the package, so that
 * what the old one can't run never gets to fail with a message of its own.
 * What it needs to run is plain enough for the oldest Node.js there is, and
 * what loads after it must not be imported before it has been called.
 */
export function assertSupportedNode(
  version = process.versions.node,
  range = readPackageJson().engines.node,
) {
  if (satisfiesNodeRange(version, range)) {
    return;
  }

  process.stderr.write(
    `transloco needs Node ${range}, and this is Node ${version}.\n`,
  );
  process.exit(1);
}
