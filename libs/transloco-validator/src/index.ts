#!/usr/bin/env node
// Ends the process on a Node.js the CLI does not support, before anything else loads
import '@jsverse/transloco-cli/internal/node-check';
import { warnDeprecatedBin } from '@jsverse/transloco-cli/internal/deprecation';
import { runValidatorBin } from '@jsverse/transloco-cli/internal/validator';

warnDeprecatedBin('transloco-validator');

const translationFilePaths = process.argv.slice(2);
runValidatorBin(translationFilePaths);
