#!/usr/bin/env node
// Ends the process on a Node.js the CLI does not support, before anything else loads.
// Static on purpose, it is what runs first; the rest of the CLI is imported below.
// eslint-disable-next-line @nx/enforce-module-boundaries
import '@jsverse/transloco-cli/internal/node-check';
import commandLineArgs from 'command-line-args';

// Imported once the check has passed: an old Node.js can't link what the CLI loads
const { warnDeprecatedBin } =
  await import('@jsverse/transloco-cli/internal/deprecation');
const { getTranslationFiles, optimizeFiles, getTranslationsFolder } =
  await import('@jsverse/transloco-cli/internal/optimize');

warnDeprecatedBin('transloco-optimize');

const optionDefinitions: commandLineArgs.OptionDefinition[] = [
  { name: 'commentsKey', alias: 'k', type: String, defaultValue: 'comment' },
  { name: 'dist', alias: 'd', type: String, defaultOption: true },
];

const { dist, commentsKey } = commandLineArgs(optionDefinitions);

getTranslationFiles(dist)
  .then((filesPaths) => {
    if (filesPaths.length === 0) {
      return Promise.reject(
        `Transloco Optimize: No Translation path found under: ${getTranslationsFolder(
          dist,
        )}`,
      );
    }

    console.log(
      `Transloco Optimize: found ${filesPaths.length} translation files, optimizing...`,
    );

    return optimizeFiles(filesPaths, commentsKey);
  })
  .then(() => {
    console.log('Transloco Optimize: Done! 🎊 ');
  })
  .catch((err) => {
    console.warn(err);
  });
