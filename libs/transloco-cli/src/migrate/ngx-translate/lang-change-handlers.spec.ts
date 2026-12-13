import { describe, expect, it } from 'vitest';

import { applyMatcher } from './apply-matcher';
import { generateMatchers } from './migration-matchers';

/**
 * The `onLangChange` handlers through the TS steps of the migration, on a
 * class whose body is given. What comes back is the body, as migrated, and
 * the warnings about the handlers, each with the line of the whole file.
 */
function migrate(body: string, { imports = 'LangChangeEvent' } = {}) {
  const source = `import { inject } from '@angular/core';
import { TranslateService, ${imports} } from '@ngx-translate/core';

export class A {
  private translate = inject(TranslateService);
  lang = '';

  init() {
${body
  .split('\n')
  .map((line) => `    ${line}`)
  .join('\n')}
  }
}
`;
  const steps = generateMatchers()
    .tsReplacements.flatMap(({ matchers }) => matchers)
    .filter(({ files }) => files === '.ts');
  const migrated = steps.reduce(
    (content, matcher) => applyMatcher(content, matcher),
    source,
  );
  const lines = migrated.split('\n');
  const start = lines.indexOf('  init() {') + 1;

  return {
    migrated,
    body: lines
      .slice(start, lines.lastIndexOf('  }'))
      .map((line) => line.slice(4))
      .join('\n'),
    warnings: steps
      .flatMap((matcher) => matcher.warn?.(migrated) ?? [])
      .filter(({ message }) => message.startsWith('langChanges$ emits'))
      .map(({ index }) => migrated.slice(0, index).split('\n').length),
    eventTypeWarnings: steps
      .flatMap((matcher) => matcher.warn?.(migrated) ?? [])
      .filter(({ message }) => message.startsWith('LangChangeEvent'))
      .map(({ index }) => migrated.slice(0, index).split('\n').length),
  };
}

/** The line of the first statement of the body in the file. */
const FIRST_LINE = 10;

