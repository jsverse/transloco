/**
 * The handlers of `onLangChange`, which becomes `langChanges$`. The former
 * emits `{ lang, translations }` and the latter the language, so a handler
 * that reads the event has to change with the stream.
 *
 * What is rewritten is what can be proven safe by reading the source, with a
 * small scanner of the JavaScript tokens that matter (strings, comments,
 * template literals and brackets) in place of a parser: `typescript` is an
 * optional peer of the CLI and the rest of this migration is made of regular
 * expressions. A handler anything of which is unclear is left as it is and
 * marked, to be printed.
 */

/** Left after the name of a stream whose handler has to be migrated by hand. */
export const BY_HAND = '\0';

interface Edit {
  start: number;
  end: number;
  text: string;
}

interface Range {
  start: number;
  end: number;
}

/**
 * Rewrites the handlers of the streams whose `onLangChange` ends at the
 * offsets, when that is safe: the parameter that is only read as `.lang` is
 * read as itself, and the one destructured to `{ lang }` is `lang`. After the
 * name of a stream whose handler can't be rewritten and reads the event, or
 * might, it leaves the `BY_HAND` mark. The result is the content and the
 * number of event types that were replaced with `string`.
 *
 * @param eventTypes The names `LangChangeEvent` is imported under.
 */
export function migrateLangChangeHandlers(
  content: string,
  nameEnds: number[],
  eventTypes: ReadonlySet<string>,
) {
  let migrated = content;
  let retyped = 0;

  // From the last one, so that the offsets of the others hold.
  for (const end of [...new Set(nameEnds)].sort((a, b) => b - a)) {
    const handler = handlerEdits(migrated, end, eventTypes);

    if (!handler) {
      migrated = `${migrated.slice(0, end)}${BY_HAND}${migrated.slice(end)}`;
      continue;
    }

    retyped += handler.retyped;

    for (const { start, end, text } of handler.edits.sort(
      (a, b) => b.start - a.start,
    )) {
      migrated = migrated.slice(0, start) + text + migrated.slice(end);
    }
  }

  return { content: migrated, retyped };
}

/** The marks left by `migrateLangChangeHandlers`, taken out, and the offsets they were at. */
export function takeOutMarks(content: string) {
  const offsets: number[] = [];
  let clean = '';

  for (const part of content.split(BY_HAND)) {
    clean += part;
    offsets.push(clean.length);
  }

  // The last part is not followed by a mark.
  offsets.pop();

  return { content: clean, offsets };
}

/** The edits that make the handler of the stream take the language, or `undefined` when it has to be done by hand. */
function handlerEdits(
  content: string,
  nameEnd: number,
  eventTypes: ReadonlySet<string>,
) {
  let at = nameEnd;

  // `.pipe()` calls that can't read the event, then `.subscribe()`.
  for (;;) {
    at = skipTrivia(content, at);

    if (content[at] !== '.') return undefined;

    at = skipTrivia(content, at + 1);

    const method = IDENTIFIER.exec(content.slice(at, at + 32))?.[0];

    if (!method) return undefined;

    const open = skipTrivia(content, at + method.length);

    if (content[open] !== '(') return undefined;

    const close = matchingBracket(content, open);

    if (close === -1) return undefined;

    if (method === 'subscribe') {
      return subscribeEdits(content, open, close, eventTypes);
    }

    if (method !== 'pipe' || !passesEventsOn(content, open, close)) {
      return undefined;
    }

    at = close + 1;
  }
}

// Unicode-aware: `donnée` is one identifier, not `donn` followed by `e`
const IDENTIFIER = /^[\p{ID_Start}_$][\p{ID_Continue}$]*/u;

/**
 * Operators that neither read the events nor change them: what they take
 * is not given an event. `first()` has no predicate, `take(1)` is the one the
 * migration adds to a `get()`.
 */
const TRANSPARENT_OPERATORS = /^(?:take|takeUntil|takeUntilDestroyed|skip)$/;

