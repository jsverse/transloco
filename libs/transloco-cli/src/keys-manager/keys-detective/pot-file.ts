import { readFileSync, writeFileSync } from 'node:fs';

import { po, type GetTextTranslations } from 'gettext-parser';

import { CliError } from '../../errors';
import { getConfig } from '../config';

/**
 * Parses the whole catalog, contexts, plural forms and headers included, so it
 * can be written back without losing them. Fails rather than reading an
 * unparsable file as empty, which would report every key as missing and
 * overwrite the file with `--add-missing-keys`.
 */
export function readPotFile(path: string): GetTextTranslations {
  const content = readFileSync(path, { encoding: 'utf-8' });

  try {
    return po.parse(content);
  } catch (e) {
    throw new CliError(
      `Couldn't parse the translation file "${path}": ${(e as Error).message}`,
    );
  }
}

/** The msgids of the default context, the keys transloco reads. */
export function getPotKeys(
  catalog: GetTextTranslations,
): Record<string, string> {
  const keys: Record<string, string> = {};
  for (const [msgid, { msgstr }] of Object.entries(
    catalog.translations[''] ?? {},
  )) {
    // The empty msgid holds the headers
    if (msgid) keys[msgid] = msgstr[0] ?? '';
  }

  return keys;
}

/**
 * Adds the keys to the default context and writes the catalog, the rest of it
 * as it was read. Like `extract`, it's read and written as UTF-8, so the
 * charset is declared as such.
 */
export function writePotFile(
  path: string,
  catalog: GetTextTranslations,
  keys: Record<string, string>,
) {
  const entries = (catalog.translations[''] ??= {});
  for (const [msgid, msgstr] of Object.entries(keys)) {
    entries[msgid] = { msgid, msgstr: [msgstr] };
  }
  catalog.charset = 'utf-8';
  catalog.headers['Content-Type'] = 'text/plain; charset=utf-8';

  writeFileSync(
    path,
    po.compile(catalog, { sort: getConfig().sort }).toString('utf8'),
    {
      encoding: 'utf-8',
    },
  );
}
