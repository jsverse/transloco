import fs from 'fs';

import findDuplicatedPropertyKeys from 'find-duplicated-property-keys';

const IDENTIFIER_SEGMENT = /^[A-Za-z0-9_-]+$/;

function hasUnbalancedBraces(text: string): boolean {
  let depth = 0;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    // ICU MessageFormat escapes `{`, `}`, and plural `#` by wrapping them in
    // single quotes (e.g. `'{'literal'}'`), while `''` represents a literal
    // apostrophe. Only skip the span when a closing apostrophe is present.
    if (ch === "'") {
      const next = text[i + 1];
      if (next === "'") {
        i++;
        continue;
      }
      // An apostrophe before interpolation (l'{{ name }}) is ordinary text.
      if (next === '{' && text[i + 2] === '{') {
        continue;
      }
      if (next === '{' || next === '}' || (depth > 0 && next === '#')) {
        let j = i + 2;
        let closed = false;
        while (j < text.length) {
          if (text[j] === "'") {
            if (text[j + 1] === "'") {
              j += 2;
              continue;
            }
            closed = true;
            break;
          }
          j++;
        }
        if (closed) {
          i = j;
        }
        continue;
      }
      continue;
    }

    if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth < 0) {
        return true;
      }
    }
  }

  return depth !== 0;
}

function formatKeyPath(segments: readonly (string | number)[]): string {
  if (segments.length === 0) {
    return '<root>';
  }

  let out = '';
  for (const seg of segments) {
    if (typeof seg === 'number') {
      out += `[${seg}]`;
    } else if (IDENTIFIER_SEGMENT.test(seg)) {
      out += out ? `.${seg}` : seg;
    } else {
      out += `[${JSON.stringify(seg)}]`;
    }
  }

  return out;
}

function findUnbalancedBraces(
  value: unknown,
  segments: (string | number)[] = [],
  out: string[] = [],
): string[] {
  if (typeof value === 'string') {
    if (hasUnbalancedBraces(value)) {
      out.push(formatKeyPath(segments));
    }
    return out;
  }

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      findUnbalancedBraces(value[i], [...segments, i], out);
    }
    return out;
  }

  if (value !== null && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      // Match `transloco optimize`: a translator comment is a string leaf
      // whose last key segment is `comment` (e.g. `k.comment`, nested or
      // top-level `comment`). An object under such a key still contains
      // real translations below it, so it is not skipped.
      if (typeof nested === 'string' && key.split('.').pop() === 'comment') {
        continue;
      }
      findUnbalancedBraces(nested, [...segments, key], out);
    }
  }

  return out;
}

export default function (translationFilePaths: string[]) {
  validateFiles(translationFilePaths);
}

export function validateFiles(
  translationFilePaths: string[],
  checkBraces = false,
) {
  translationFilePaths.forEach((path) => {
    // Strip a leading BOM - some editors add one and it breaks JSON.parse.
    const translation = fs.readFileSync(path, 'utf-8').replace(/^\uFEFF/, '');

    // Verify that we can parse the JSON
    const parsed: unknown = JSON.parse(translation);

    // Verify that we don't have any duplicate keys
    const result = findDuplicatedPropertyKeys(translation);
    if (result.length) {
      throw new Error(
        `Found duplicate keys: ${result.map(({ key }) => key)} (${path})`,
      );
    }

    if (!checkBraces) return;

    const unbalanced = findUnbalancedBraces(parsed);
    if (unbalanced.length) {
      throw new Error(
        `Found unbalanced curly braces: ${unbalanced.join(', ')} (${path})`,
      );
    }
  });
}
