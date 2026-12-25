import { applyMatcher } from './apply-matcher';
import {
  migrateLangChangeHandlers,
  takeOutMarks,
} from './lang-change-handlers';
import { migrateModuleUsages, moduleUsages } from './module-usages';

/** An attribute of an element, with its value, quoted or not. */
const ATTRIBUTE = `[^\\s=<>"'/]+(?:\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s"'<>]+))?`;
/** A `translate` attribute without a value, between the others of its element. */
const bareTranslate = new RegExp(
  `<[\\w-]+(?:\\s+${ATTRIBUTE})*?\\s+(translate)(?!\\s*=)(?=[\\s/>])`,
  'g',
);

const PIPE_CONTENT_REGEX = `\\s*([^}\\r\\n]*?\\|)\\s*(translate)\\b[^\\r\\n]*?`;
export const PIPE_REGEX = `{{${PIPE_CONTENT_REGEX}}}`;
/** The value of a property binding, or of a structural directive such as `*ngIf`. */
export const PIPE_IN_BINDING_REGEX = `(?:\\]|\\*[\\w-]+)=('|")${PIPE_CONTENT_REGEX}\\1`;

/** A `translate` pipe, not the `||` operator. */
const TRANSLATE_PIPE = /(?<!\|)\|\s*translate\b/g;

const replacePipeName = (match: string) =>
  match.replace(/(\|\s*)translate\b/g, '$1transloco');

const LEFT_PIPE_MESSAGE = `A translate pipe is left, migrate it by hand`;

const LEFT_MODULE_MESSAGE = `The deprecated TranslocoModule is used, as the directive and the pipe can't replace it here: import TranslocoDirective and TranslocoPipe by hand`;

const LANG_CHANGE_HANDLER_MESSAGE = `langChanges$ emits the language string, not an event: the handler reads or passes on the event, or is not an inline function, so adjust it by hand`;

export interface MatcherDef {
  /** What the names of the files it applies to end with, below the input folder. */
  files: string;
  /** What the names of the files it leaves out end with. */
  exclude?: string[];
  from: RegExp;
  to: string | ((match: string, ...args: string[]) => string);
  /** What can't be migrated in the content of a file, by the offset it starts at. */
  warn?: (content: string) => MatcherWarning[];
}

export interface MatcherWarning {
  index: number;
  message: string;
}

export interface Matcher {
  matchers: MatcherDef[];
  step: string;
}

