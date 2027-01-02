import { decoration, style } from '../../utils/style';
import { setConfig } from '../config';
import { messages } from '../messages';
import { Config } from '../types';
import { countKeys } from '../utils/keys.utils';
import { getLogger } from '../utils/logger';
import { resolveConfig } from '../utils/resolve-config';

import { buildKeys } from './build-keys';
import { createTranslationFiles } from './create-translation-files';

/** The main function, collects the settings and starts the files build. */
export async function buildTranslationFiles(inlineConfig: Config) {
  const logger = getLogger();
  const config = resolveConfig(inlineConfig);
  setConfig(config);

  logger.log(
    style(
      'underline',
      `\n${messages.startBuild(config.langs.length)}${decoration(' 👷🏗')}\n`,
    ),
  );
  logger.startSpinner(`${messages.extract}${decoration(' 🗝')}`);

  const result = buildKeys(config);
  const { scopeToKeys, fileCount } = result;

  logger.success(`${messages.extract}${decoration(' 🗝')}`);

  let keysFound = 0;
  for (const [_, scopeKeys] of Object.entries(scopeToKeys)) {
    keysFound += countKeys(scopeKeys as object);
  }

  logger.log(
    style(
      'blue',
      `${decoration('ℹ ')}${messages.keysFound(keysFound, fileCount)}`,
    ),
  );

  await createTranslationFiles({
    scopeToKeys,
    ...config,
  });
}
