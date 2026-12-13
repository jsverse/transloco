#!/usr/bin/env node
// Ends the process on a Node.js the CLI does not support, before anything else loads
import '@jsverse/transloco-cli/internal/node-check';
import { getGlobalConfig } from '@jsverse/transloco-cli';
import { warnDeprecatedBin } from '@jsverse/transloco-cli/internal/deprecation';
import commandLineArgs from 'command-line-args';
import run from '@jsverse/transloco-cli/internal/scoped-libs';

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