// TODO refactor migration to be AST based
export function generateMatchers() {
  // Declaration files are never migrated. The spec files go through the
  // modules and the imports, and through `specs` last.
  const tsFiles = { files: '.ts', exclude: ['.d.ts'] };
  const noSpecFiles = { files: '.ts', exclude: ['.spec.ts', '.d.ts'] };

  // An attribute of its own, so not `data-translate`, and not the `translate`
  // attribute of HTML, whose values are yes and no.
  // Its value is anything but its quote: a key, a string or an object.
  const directive = {
    files: '.html',
    from: /(?<=\s)(translate|\[translate(?:Params)?\])=("|')(?!(?:yes|no)\2)(?:(?!\2)[^])*\2/gm,
    to: (match: string) => match.replace('translate', 'transloco'),
    warn: (content: string) =>
      [...content.matchAll(bareTranslate)].map((match) => ({
        index: match.index + match[0].length - match[1].length,
        message: `The translate attribute without a value isn't migrated, use transloco="key" or the pipe`,
      })),
  };

  // Only the name of the pipe, never a `translate` in a key or a string.
  const pipe = {
    files: '.html',
    from: new RegExp(PIPE_REGEX, 'gm'),
    to: replacePipeName,
  };

  // The pipes of the bindings, and of the headers of the control flow blocks
  // (`@if`, `@for`, `@switch`, `@case`, `@defer`) and of `@let`. The bodies of
  // the blocks are templates like the others. Whatever pipe is left is
  // printed, as the module is renamed and the template no longer compiles
  // with it.
  const pipeInBinding = {
    files: '.html',
    from: /[^]+/g,
    to: (content: string) =>
      migrateControlFlow(
        applyMatcher(content, {
          files: '.html',
          from: new RegExp(PIPE_IN_BINDING_REGEX, 'gm'),
          to: replacePipeName,
        }),
      ),
    warn: (content: string) =>
      [...content.matchAll(TRANSLATE_PIPE)].map(({ index }) => ({
        index,
        message: LEFT_PIPE_MESSAGE,
      })),
  };

  // The template of a component, written in its source, is a template like
  // the others. One the migration can't read keeps the ngx-translate symbols
  // of the templates, see `modules` and `imports`.
  const inlineTemplates = {
    ...tsFiles,
    from: /[^]+/g,
    to: (content: string) =>
      inlineTemplatesOf(content)
        .reverse()
        .reduce(
          (result, { start, end, body }) =>
            body === undefined
              ? result
              : result.slice(0, start) +
                [directive, pipe, pipeInBinding].reduce(
                  (migrated, matcher) => applyMatcher(migrated, matcher),
                  body,
                ) +
                result.slice(end),
          content,
        ),
    warn: (content: string) =>
      inlineTemplatesOf(content).flatMap(({ start, body }) =>
        body === undefined
          ? [
              {
                index: start,
                message: `The inline template can't be migrated, its TranslateModule, TranslatePipe and TranslateDirective are left: migrate it by hand`,
              },
            ]
          : [...body.matchAll(TRANSLATE_PIPE)].map(({ index }) => ({
              index: start + index,
              message: LEFT_PIPE_MESSAGE,
            })),
      ),
  };

  const modules = {
    ...tsFiles,
    from: /[^]+/g,
    to: (content: string) =>
      hasUnreadTemplate(content) ? content : migrateModuleUsages(content),
    warn: (content: string) =>
      moduleUsages(content).map((index) => ({
        index,
        message: LEFT_MODULE_MESSAGE,
      })),
  };

  const imports = {
    ...tsFiles,
    // The whole file: the symbols it imports are merged and their references renamed.
    from: /[^]+/g,
    to: migrateImports,
  };

  const constructorInjection = {
    ...noSpecFiles,
    from: /(?:private|protected|public)\s+(.*?)\s*:\s*(?:TranslateService|TranslatePipe\s*(?:,|\)))/g,
    to: (match: string) =>
      match.replace(/TranslateService|TranslatePipe/g, 'TranslocoService'),
  };

  // Where the handlers of `langChanges$` that need a hand are, by the content
  // of the file they are in.
  const handlersByHand = new Map<string, number[]>();

  const serviceUsage = {
    ...noSpecFiles,
    // The whole file: every name the service is injected as.
    from: /[^]+/g,
    // This is the last step to change a source, so the content that is
    // written is the one the warnings are given: they are looked up by it.
    to: (content: string) => {
      const { content: migrated, offsets } = takeOutMarks(
        migrateServiceUsage(content),
      );

      // Not over the ones of a file that is the same, with nothing to print.
      if (offsets.length > 0) handlersByHand.set(migrated, offsets);

      return migrated;
    },
    warn: (content: string) => [
      ...langChangeEventUsages(content),
      ...(handlersByHand.get(content) ?? []).map((index) => ({
        index,
        message: LANG_CHANGE_HANDLER_MESSAGE,
      })),
      ...serviceNames(content).flatMap((name) =>
        [
          ...content.matchAll(
            new RegExp(
              `${nameRegex(name)}\\s*\\.\\s*(${withoutCounterpart.join('|')})(?![\\w$])`,
              'g',
            ),
          ),
        ].map((match) => ({
          index: match.index,
          message: `${name}.${match[1]} has no counterpart in the TranslocoService, migrate it by hand`,
        })),
      ),
    ],
  };

  const specs = {
    files: 'spec.ts',
    from: /TranslateService|TranslatePipe/g,
    to: 'TranslocoService',
  };

  const htmlReplacements: Matcher[] = [
    {
      matchers: [directive],
      step: 'directives',
    },
    {
      matchers: [pipe, pipeInBinding],
      step: 'pipes',
    },
  ];
  const tsReplacements: Matcher[] = [
    {
      matchers: [inlineTemplates],
      step: 'inline templates',
    },
    {
      matchers: [modules],
      step: 'modules',
    },
    {
      matchers: [imports],
      step: 'imports',
    },
    {
      matchers: [constructorInjection],
      step: 'constructor injections',
    },
    {
      matchers: [serviceUsage],
      step: 'service usage',
    },
    {
      matchers: [specs],
      step: 'specs',
    },
  ];

  return { htmlReplacements, tsReplacements };
}

