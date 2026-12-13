#!/usr/bin/env node
// Ends the process on a Node.js the CLI does not support, before anything else loads.
// Static on purpose, it is what runs first; the rest of the CLI is imported below.
// eslint-disable-next-line @nx/enforce-module-boundaries
import '@jsverse/transloco-cli/internal/node-check';

// Imported once the check has passed: an old Node.js can't link what the CLI loads
const { warnDeprecatedBin } =
  await import('@jsverse/transloco-cli/internal/deprecation');
const { runValidatorBin } =
  await import('@jsverse/transloco-cli/internal/validator');

warnDeprecatedBin('transloco-validator');

const translationFilePaths = process.argv.slice(2);
runValidatorBin(translationFilePaths);
