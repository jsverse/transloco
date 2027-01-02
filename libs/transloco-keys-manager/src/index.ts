#!/usr/bin/env node
// Ends the process on a Node.js the CLI does not support, before anything else loads.
// Static on purpose, it is what runs first; the rest of the CLI is imported below.
import '@jsverse/transloco-cli/internal/node-check';
import { stripVTControlCharacters } from 'node:util';

import commandLineArgs from 'command-line-args';
import commandLineUsage from 'command-line-usage';
import type { Config } from '@jsverse/transloco-cli/internal/keys-manager';

// Imported once the check has passed: an old Node.js can't link what the CLI loads
const { warnDeprecatedBin } =
  await import('@jsverse/transloco-cli/internal/deprecation');
const {
  allowUnknownProject,
  buildTranslationFiles,
  findMissingKeys,
  optionDefinitions,
  sections,
  warnUnsupportedOptions,
} = await import('@jsverse/transloco-cli/internal/keys-manager');

// The action may follow options, so it's looked up the way the parser below finds it
let action: string | undefined;
try {
  ({ command: action } = commandLineArgs(
    [{ name: 'command', defaultOption: true }, ...optionDefinitions],
    { camelCase: true, partial: true },
  ));
} catch {
  // An invalid option set (e.g. a repeated --input) fails the parse below as it always did, after the notice
}

warnDeprecatedBin('transloco-keys-manager', action);
// v8 warned about a project it can't find and went on with `src`
allowUnknownProject();

const mainDefinitions = [{ name: 'command', defaultOption: true }];

const mainOptions = commandLineArgs(mainDefinitions, {
  stopAtFirstUnknown: true,
});
const argv = mainOptions._unknown || [];

const config = commandLineArgs(optionDefinitions, {
  camelCase: true,
  argv,
});
const { help } = config;

if (help) {
  const noColor = process.env.NO_COLOR !== undefined;
  const usage = commandLineUsage(
    noColor
      ? sections.map((section) => ({
          ...section,
          header: section.header.replace(/^🔥 /, ''),
        }))
      : sections,
  );
  // Don't delete, it's the help menu
  console.log(noColor ? stripVTControlCharacters(usage) : usage);
  process.exit();
}

const resolvedConfig = {
  ...config,
  command: mainOptions.command,
  ...(config.input ? { input: config.input.split(',') } : {}),
} as Config;

if (resolvedConfig.command === 'extract') {
  warnUnsupportedOptions('extract', config);
  buildTranslationFiles(resolvedConfig);
} else if (resolvedConfig.command === 'find') {
  warnUnsupportedOptions('find', config);
  findMissingKeys(resolvedConfig);
} else {
  console.log(`Please provide an action...`);
}