const CONTROL_FLOW_HEADER =
  /(?<![\w$])@(?:else\s+if|if|for|switch|case|defer|let)(?![\w$])/g;

/** A string of a template expression, or a `translate` pipe outside of one. */
const STRING_OR_PIPE =
  /('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)|(?<!\|)(\|\s*)translate\b/g;

/**
 * Renames the `translate` pipes in the headers of the control flow blocks and
 * in the expression of `@let`, the ones in a string of the expression aside.
 */
function migrateControlFlow(content: string) {
  let migrated = '';
  let last = 0;

  for (const { index, 0: keyword } of content.matchAll(CONTROL_FLOW_HEADER)) {
    if (index < last) continue;

    const from = index + keyword.length;
    const end =
      keyword === '@let'
        ? statementEnd(content, from)
        : headerEnd(content, from);

    if (end === -1) continue;

    migrated +=
      content.slice(last, from) +
      content
        .slice(from, end)
        .replace(STRING_OR_PIPE, (match, string?: string, pipe?: string) =>
          string ? match : `${pipe}transloco`,
        );
    last = end;
  }

  return migrated + content.slice(last);
}

/** The end of the parentheses after the keyword of a block, or -1 when it has none. */
function headerEnd(content: string, from: number) {
  const open = from + (/^\s*/.exec(content.slice(from))?.[0].length ?? 0);

  if (content[open] !== '(') return -1;

  const close = closingParen(content, open);

  return close === -1 ? -1 : close + 1;
}

/** The end of an `@let` statement, at its `;`, or -1 when it has none. */
function statementEnd(content: string, from: number) {
  for (let i = from; i < content.length; i++) {
    const char = content[i];

    if (char === "'" || char === '"' || char === '`') {
      for (i++; i < content.length && content[i] !== char; i++) {
        if (content[i] === '\\') i++;
      }
    } else if (char === ';') {
      return i;
    }
  }

  return -1;
}

/**
 * The ngx-translate symbols that have a Transloco counterpart. The module is
 * replaced by the standalone directive and pipe where it can be, before the
 * imports are, see `migrateModuleUsages`.
 */
const counterparts: Record<string, string> = {
  TranslateModule: 'TranslocoModule',
  TranslateService: 'TranslocoService',
  TranslatePipe: 'TranslocoPipe',
  TranslateDirective: 'TranslocoDirective',
};

const placeholder = '\0transloco-import\0';

/**
 * Moves the symbols of the ngx-translate imports that have a counterpart to
 * one import of `@jsverse/transloco`, after the first of them, and
 * renames their references. The ones without a counterpart keep their import,
 * and a symbol the file imports from Transloco already isn't imported twice.
 */
function migrateImports(content: string) {
  // The symbols an inline template the migration can't read may use.
  const leftForTemplates = hasUnreadTemplate(content)
    ? ['TranslateModule', 'TranslatePipe', 'TranslateDirective']
    : [];

  const imported = new Set(
    [
      ...content.matchAll(
        /import\s*{([^}]*)}\s*from\s*('|")@jsverse\/transloco\2/g,
      ),
    ].flatMap(([, names]) => specifiers(names).map(withoutType)),
  );
  // What the usages of the module became, the standalone symbols when it has none.
  const keepsModule = moduleUsages(content).length > 0;
  const moduleImports = [
    ...(keepsModule ? ['TranslocoModule'] : []),
    ...(!keepsModule || usagesOf(content, ['TranslocoDirective']).length > 0
      ? ['TranslocoDirective', 'TranslocoPipe']
      : []),
  ];
  const added: string[] = [];
  const renamed: string[] = [];
  const add = (specifier: string) => {
    if (!imported.has(specifier) && !added.includes(specifier)) {
      added.push(specifier);
    }
  };
  let placed = false;

  let migrated = content.replace(
    /import\s*{([^}]*)}\s*from\s*('|")(@?ngx-translate(?:\/[^'"]*)?)\2;?(\r?\n)?/g,
    (match, names: string, quote: string, module: string, eol = '') => {
      const all = specifiers(names);
      const others = all.filter((specifier) => {
        const [name, alias] = withoutType(specifier).split(/\s+as\s+/);
        const counterpart = leftForTemplates.includes(name)
          ? undefined
          : counterparts[name];

        if (!counterpart) return true;

        if (alias) {
          add(`${counterpart} as ${alias}`);
        } else {
          (name === 'TranslateModule' ? moduleImports : [counterpart]).forEach(
            add,
          );
          renamed.push(name);
        }

        return false;
      });

      if (others.length === all.length) return match;

      const kept = others.length
        ? `import { ${others.join(', ')} } from ${quote}${module}${quote};${eol}`
        : '';
      const first = placed ? '' : placeholder;

      placed = true;

      return kept + first;
    },
  );

  // An injected pipe becomes the service, see `constructorInjection`.
  if (
    renamed.includes('TranslatePipe') &&
    /:\s*TranslatePipe\b/.test(content)
  ) {
    add('TranslocoService');
  }

  for (const name of renamed) {
    // The type of an injected pipe is left to `constructorInjection`.
    const notAType = name === 'TranslatePipe' ? '(?<!:\\s*)' : '';

    migrated = migrated.replace(
      new RegExp(`${notAType}(?<![\\w$.])${name}(?![\\w$])`, 'g'),
      counterparts[name],
    );
  }

  const eol = content.includes('\r\n') ? '\r\n' : '\n';

  return migrated.replace(
    placeholder,
    added.length
      ? `import { ${added.join(', ')} } from '@jsverse/transloco';${eol}`
      : '',
  );
}

/** `a, b as c, type d` => `['a', 'b as c', 'type d']` */
function specifiers(names: string) {
  return names
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
}

/**
 * The uses of `LangChangeEvent` outside the imports. `onLangChange` becomes
 * `langChanges$`, which emits the language and no event, so a handler typed
 * with the event no longer compiles.
 */
function langChangeEventUsages(content: string) {
  return usagesOf(content, eventTypeNames(content)).map(({ index }) => ({
    index,
    message: `LangChangeEvent has no counterpart, langChanges$ emits the language itself: type the handler as (lang: string) and use lang instead of event.lang`,
  }));
}

/** The names the event is imported under, `LangChangeEvent as E` is used as `E`. */
function eventTypeNames(content: string) {
  const names = new Set(['LangChangeEvent']);

  for (const [, alias] of content.matchAll(
    /\bLangChangeEvent\s+as\s+([\w$]+)/g,
  )) {
    names.add(alias);
  }

  return names;
}

/** Where the names are used, outside the imports. */
function usagesOf(content: string, names: Iterable<string>) {
  // Blanked out, so that the indexes stay the ones of the file. Only the
  // statement itself, as a file without semicolons has no end to stop at.
  const withoutImports = content.replace(
    /^[ \t]*(?:import|export)\s+(?:type\s+)?(?:\*(?:\s+as\s+[\w$]+)?|[\w$]+\s*,?\s*)?(?:\{[^}]*\})?\s*from\s*['"][^'"]*['"]/gm,
    (statement) => statement.replace(/[^\n]/g, ' '),
  );
  const usage = new RegExp(
    `(?<![\\w$.])(?:${[...names].map((name) => name.replace(/\$/g, '\\$')).join('|')})(?![\\w$])`,
    'g',
  );

  return [...withoutImports.matchAll(usage)];
}

