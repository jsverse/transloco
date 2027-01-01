import { flatten, unflatten } from 'flat';

import { messages } from '../messages';
import { Config, ScopeMap } from '../types';
import { readFile, writeFile } from '../utils/file.utils';
import { getLogger } from '../utils/logger';
import {
  getScopeAndLangFromPath,
  isTranslationFile,
} from '../utils/path.utils';
import { normalizedGlob } from '../utils/normalize-glob-path';

import { buildTable } from './build-table';
import { DiffDeleted, DiffNew, flatDiff } from './flat-diff';
import { getTranslationFilesPath } from './get-translation-files-path';
import { getPotKeys, readPotFile, writePotFile } from './pot-file';

interface Result {
  keys: Record<string, string>;
  files: string[];
  scope: string;
  baseFilesPath: string;
}

interface CompareKeysOptions extends Pick<
  Config,
  | 'unflat'
  | 'fileFormat'
  | 'addMissingKeys'
  | 'emitErrorOnExtraKeys'
  | 'translationsPath'
  | 'scopePathMap'
> {
  scopeToKeys: ScopeMap;
}

export function compareKeysToFiles({
  scopeToKeys,
  translationsPath,
  addMissingKeys,
  emitErrorOnExtraKeys,
  fileFormat,
  unflat,
  scopePathMap = {},
}: CompareKeysOptions) {
  const logger = getLogger();
  logger.startSpinner(`${messages.checkMissing} ✨`);

  const diffsPerLang: Record<
    string,
    {
      missing: DiffNew[];
      extra: DiffDeleted[];
    }
  > = {};

  /** An array of the existing translation files paths */
  const translationFiles = getTranslationFilesPath(
    translationsPath,
    fileFormat,
  );

  const isLanguage = (filePath: string) =>
    isTranslationFile(filePath, fileFormat);

  const result: Result[] = [];
  for (const [scope, path] of Object.entries(scopePathMap)) {
    const keys = scopeToKeys[scope];
    if (keys) {
      const res: Omit<Result, 'files'> = {
        keys,
        scope,
        baseFilesPath: path,
      };
      result.push({
        ...res,
        files: normalizedGlob(`${res.baseFilesPath}/*.${fileFormat}`).filter(
          isLanguage,
        ),
      });
    }
  }
  const cache: Record<string, boolean> = {};

  for (const filePath of translationFiles) {
    const { scope = '__global' } = getScopeAndLangFromPath({
      filePath,
      translationsPath,
      fileFormat,
    });
    if (cache[scope]) {
      continue;
    }

    cache[scope] = true;
    const keys = scope ? scopeToKeys[scope] : scopeToKeys.__global;
    if (keys) {
      const isGlobal = scope === '__global';
      const res: Omit<Result, 'files'> = {
        keys,
        scope,
        baseFilesPath: translationsPath,
      };
      result.push({
        ...res,
        files: normalizedGlob(
          `${res.baseFilesPath}/${isGlobal ? '' : scope}/*.${fileFormat}`,
        ).filter(isLanguage),
      });
    }
  }

  for (const { files, keys, scope, baseFilesPath } of result) {
    for (const filePath of files) {
      const { lang } = getScopeAndLangFromPath({
        filePath,
        translationsPath: baseFilesPath,
        fileFormat,
      });
      const potCatalog =
        fileFormat === 'pot' ? readPotFile(filePath) : undefined;
      const translation = potCatalog
        ? getPotKeys(potCatalog)
        : readFile(filePath, { parse: true });
      // We always build the keys flatten, so we need to make sure we compare to a flat file
      const flat = flatten<Record<string, any>, Record<string, string>>(
        translation,
        {
          safe: true,
        },
      );
      // Compare the current file with the extracted keys
      const { missing, extra } = flatDiff(flat, keys);

      if (missing.length || extra.length) {
        const langPath = `${scope !== '__global' ? scope + '/' : ''}${lang}`;

        diffsPerLang[langPath] = {
          missing,
          extra: extra.filter((diff) => !diff.path[0].endsWith('.comment')),
        };

        if (addMissingKeys && potCatalog) {
          writePotFile(
            filePath,
            potCatalog,
            Object.fromEntries(
              missing.map((diff) => [diff.path[0], diff.rhs as string]),
            ),
          );
        } else if (addMissingKeys) {
          for (const diff of missing) {
            translation[diff.path[0]] = diff.rhs;
          }
          writeFile(filePath, unflat ? unflatten(translation) : translation);
        }
      }
    }
  }

  logger.success(`${messages.checkMissing} ✨`);

  const langs = Object.keys(diffsPerLang).filter((lang) => {
    const { missing, extra } = diffsPerLang[lang];
    return missing.length || extra.length;
  });

  buildTable({
    langs,
    diffsPerLang,
    addMissingKeys,
    emitErrorOnExtraKeys,
  });
}