describe('onLangChange handlers', () => {
  describe('rewritten', () => {
    it.each([
      [
        'an arrow function without parentheses',
        `this.translate.onLangChange.subscribe(e => (this.lang = e.lang));`,
        `this.translate.langChanges$.subscribe(e => (this.lang = e));`,
      ],
      [
        'a handler next to an identifier that ends with a letter outside ASCII',
        `const donnée = { lang: 'fr' };
this.translate.onLangChange.subscribe((e) => use(donnée.lang, e.lang));`,
        `const donnée = { lang: 'fr' };
this.translate.langChanges$.subscribe((e) => use(donnée.lang, e));`,
      ],
      [
        'a parameter named with letters outside ASCII',
        `this.translate.onLangChange.subscribe((événement) => use(événement.lang));`,
        `this.translate.langChanges$.subscribe((événement) => use(événement));`,
      ],
      [
        'an arrow function with an expression body',
        `this.translate.onLangChange.subscribe((e) => e.lang);`,
        `this.translate.langChanges$.subscribe((e) => e);`,
      ],
      [
        'an async arrow function',
        `this.translate.onLangChange.subscribe(async (e) => { await load(e.lang); });`,
        `this.translate.langChanges$.subscribe(async (e) => { await load(e); });`,
      ],
      [
        'a parameter typed with the event',
        `this.translate.onLangChange.subscribe((e: LangChangeEvent) => (this.lang = e.lang));`,
        `this.translate.langChanges$.subscribe((e: string) => (this.lang = e));`,
      ],
      [
        'a parameter typed with an aliased event',
        `this.translate.onLangChange.subscribe((e: LCE) => e.lang);`,
        `this.translate.langChanges$.subscribe((e: string) => e);`,
        'LangChangeEvent as LCE',
      ],
      [
        'a parameter typed any',
        `this.translate.onLangChange.subscribe((e: any) => e.lang);`,
        `this.translate.langChanges$.subscribe((e: any) => e);`,
      ],
      [
        'a return type',
        `this.translate.onLangChange.subscribe((e: LangChangeEvent): void => { this.lang = e.lang; });`,
        `this.translate.langChanges$.subscribe((e: string): void => { this.lang = e; });`,
      ],
      [
        'several reads and a block body',
        `this.translate.onLangChange.subscribe((e) => {
  console.log(e.lang);
  this.lang = e . lang;
  if (e.lang === 'en') {
    run(() => e.lang.toUpperCase());
  }
});`,
        `this.translate.langChanges$.subscribe((e) => {
  console.log(e);
  this.lang = e;
  if (e === 'en') {
    run(() => e.toUpperCase());
  }
});`,
      ],
      [
        'a function expression',
        `this.translate.onLangChange.subscribe(function (e: LangChangeEvent) {
  this.lang = e.lang;
});`,
        `this.translate.langChanges$.subscribe(function (e: string) {
  this.lang = e;
});`,
      ],
      [
        'a regular expression that has the text of a read, and one with a quote',
        `this.translate.onLangChange.subscribe((e) => e.lang.match(/e.lang/) ?? e.lang.replace(/'/g, ''));`,
        `this.translate.langChanges$.subscribe((e) => e.match(/e.lang/) ?? e.replace(/'/g, ''));`,
      ],
      [
        'a regular expression with a parenthesis, right after the arrow',
        `this.translate.onLangChange.subscribe((e) => /\\)/.test(e.lang));`,
        `this.translate.langChanges$.subscribe((e) => /\\)/.test(e));`,
      ],
      [
        'a division',
        `this.translate.onLangChange.subscribe((e) => (total / count) * e.lang.length);`,
        `this.translate.langChanges$.subscribe((e) => (total / count) * e.length);`,
      ],
      [
        'a template literal',
        'this.translate.onLangChange.subscribe((e) => log(`now ${e.lang}, was e.lang`));',
        'this.translate.langChanges$.subscribe((e) => log(`now ${e}, was e.lang`));',
      ],
      [
        'the text of a string or a comment',
        `this.translate.onLangChange.subscribe((e) => {
  // e.lang
  log('e.lang', e.lang);
});`,
        `this.translate.langChanges$.subscribe((e) => {
  // e.lang
  log('e.lang', e);
});`,
      ],
      [
        'a property that is named like the parameter',
        `this.translate.onLangChange.subscribe((e) => (this.e = other.e.lang + e.lang));`,
        `this.translate.langChanges$.subscribe((e) => (this.e = other.e.lang + e));`,
      ],
      [
        'a destructured language',
        `this.translate.onLangChange.subscribe(({ lang }) => (this.lang = lang));`,
        `this.translate.langChanges$.subscribe((lang) => (this.lang = lang));`,
      ],
      [
        'a destructured language typed with the event',
        `this.translate.onLangChange.subscribe(({ lang }: LangChangeEvent) => (this.lang = lang));`,
        `this.translate.langChanges$.subscribe((lang: string) => (this.lang = lang));`,
      ],
      [
        'the next of an observer',
        `this.translate.onLangChange.subscribe({
  next: (e: LangChangeEvent) => (this.lang = e.lang),
  error: (e) => report(e),
});`,
        `this.translate.langChanges$.subscribe({
  next: (e: string) => (this.lang = e),
  error: (e) => report(e),
});`,
      ],
      [
        'the next method of an observer',
        `this.translate.onLangChange.subscribe({
  next(e) {
    this.lang = e.lang;
  },
});`,
        `this.translate.langChanges$.subscribe({
  next(e) {
    this.lang = e;
  },
});`,
      ],
      [
        'operators that do not see the events',
        `this.translate.onLangChange
  .pipe(takeUntil(this.destroy$), take(3), first())
  .subscribe((e) => (this.lang = e.lang));`,
        `this.translate.langChanges$
  .pipe(takeUntil(this.destroy$), take(3), first())
  .subscribe((e) => (this.lang = e));`,
      ],
      [
        'a handler of the other arguments of subscribe',
        `this.translate.onLangChange.subscribe((e) => (this.lang = e.lang), (error) => report(error));`,
        `this.translate.langChanges$.subscribe((e) => (this.lang = e), (error) => report(error));`,
      ],
    ])(
      `GIVEN %s on an onLangChange subscription
       WHEN the migration runs
       THEN the handler takes the language and nothing is printed`,
      (_, before, after, imports) => {
        const result = migrate(before, imports ? { imports } : undefined);

        expect(result.body).toBe(after);
        expect(result.warnings).toEqual([]);
        expect(result.eventTypeWarnings).toEqual([]);
      },
    );

    it(`GIVEN an observer where the next is after the spread
        WHEN the migration runs
        THEN the next is rewritten`, () => {
      const result = migrate(
        `this.translate.onLangChange.subscribe({ ...observer, next: (e) => e.lang });`,
      );

      expect(result.body).toBe(
        `this.translate.langChanges$.subscribe({ ...observer, next: (e) => e });`,
      );
      expect(result.warnings).toEqual([]);
    });

    it(`GIVEN a handler typed with the event, the last use of it
        WHEN the migration runs
        THEN the import of the event is dropped, and the rest of the import stays`, () => {
      const result = migrate(
        `this.translate.onLangChange.subscribe((e: LangChangeEvent) => e.lang);`,
      );

      expect(result.migrated).not.toContain('LangChangeEvent');
      expect(result.migrated).not.toContain('@ngx-translate/core');
      expect(result.migrated).toContain(
        `import { TranslocoService } from '@jsverse/transloco';`,
      );
    });

    it(`GIVEN a handler typed with the event, and another use of it elsewhere
        WHEN the migration runs
        THEN its import stays, and the use is printed`, () => {
      const result = migrate(
        `this.translate.onLangChange.subscribe((e: LangChangeEvent) => e.lang);
const last: LangChangeEvent | undefined = undefined;`,
      );

      expect(result.migrated).toContain(
        `import { LangChangeEvent } from '@ngx-translate/core';`,
      );
      expect(result.eventTypeWarnings).toEqual([FIRST_LINE + 1]);
      expect(result.warnings).toEqual([]);
    });
  });

  describe('left for the user', () => {
    it.each([
      [
        'a function without parameters reads the event as its arguments',
        `this.translate.onLangChange.subscribe(function () { return arguments[0].lang; });`,
      ],
      [
        'the observer has a quoted key that might be the next',
        `this.translate.onLangChange.subscribe({ 'next': (e) => e.lang });`,
      ],
      [
        'the translations are read',
        `this.translate.onLangChange.subscribe((e) => load(e.translations));`,
      ],
      [
        'the language and the translations are read',
        `this.translate.onLangChange.subscribe((e) => load(e.lang, e.translations));`,
      ],
      [
        'the event is passed on',
        `this.translate.onLangChange.subscribe((e) => this.handle(e));`,
      ],
      [
        'the event is stored',
        `this.translate.onLangChange.subscribe((e) => { this.last = e; });`,
      ],
      [
        'the event is spread',
        `this.translate.onLangChange.subscribe((e) => ({ ...e }));`,
      ],
      [
        'the language is read with a question mark',
        `this.translate.onLangChange.subscribe((e) => e?.lang);`,
      ],
      [
        'the language is read by a key',
        `this.translate.onLangChange.subscribe((e) => e['lang']);`,
      ],
      [
        'the language is assigned',
        `this.translate.onLangChange.subscribe((e) => { e.lang = 'en'; });`,
      ],
      [
        'the language is incremented',
        `this.translate.onLangChange.subscribe((e) => { e.lang += 'x'; });`,
      ],
      [
        'the language is deleted',
        `this.translate.onLangChange.subscribe((e) => { delete e.lang; });`,
      ],
      [
        'an inner function has a parameter of the same name',
        `this.translate.onLangChange.subscribe((e) => items.map((e) => e.lang));`,
      ],
      [
        'an inner scope declares the same name',
        `this.translate.onLangChange.subscribe((e) => { const f = () => { const e = 1; return e.lang; }; });`,
      ],
      [
        'the arguments of the function are read',
        `this.translate.onLangChange.subscribe(function ({ lang }) { return arguments[0]; });`,
      ],
      [
        'other properties are destructured',
        `this.translate.onLangChange.subscribe(({ lang, translations }) => load(lang, translations));`,
      ],
      [
        'the language is renamed',
        `this.translate.onLangChange.subscribe(({ lang: language }) => load(language));`,
      ],
      [
        'the destructured language has a default',
        `this.translate.onLangChange.subscribe(({ lang = 'en' }) => load(lang));`,
      ],
      [
        'the parameter has a default',
        `this.translate.onLangChange.subscribe((e = defaults) => e.lang);`,
      ],
      [
        'the parameter has a type of its own that is read',
        `this.translate.onLangChange.subscribe((e: Foo) => e.lang);`,
      ],
      [
        'there are two parameters',
        `this.translate.onLangChange.subscribe((e, i) => e.lang);`,
      ],
      [
        'the handler is a method',
        `this.translate.onLangChange.subscribe(this.onChange);`,
      ],
      [
        'the handler is a call',
        `this.translate.onLangChange.subscribe(this.onChange.bind(this));`,
      ],
      [
        'the handler is a function of the file',
        `this.translate.onLangChange.subscribe(onChange);`,
      ],
      [
        'the next of an observer is a method',
        `this.translate.onLangChange.subscribe({ next: this.onChange });`,
      ],
      [
        'the next of an observer is the shorthand',
        `this.translate.onLangChange.subscribe({ next });`,
      ],
      [
        'an observer is spread',
        `this.translate.onLangChange.subscribe({ ...observer });`,
      ],
      [
        'an observer is spread after the next',
        `this.translate.onLangChange.subscribe({ next: (e) => e.lang, ...observer });`,
      ],
      [
        'the body of the handler has type arguments and an error handler follows',
        `this.translate.onLangChange.subscribe((e) => use<string>(e.lang), (err) => report(err));`,
      ],
      [
        'the body of the handler has type arguments with a comma',
        `this.translate.onLangChange.subscribe((e) => consume<string, number>(e.lang, 1));`,
      ],
      [
        'an operator reads the event',
        `this.translate.onLangChange.pipe(map((e) => e.lang)).subscribe((lang) => load(lang));`,
      ],
      [
        'an operator is not known',
        `this.translate.onLangChange.pipe(distinctUntilChanged()).subscribe((e) => e.lang);`,
      ],
      [
        'there is no handler after an operator',
        `this.translate.onLangChange.pipe(map((e) => e.lang)).subscribe();`,
      ],
      [
        'a regular expression holding a quote hides what follows it',
        `this.translate.onLangChange.subscribe((e) => { this.lang = e.lang.replace(/'/g, ''); load(e.translations); });`,
      ],
      ['the stream is kept', `const changes = this.translate.onLangChange;`],
      [
        'the stream is passed on',
        `merge(this.translate.onLangChange, other$).subscribe((e) => e.lang);`,
      ],
      [
        'the stream is used some other way',
        `this.translate.onLangChange.asObservable().subscribe((e) => e.lang);`,
      ],
    ])(
      `GIVEN a handler where %s
       WHEN the migration runs
       THEN the stream is renamed and a warning names the line`,
      (_, before) => {
        const result = migrate(before);

        expect(result.body).toBe(
          before.replace('onLangChange', 'langChanges$'),
        );
        expect(result.warnings).toEqual([FIRST_LINE]);
      },
    );

    it(`GIVEN a handler that reads the translations, typed with the event
        WHEN the migration runs
        THEN the type is left, with its import, and both the type and the handler are printed`, () => {
      const result = migrate(
        `this.translate.onLangChange.subscribe((e: LangChangeEvent) => load(e.translations));`,
      );

      expect(result.body).toBe(
        `this.translate.langChanges$.subscribe((e: LangChangeEvent) => load(e.translations));`,
      );
      expect(result.migrated).toContain(
        `import { LangChangeEvent } from '@ngx-translate/core';`,
      );
      expect(result.warnings).toEqual([FIRST_LINE]);
      expect(result.eventTypeWarnings).toEqual([FIRST_LINE]);
    });

    it(`GIVEN several handlers, one of them to be left
        WHEN the migration runs
        THEN only that one is printed, on its own line`, () => {
      const result =
        migrate(`this.translate.onLangChange.subscribe((e) => e.lang);
this.translate.onLangChange.subscribe((e) => this.handle(e));
this.translate.onLangChange.subscribe(({ lang }) => lang);`);

      expect(result.body).toBe(`this.translate.langChanges$.subscribe((e) => e);
this.translate.langChanges$.subscribe((e) => this.handle(e));
this.translate.langChanges$.subscribe((lang) => lang);`);
      expect(result.warnings).toEqual([FIRST_LINE + 1]);
    });

    it(`GIVEN a handler to be left inside one that is rewritten
        WHEN the migration runs
        THEN the outer one is rewritten and the inner one is printed`, () => {
      const result = migrate(`this.translate.onLangChange.subscribe((e) => {
  this.lang = e.lang;
  this.translate.onLangChange.subscribe((inner) => this.handle(inner));
});`);

      expect(result.body).toBe(`this.translate.langChanges$.subscribe((e) => {
  this.lang = e;
  this.translate.langChanges$.subscribe((inner) => this.handle(inner));
});`);
      expect(result.warnings).toEqual([FIRST_LINE + 2]);
    });
  });

  describe('left as they are, with no warning', () => {
    it.each([
      ['there is no handler', `this.translate.onLangChange.subscribe();`],
      [
        'the handler has no parameter',
        `this.translate.onLangChange.subscribe(() => this.refresh());`,
      ],
      [
        'the handler ignores its parameter',
        `this.translate.onLangChange.subscribe((e) => this.refresh());`,
      ],
      [
        'the handler ignores its parameter, of a type of its own',
        `this.translate.onLangChange.subscribe((e: Foo) => this.refresh());`,
      ],
      [
        'only the errors are handled',
        `this.translate.onLangChange.subscribe(undefined, (error) => report(error));`,
      ],
      [
        'the observer has no next',
        `this.translate.onLangChange.subscribe({ error: (e) => report(e) });`,
      ],
      [
        'the stream is not the one of the service',
        `this.other.onLangChange.subscribe((e) => this.handle(e));`,
      ],
    ])(
      `GIVEN a subscription where %s
       WHEN the migration runs
       THEN the stream is renamed, the rest is as it was and nothing is printed`,
      (_, before) => {
        const result = migrate(before);

        expect(result.body).toBe(
          before.replace(
            'this.translate.onLangChange',
            'this.translate.langChanges$',
          ),
        );
        expect(result.warnings).toEqual([]);
      },
    );

    it(`GIVEN a handler that ignores its parameter, typed with the event
        WHEN the migration runs
        THEN the type becomes string`, () => {
      const result = migrate(
        `this.translate.onLangChange.subscribe((e: LangChangeEvent) => this.refresh());`,
      );

      expect(result.body).toBe(
        `this.translate.langChanges$.subscribe((e: string) => this.refresh());`,
      );
      expect(result.warnings).toEqual([]);
    });
  });
});