/**
 * Takes the `LangChangeEvent` out of the ngx-translate imports once nothing
 * else uses it, which is when the handlers that were typed with it are rewritten.
 */
function dropUnusedEventImports(content: string) {
  return content.replace(
    /import(\s+type)?\s*{([^}]*)}\s*from\s*('|")(@?ngx-translate(?:\/[^'"]*)?)\3(;?)(\r?\n)?/g,
    (
      match,
      type = '',
      names: string,
      quote: string,
      module: string,
      semicolon: string,
      eol = '',
    ) => {
      const all = specifiers(names);
      const kept = all.filter((specifier) => {
        const [name, alias] = withoutType(specifier).split(/\s+as\s+/);

        return (
          name !== 'LangChangeEvent' ||
          usagesOf(content, [alias ?? name]).length > 0
        );
      });

      if (kept.length === all.length) return match;

      return kept.length
        ? `import${type} { ${kept.join(', ')} } from ${quote}${module}${quote}${semicolon}${eol}`
        : '';
    },
  );
}

/** `type d` => `d` */
function withoutType(specifier: string) {
  return specifier.replace(/^type\s+/, '');
}

/** The calls of the TranslateService and their counterparts. */
const functionsMap: Record<string, string> = {
  instant: 'translate',
  transform: 'translate',
  get: 'selectTranslate',
  stream: 'selectTranslate',
  use: 'setActiveLang',
};

