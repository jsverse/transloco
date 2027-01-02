import { decoration, style } from '../../utils/style';
import { messages } from '../messages';

import { getLogger } from './logger';
import { isObject } from './validators.utils';

export function countKeys(obj: Record<string, any>): number {
  return Object.keys(obj).reduce(
    (acc, curr) => (isObject(obj[curr]) ? acc + countKeys(obj[curr]) : acc + 1),
    0,
  );
}

export function checkForProblematicUnflatKeys(obj: object) {
  const sortedKeys = Object.keys(obj).sort();
  const problematicKeys = [];
  const lastKeyIndex = sortedKeys.length - 1;

  for (let i = 0; i < lastKeyIndex;) {
    const key = sortedKeys[i];
    const prefix = `${key}.`;
    let isChildKey = sortedKeys[++i].startsWith(prefix);

    if (isChildKey) {
      problematicKeys.push(key);

      while (isChildKey && i <= lastKeyIndex) {
        problematicKeys.push(sortedKeys[i]);
        isChildKey = i < lastKeyIndex && sortedKeys[++i].startsWith(prefix);
      }
    }
  }

  if (problematicKeys.length) {
    const logger = getLogger();
    logger.log(
      style(
        'red',
        `${decoration('⚠️ ')}${messages.problematicKeysForUnflat(problematicKeys)}`,
      ),
    );
  }
}
