import path from 'node:path';

import { isDirectory } from '../keys-manager/utils/validators.utils';

/**
 * The translations folder `ng add @jsverse/transloco` picks, see
 * `detectAssetsPath` of its schematic: `public/i18n` when there is a `public`
 * folder, the Angular 18+ layout, `<source root>/assets/i18n` when the source
 * root has an `assets` folder, and else the one of the Angular version in
 * `package.json`, `public/i18n` from 18 on.
 *
 * Every application of a workspace serves the `public` folder next to its own
 * `src`, so `projectRoot`, when the project is not the one of the working
 * directory, is where that folder is looked for and put.
 */
export function detectTranslationsPath(
  sourceRoot: string,
  manifest: string | undefined,
  projectRoot = '',
): string {
  const assets = path.posix.join(sourceRoot, 'assets');
  const publicFolder = path.posix.join(
    projectRoot.replace(/\\/g, '/'),
    'public',
  );

  if (isDirectory(publicFolder)) return `${publicFolder}/i18n`;

  if (isDirectory(assets)) return `${assets}/i18n`;

  return angularMajor(manifest) >= 18
    ? `${publicFolder}/i18n`
    : `${assets}/i18n`;
}

/** The major version `@angular/core` is asked for in, `0` when it can't be told. */
function angularMajor(manifest: string | undefined): number {
  try {
    const { dependencies, devDependencies } = JSON.parse(manifest ?? '');
    const version =
      dependencies?.['@angular/core'] ?? devDependencies?.['@angular/core'];
    // The first number of the range, as in `20`, `^20.1.0` or `>=18 <21`
    const major = typeof version === 'string' && version.match(/\d+/);

    return major ? Number(major[0]) : 0;
  } catch {
    return 0;
  }
}