/** The properties of the TranslateService and their counterparts. */
const propsMap: Record<string, string> = {
  currentLang: 'getActiveLang()',
  onLangChange: 'langChanges$',
};

/**
 * The members of the TranslateService the TranslocoService has nothing like.
 * Its `getTranslation` and `setTranslation` take other arguments, but share
 * the names of members of the TranslocoService, so they can't be told apart.
 */
const withoutCounterpart = [
  // `set(key, value, lang)` is no `setTranslation(translation, lang)`.
  'set',
  'addLangs',
  'getLangs',
  'langs',
  'reloadLang',
  'resetLang',
  'getParsedResult',
  'getStreamOnTranslationChange',
  'getBrowserLang',
  'getBrowserCultureLang',
  'defaultLang',
  'onTranslationChange',
  'onDefaultLangChange',
  'translations',
  'currentLoader',
  'compiler',
  'parser',
  'missingTranslationHandler',
  'store',
];

/**
 * The names the file injects the service as, once the imports and the
 * constructor injections are migrated: the members and parameters of its
 * type, and the variables `inject()` gives it to.
 */
function serviceNames(content: string) {
  const names = [
    ...content.matchAll(
      /\b(?:private|protected|public)\s+(?:readonly\s+)?([\w$]+)\s*:\s*TranslocoService\b/g,
    ),
    ...content.matchAll(
      /(#?[\w$]+)\s*(?::\s*TranslocoService\s*)?=\s*inject\(\s*TranslocoService\b/g,
    ),
  ].map(([, name]) => name);

  return [...new Set(names)];
}

/** Where the name is used: on its own or on `this`, never as a member of something else. */
function nameRegex(name: string) {
  return `(?<![\\w$#]|(?<!this)\\.)${name.replace(/[$^.*+?()[\]{}|\\]/g, '\\$&')}`;
}

/**
 * Renames the calls and the properties of the service for every name it is
 * injected as. A `get()` emits once, as it did, with `take(1)`.
 */
function migrateServiceUsage(content: string) {
  // The handlers of the streams come first, as they are found by the name the
  // stream has in the source.
  const { content: withHandlers, retyped } = migrateLangChangeHandlers(
    content,
    serviceNames(content).flatMap((name) =>
      [
        ...content.matchAll(
          new RegExp(
            `${nameRegex(name)}\\s*\\.\\s*onLangChange(?![\\w$])(?=\\s*(?!\\())`,
            'g',
          ),
        ),
      ].map(({ index, 0: match }) => index + match.length),
    ),
    eventTypeNames(content),
  );
  let migrated = withHandlers;
  let took = false;

  for (const name of serviceNames(content)) {
    const target = nameRegex(name);
    const gets = [
      ...migrated.matchAll(new RegExp(`${target}\\s*\\.\\s*get\\s*\\(`, 'g')),
    ];

    // From the last call, so the offsets of the others hold.
    for (const match of gets.reverse()) {
      const close = closingParen(migrated, match.index + match[0].length - 1);
      const after = migrated.slice(close + 1);

      if (close === -1 || /^\s*\.pipe\(\s*take\(\s*1\s*\)\s*\)/.test(after)) {
        continue;
      }

      migrated = `${migrated.slice(0, close + 1)}.pipe(take(1))${after}`;
      took = true;
    }

    const call = (map: Record<string, string>, func: boolean) =>
      new RegExp(
        `(${target}\\s*\\.\\s*)(${Object.keys(map).join('|')})(?![\\w$])(?=\\s*${func ? '\\(' : '(?!\\()'})`,
        'g',
      );

    migrated = migrated
      .replace(
        call(functionsMap, true),
        (_, on: string, member: string) => `${on}${functionsMap[member]}`,
      )
      .replace(
        call(propsMap, false),
        (_, on: string, member: string) => `${on}${propsMap[member]}`,
      );
  }

  if (took) migrated = importTake(migrated);

  return retyped ? dropUnusedEventImports(migrated) : migrated;
}

/** The offset of the parenthesis closing the one at `open`, past the ones in strings, or -1. */
function closingParen(content: string, open: number) {
  let depth = 0;

  for (let i = open; i < content.length; i++) {
    const char = content[i];

    if (char === "'" || char === '"' || char === '`') {
      // To the end of the string, past its escapes.
      for (i++; i < content.length && content[i] !== char; i++) {
        if (content[i] === '\\') i++;
      }
    } else if (char === '(') {
      depth++;
    } else if (char === ')' && --depth === 0) {
      return i;
    }
  }

  return -1;
}

/**
 * Imports `take` from `rxjs/operators`, as the root of rxjs 6, a supported
 * peer, doesn't export it, along with the other operators of the file, unless
 * it's imported already.
 */
function importTake(content: string) {
  if (
    /import\s*{[^}]*\btake\b[^}]*}\s*from\s*('|")rxjs(\/operators)?\1/.test(
      content,
    )
  ) {
    return content;
  }

  const rxjs = /import\s*{([^}]*)}\s*from\s*('|")rxjs\/operators\2/;

  if (rxjs.test(content)) {
    // Added to the names as they are written, `type` modifiers included.
    return content.replace(rxjs, (match, names: string) =>
      match.replace(`{${names}}`, `{${names.replace(/,?\s*$/, '')}, take }`),
    );
  }

  // Up to the end of the line, so a comment or a semicolon after the import
  // stays with it. Written with or without semicolons.
  const imports = [
    ...content.matchAll(
      /^import\s(?:[^'"]*?\sfrom\s*)?('|")[^'"\r\n]+\1[^\r\n]*(\r?\n)?/gm,
    ),
  ];
  const last = imports.at(-1);
  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  const at = last ? last.index + last[0].length : 0;
  const line = `import { take } from 'rxjs/operators';${eol}`;

  return last && !last[1]
    ? `${content.slice(0, at)}${eol}${line}${content.slice(at)}`
    : `${content.slice(0, at)}${line}${content.slice(at)}`;
}

/**
 * The templates written in the components of the source, from the quote that
 * opens them to the one that closes them. `body` is the content between the
 * quotes, missing when the migration can't read it: an interpolation of a
 * template string, a concatenation, or no string at all.
 */
function inlineTemplatesOf(content: string) {
  const templates: { start: number; end: number; body?: string }[] = [];

  for (const match of templateProperties(content)) {
    const start = match.index + match[0].length;
    const quote = content[start];

    if (quote !== "'" && quote !== '"' && quote !== '`') {
      templates.push({ start: match.index, end: start });
      continue;
    }

    let end = start + 1;

    while (end < content.length && content[end] !== quote) {
      end += content[end] === '\\' ? 2 : 1;
    }

    const body = content.slice(start + 1, end);
    // A translate attribute without a value would be left in a template
    // whose directive is renamed.
    const readable =
      end < content.length &&
      !(quote === '`' && body.includes('${')) &&
      !/^\s*\+/.test(content.slice(end + 1)) &&
      !new RegExp(bareTranslate).test(body);

    templates.push(
      readable
        ? { start: start + 1, end, body }
        : { start: match.index, end: start },
    );
  }

  return templates;
}

/** The `template` properties of the `@Component()` decorators. */
function templateProperties(content: string) {
  return [...content.matchAll(/@Component\s*\(/g)].flatMap((component) => {
    const open = component.index + component[0].length - 1;
    const close = closingParen(content, open);
    const decorator = content.slice(0, close === -1 ? content.length : close);
    const properties = /(?<![\w$.])template\s*:\s*/g;

    properties.lastIndex = open;

    return [...decorator.matchAll(properties)];
  });
}

/** Whether the source has an inline template the migration can't read. */
function hasUnreadTemplate(content: string) {
  return inlineTemplatesOf(content).some(({ body }) => body === undefined);
}
