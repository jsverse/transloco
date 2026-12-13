#!/usr/bin/env node
// Ends the process on a Node.js the CLI does not support, before anything else loads.
// Static on purpose, it is what runs first; the rest of the CLI is imported below.
// eslint-disable-next-line @nx/enforce-module-boundaries
import '@jsverse/transloco-cli/internal/node-check';
import commandLineArgs from 'command-line-args';

// Imported once the check has passed: an old Node.js can't link what the CLI loads
const { getGlobalConfig } = await import('@jsverse/transloco-cli');
const { warnDeprecatedBin } =
  await import('@jsverse/transloco-cli/internal/deprecation');
const { default: run } =
  await import('@jsverse/transloco-cli/internal/scoped-libs');

warnDeprecatedBin('transloco-scoped-libs');

const optionDefinitions: commandLineArgs.OptionDefinition[] = [
  { name: 'watch', alias: 'w', type: Boolean, defaultValue: false },
  { name: 'skip-gitignore', alias: 'm', type: Boolean, defaultValue: false },
];
const { watch, ['skip-gitignore']: skipGitIgnoreUpdate } =
  commandLineArgs(optionDefinitions);
const { rootTranslationsPath, scopedLibs } = getGlobalConfig();

run({
  watch,
  skipGitIgnoreUpdate,
  rootTranslationsPath,
  scopedLibs,
});