function passesEventsOn(content: string, open: number, close: number) {
  return split(content, open + 1, close).every(({ start, end }) => {
    const operator = IDENTIFIER.exec(content.slice(start, end))?.[0];

    if (!operator) return false;

    const call = skipTrivia(content, start + operator.length);

    if (content[call] !== '(' || matchingBracket(content, call) !== end - 1) {
      return false;
    }

    return operator === 'first'
      ? content.slice(call + 1, end - 1).trim() === ''
      : TRANSPARENT_OPERATORS.test(operator);
  });
}

function subscribeEdits(
  content: string,
  open: number,
  close: number,
  eventTypes: ReadonlySet<string>,
) {
  const [first, ...rest] = split(content, open + 1, close);

  // Nothing handles the events, or only the errors and the completion do.
  if (!first || /^(?:undefined|null)$/.test(slice(content, first))) {
    return noEdits;
  }

  if (content[first.start] !== '{') {
    // The body of an arrow function that is not in braces ends at a comma,
    // which might be the one between type arguments, `use<A, B>(e.lang)`.
    const text = slice(content, first);

    if (rest.length > 0 && !text.endsWith('}') && text.includes('<')) {
      return undefined;
    }

    return functionEdits(content, first, eventTypes);
  }

  // An observer: only its `next` gets the events.
  const members = split(content, first.start + 1, first.end - 1);
  let next: Range | undefined;
  let isMethod = false;
  // Whether a member after the `next` might replace it.
  let unclear = false;

  for (const member of members) {
    const text = slice(content, member);
    const method = /^(?:async\s+)?next\s*\(/.exec(text);
    const property = /^next\s*:/.exec(text);

    if (method) {
      next = member;
      isMethod = true;
      unclear = false;
    } else if (property) {
      next = { start: member.start + property[0].length, end: member.end };
      isMethod = false;
      unclear = false;
    } else if (/^next\s*$/.test(text)) {
      return undefined;
    } else if (/^(?:\.\.\.|\[|['"`])/.test(text)) {
      // A spread, a computed or a quoted key might hold the `next`.
      unclear = true;
    }
  }

  if (unclear) return undefined;

  if (!next) return noEdits;

  return isMethod
    ? methodEdits(content, next, eventTypes)
    : functionEdits(content, trimmed(content, next), eventTypes);
}

const noEdits = { edits: [] as Edit[], retyped: 0 };

interface FunctionParts {
  /** The parameters, the parentheses of them left out, or the one parameter of an arrow function. */
  params: Range;
  body: Range;
  /** Whether `arguments` is the ones of the function, which an arrow function has none of. */
  hasArguments: boolean;
}

/** An arrow function or a function expression written in place. */
function functionEdits(
  content: string,
  { start, end }: Range,
  eventTypes: ReadonlySet<string>,
) {
  const parts = parseFunction(content, start, end);

  return parts && analyze(content, parts, eventTypes);
}

/** `next(event) { ... }` of an observer. */
function methodEdits(
  content: string,
  { start, end }: Range,
  eventTypes: ReadonlySet<string>,
) {
  const open = content.indexOf('(', start);
  const close = matchingBracket(content, open);
  const bodyOpen = skipTrivia(content, close + 1);

  if (close === -1 || content[bodyOpen] !== '{') return undefined;

  const bodyClose = matchingBracket(content, bodyOpen);

  if (bodyClose === -1 || bodyClose !== end - 1) return undefined;

  return analyze(
    content,
    {
      params: { start: open + 1, end: close },
      body: { start: bodyOpen + 1, end: bodyClose },
      hasArguments: true,
    },
    eventTypes,
  );
}

function parseFunction(
  content: string,
  start: number,
  end: number,
): FunctionParts | undefined {
  let at = start;

  if (word(content, at, 'async')) {
    at = skipTrivia(content, at + 'async'.length);
  }

  if (word(content, at, 'function')) {
    at = skipTrivia(content, at + 'function'.length);

    // A generator, or a name that is the one of the parameter.
    if (content[at] === '*') return undefined;

    const name = IDENTIFIER.exec(content.slice(at, end))?.[0];

    if (name) at = skipTrivia(content, at + name.length);

    if (content[at] !== '(') return undefined;

    const close = matchingBracket(content, at);
    const open = skipTrivia(content, close + 1);

    if (close === -1 || content[open] !== '{') return undefined;

    const bodyClose = matchingBracket(content, open);

    return bodyClose === end - 1
      ? {
          params: { start: at + 1, end: close },
          body: { start: open + 1, end: bodyClose },
          hasArguments: true,
        }
      : undefined;
  }

  let params: Range;

  if (content[at] === '(') {
    const close = matchingBracket(content, at);

    if (close === -1) return undefined;

    params = { start: at + 1, end: close };
    at = skipTrivia(content, close + 1);

    if (content[at] === ':') {
      // A return type, as plain as `void` or `Promise<void>`.
      const arrow = content.indexOf('=>', at);

      if (
        arrow === -1 ||
        !/^[\p{ID_Continue}$.\s<>[\]|]*$/u.test(content.slice(at + 1, arrow))
      ) {
        return undefined;
      }

      at = arrow;
    }
  } else {
    const name = IDENTIFIER.exec(content.slice(at, end))?.[0];

    if (!name) return undefined;

    params = { start: at, end: at + name.length };
    at = skipTrivia(content, at + name.length);
  }

  if (!content.startsWith('=>', at)) return undefined;

  const bodyStart = skipTrivia(content, at + 2);

  if (content[bodyStart] !== '{') {
    return {
      params,
      body: { start: bodyStart, end },
      hasArguments: false,
    };
  }

  const bodyClose = matchingBracket(content, bodyStart);

  return bodyClose === end - 1
    ? {
        params,
        body: { start: bodyStart + 1, end: bodyClose },
        hasArguments: false,
      }
    : undefined;
}

/** What a handler has to change to take the language, or `undefined` when it can't be told to be safe. */
function analyze(
  content: string,
  { params, body, hasArguments }: FunctionParts,
  eventTypes: ReadonlySet<string>,
) {
  const list = split(content, params.start, params.end).map((range) =>
    trimmed(content, range),
  );

  // No parameter, so no event is read, but for a function that has `arguments`.
  if (list.length === 0) {
    return hasArguments && usesArguments(content, body) ? undefined : noEdits;
  }

  if (list.length > 1) return undefined;

  const [param] = list;
  const text = slice(content, param);
  const destructured = /^\{\s*lang\s*,?\s*\}\s*(?::\s*([^]+))?$/.exec(text);
  const named =
    /^([\p{ID_Start}_$][\p{ID_Continue}$]*)\s*(?::\s*([^]+))?$/u.exec(text);
  const annotation = (destructured ?? named)?.[destructured ? 1 : 2]?.trim();

  // A type that is not the event's, `any` or `string` could be anything. The
  // handler is left alone only if it takes no notice of what it is given.
  if (
    annotation !== undefined &&
    !eventTypes.has(annotation) &&
    annotation !== 'any' &&
    annotation !== 'string'
  ) {
    return named &&
      !destructured &&
      ignoresParam(content, body, named[1], hasArguments)
      ? noEdits
      : undefined;
  }

  const retyped = annotation !== undefined && eventTypes.has(annotation);
  const type = retyped ? 'string' : annotation;

  if (destructured) {
    if (hasArguments && usesArguments(content, body)) return undefined;

    return {
      retyped: Number(retyped),
      edits: [
        {
          ...param,
          text: type === undefined ? 'lang' : `lang: ${type}`,
        },
      ],
    };
  }

  if (!named) return undefined;

  const reads = langReads(content, body, named[1], hasArguments);

  if (!reads) return undefined;

  const edits = reads.map(({ start, end }) => ({ start, end, text: '' }));

  if (retyped) {
    edits.push({
      start: param.end - annotation.length,
      end: param.end,
      text: 'string',
    });
  }

  return { retyped: Number(retyped), edits };
}

/** Whether the body never reads the parameter, whatever the type says. */
function ignoresParam(
  content: string,
  body: Range,
  name: string,
  hasArguments: boolean,
) {
  return langReads(content, body, name, hasArguments)?.length === 0;
}

/**
 * Where the body reads `<name>.lang`, so long as that is the only thing it
 * does with `name`: any other use of the identifier, including a declaration
 * of the same name in an inner scope, gives `undefined`. So does an
 * assignment to the `lang`, which would be one to the parameter.
 */
function langReads(
  content: string,
  body: Range,
  name: string,
  hasArguments: boolean,
) {
  const reads: Range[] = [];
  let safe = true;

  const walked = walkCode(
    content,
    body.start,
    body.end,
    (identifier, from, to) => {
      if (hasArguments && identifier === 'arguments') safe = false;

      if (identifier !== name || isMember(content, from)) return;

      const read = /^\s*\.\s*lang(?![\p{ID_Continue}$])/u.exec(
        content.slice(to, body.end),
      );

      if (!read) {
        safe = false;

        return;
      }

      const readEnd = to + read[0].length;

      if (isWrittenTo(content, from, readEnd, body.end)) safe = false;

      reads.push({ start: to, end: readEnd });
    },
  );

  return walked && safe ? reads : undefined;
}

function usesArguments(content: string, body: Range) {
  let used = false;

  walkCode(content, body.start, body.end, (identifier, from) => {
    if (identifier === 'arguments' && !isMember(content, from)) used = true;
  });

  return used;
}

/** Whether the identifier is a property (`a.name`), and no spread (`...name`). */
function isMember(content: string, at: number) {
  let before = at - 1;

  while (before >= 0 && /\s/.test(content[before])) before--;

  return (
    content[before] === '.' && content.slice(before - 2, before + 1) !== '...'
  );
}

/** Whether the read is assigned to, incremented, or deleted. */
function isWrittenTo(content: string, from: number, to: number, end: number) {
  return (
    /^\s*(?:=(?![=>])|\+\+|--|(?:\*\*|<<|>>>?|&&|\|\||\?\?|[-+*/%&|^])=)/.test(
      content.slice(to, end),
    ) ||
    /(?:\bdelete|\+\+|--)\s*$/.test(content.slice(Math.max(0, from - 24), from))
  );
}

function word(content: string, at: number, name: string) {
  return (
    content.startsWith(name, at) &&
    !/[\p{ID_Continue}$]/u.test(content[at + name.length] ?? '')
  );
}

function slice(content: string, { start, end }: Range) {
  return content.slice(start, end);
}

/** The range without the white space around it. */
function trimmed(content: string, { start, end }: Range): Range {
  while (start < end && /\s/.test(content[start])) start++;
  while (end > start && /\s/.test(content[end - 1])) end--;

  return { start, end };
}

/** After the white space and the comments from `at`. */
function skipTrivia(content: string, at: number) {
  for (;;) {
    while (at < content.length && /\s/.test(content[at])) at++;

    if (content[at] !== '/' || !/[/*]/.test(content[at + 1] ?? '')) return at;

    at = literalEnd(content, at);
  }
}

/**
 * Whether the slash at `at` opens a regular expression and not a division,
 * going by what comes before it: an operator, an opening bracket, a comma or
 * a keyword that takes a value, and no value.
 */
function startsRegex(content: string, at: number) {
  const before = content.slice(Math.max(0, at - 16), at).trimEnd();

  return (
    before === '' ||
    /[(,=:[!&|?{};>]$/.test(before) ||
    /(?<![\p{ID_Continue}$.])(?:return|typeof|case|void|delete|in|of|yield|await)$/u.test(
      before,
    )
  );
}

/** The end of the regular expression opened at `at`, flags included, or `at` when it is not closed on its line. */
function regexEnd(content: string, at: number) {
  let inClass = false;

  for (let i = at + 1; i < content.length; i++) {
    const char = content[i];

    if (char === '\n') return at;

    if (char === '\\') {
      i++;
    } else if (char === '[') {
      inClass = true;
    } else if (char === ']') {
      inClass = false;
    } else if (char === '/' && !inClass) {
      return i + 1 + (/^[a-z]*/.exec(content.slice(i + 1))?.[0].length ?? 0);
    }
  }

  return at;
}

/** Where the comment, string, template literal or regular expression that starts at `at` ends, or `at` when none does. */
function literalEnd(content: string, at: number) {
  const char = content[at];

  if (char === '/' && content[at + 1] === '/') {
    const end = content.indexOf('\n', at);

    return end === -1 ? content.length : end;
  }

  if (char === '/' && content[at + 1] === '*') {
    const end = content.indexOf('*/', at + 2);

    return end === -1 ? content.length : end + 2;
  }

  if (char === '/' && startsRegex(content, at)) {
    return regexEnd(content, at);
  }

  if (char === "'" || char === '"') {
    let i = at + 1;

    while (i < content.length && content[i] !== char) {
      i += content[i] === '\\' ? 2 : 1;
    }

    return i + 1;
  }

  if (char === '`') {
    let i = at + 1;

    while (i < content.length && content[i] !== '`') {
      if (content[i] === '\\') {
        i += 2;
      } else if (content[i] === '$' && content[i + 1] === '{') {
        const close = matchingBracket(content, i + 1);

        if (close === -1) return content.length;

        i = close + 1;
      } else {
        i++;
      }
    }

    return i + 1;
  }

  return at;
}

/** The offset of the bracket closing the one at `open`, past strings and comments, or -1. */
function matchingBracket(content: string, open: number) {
  let depth = 0;

  for (let i = open; i < content.length;) {
    const end = literalEnd(content, i);

    if (end !== i) {
      i = end;
      continue;
    }

    if ('([{'.includes(content[i])) {
      depth++;
    } else if (')]}'.includes(content[i]) && --depth === 0) {
      return i;
    }

    i++;
  }

  return -1;
}

/** The ranges between the commas of the top level of `from` to `to`, the empty ones left out. */
function split(content: string, from: number, to: number) {
  const parts: Range[] = [];
  let depth = 0;
  let start = from;

  for (let i = from; i < to;) {
    const end = literalEnd(content, i);

    if (end !== i) {
      i = end;
      continue;
    }

    const char = content[i];

    if ('([{'.includes(char)) {
      depth++;
    } else if (')]}'.includes(char)) {
      depth--;
    } else if (char === ',' && depth === 0) {
      parts.push({ start, end: i });
      start = i + 1;
    }

    i++;
  }

  parts.push({ start, end: to });

  return parts
    .map((range) => trimmed(content, range))
    .filter(({ start, end }) => end > start);
}

/**
 * Calls back with each identifier of the code between `from` and `to`, past
 * the strings and comments, and into the expressions of template literals.
 * Whether it could read all of it.
 */
function walkCode(
  content: string,
  from: number,
  to: number,
  visit: (identifier: string, start: number, end: number) => void,
): boolean {
  for (let i = from; i < to;) {
    const char = content[i];

    if (char === '`') {
      for (i++; i < to && content[i] !== '`';) {
        if (content[i] === '\\') {
          i += 2;
        } else if (content[i] === '$' && content[i + 1] === '{') {
          const close = matchingBracket(content, i + 1);

          if (close === -1 || close >= to) return false;

          if (!walkCode(content, i + 2, close, visit)) return false;

          i = close + 1;
        } else {
          i++;
        }
      }

      // Not closed within the code, so what it holds is not known.
      if (i >= to) return false;

      i++;
      continue;
    }

    const end = literalEnd(content, i);

    if (end > to) return false;

    if (end !== i) {
      i = end;
    } else if (/[\p{ID_Start}_$]/u.test(char)) {
      const identifier =
        /^[\p{ID_Continue}$]+/u.exec(content.slice(i, to))?.[0] ?? char;

      visit(identifier, i, i + identifier.length);
      i += identifier.length;
    } else if (/\d/.test(char)) {
      i += /^[\p{ID_Continue}$]+/u.exec(content.slice(i, to))?.[0].length ?? 1;
    } else {
      i++;
    }
  }

  return true;
}
