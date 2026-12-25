// noinspection AngularUndefinedBinding

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, test, vi } from 'vitest';

import { applyMatcher } from './apply-matcher';
import { migrateNgxTranslate } from './migrate-ngx-translate';
import {
  PIPE_IN_BINDING_REGEX,
  PIPE_REGEX,
  generateMatchers,
} from './migration-matchers';
import { migrateModuleUsages, moduleUsages } from './module-usages';

describe('ngx-translate migration', () => {
  let dir: string;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'transloco-cli-ngx-'));
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  describe('Positive regex tests', () => {
    describe('Pipe in binding', () => {
      test.each([
        {
          testCase: `<component [header]="'hello.world' | translate">`,
          match: [`]="'hello.world' | translate"`],
        },
        {
          testCase: `<component [header]="'hello.world' | translate | anotherPipe">`,
          match: [`]="'hello.world' | translate | anotherPipe"`],
        },
        {
          testCase: `<component [header]="'hello' | translate:params | anotherPipe">`,
          match: [`]="'hello' | translate:params | anotherPipe"`],
        },
        {
          testCase: `<component [title]="titleMap[reportType] | translate">`,
          match: [`]="titleMap[reportType] | translate"`],
        },
        {
          testCase: `<component [matTooltip]="('foo.bar' | translate) + ': ' + (value | number: '1.0-2')">`,
          match: [
            `]="('foo.bar' | translate) + ': ' + (value | number: '1.0-2')"`,
          ],
        },
        {
          testCase: `<compnent [title]="'Hello, ' + ('mom' | translate) | fooBar">`,
          match: [`]="'Hello, ' + ('mom' | translate) | fooBar"`],
        },
        {
          testCase: `<div *ngIf="'hello.world' | translate as title">`,
          match: [`*ngIf="'hello.world' | translate as title"`],
        },
        {
          testCase: `<edge-wizard-step [label]="'Restore Options' | translate" [validatingMessage]="'Processing archive...'|translate"`,
          match: [
            `]="'Restore Options' | translate"`,
            `]="'Processing archive...'|translate"`,
          ],
        },
      ])(
        `GIVEN test case with translate pipe in binding: $testCase
          WHEN PIPE_IN_BINDING_REGEX is applied
          THEN it matches: $match`,
        ({ testCase, match }) => {
          const regex = new RegExp(PIPE_IN_BINDING_REGEX, 'gm');
          const result = testCase.match(regex);

          expect(result).toMatchObject(match);
        },
      );
    });

    describe('Pipe', () => {
      test.each([
        {
          testCase: `<component>{{ "hello.world" | translate }}</component>`,
          match: [`{{ "hello.world" | translate }}`],
        },
        {
          testCase: `<component>{{ "hello.world" | translate | anotherPipe | oneMore }}</component>`,
          match: [`{{ "hello.world" | translate | anotherPipe | oneMore }}`],
        },
        {
          testCase: `<component>{{ "hello" | translate: { name: 'John' } }}</component>`,
          match: [`{{ "hello" | translate: { name: 'John' } }}`],
        },
        {
          testCase: `<component>{{ titleMap[reportType] | translate }}</component>`,
          match: [`{{ titleMap[reportType] | translate }}`],
        },
        {
          testCase: `<component>{{ ('foo.bar' | translate) + ': ' + (value | number: '1.0-2') }}</component>`,
          match: [
            `{{ ('foo.bar' | translate) + ': ' + (value | number: '1.0-2') }}`,
          ],
        },
        {
          testCase: `<compnent>{{ 'Hello, ' + ('mom' | translate) | fooBar }}</compnent>`,
          match: [`{{ 'Hello, ' + ('mom' | translate) | fooBar }}`],
        },
        {
          testCase: `{{"1" | translate}} {{errorCounter}} {{"2" | translate}}`,
          match: [`{{"1" | translate}}`, `{{"2" | translate}}`],
        },
      ])(
        `GIVEN test case with translate pipe in interpolation: $testCase
          WHEN PIPE_REGEX is applied
          THEN it matches: $match`,
        ({ testCase, match }) => {
          const regex = new RegExp(PIPE_REGEX, 'gm');
          const result = testCase.match(regex);

          expect(result).toMatchObject(match);
        },
      );
    });
  });

  describe('Negative regex tests', () => {
    describe('Pipe in binding', () => {
      test.each([
        {
          testCase: `<component [header]="'hello.world' | transloco">`,
        },
        {
          testCase: `<component [header]="'hello.world' | somePipe | anotherPipe">`,
        },
        {
          testCase: `<component [header]="'hello' | transloco:params | anotherPipe">`,
        },
        {
          testCase: `<component [title]="titleMap[reportType] | fooBar">`,
        },
        {
          testCase: `<component [matTooltip]="('foo.bar' | transloco) + ': ' + (value | number: '1.0-2')">`,
        },
        {
          testCase: `<compnent [title]="'Hello World ' + ('mom' | transloco) | fooBar">`,
        },
        {
          testCase: `<a [title]="'admin.1' | lowercase
              | translate"
          </a>`,
        },
      ])(
        `GIVEN test case without translate pipe in binding: $testCase
          WHEN PIPE_IN_BINDING_REGEX is applied
          THEN it does not match`,
        ({ testCase }) => {
          const regex = new RegExp(PIPE_IN_BINDING_REGEX, 'gm');
          const result = testCase.match(regex);

          expect(result).toBeNull();
        },
      );
    });

    describe('Pipe', () => {
      test.each([
        {
          testCase: `<component>{{ "hello.world" | transloco }}</component>`,
        },
        {
          testCase: `<component>{{ "hello.world" | transloco | anotherPipe | oneMore }}</component>`,
        },
        {
          testCase: `<component>{{ "hello" | transloco: { name: 'John' } }}</component>`,
        },
        {
          testCase: `<component>{{ titleMap[reportType] | somePipe }}</component>`,
        },
        {
          testCase: `<component>{{ ('foo.bar' | transloco) + ': ' + (value | number: '1.0-2') }}</component>`,
        },
        {
          testCase: `<compnent>{{ 'Hello, ' + ('mom' | transloco) | fooBar }}</compnent>`,
        },
      ])(
        `GIVEN test case without translate pipe in interpolation: $testCase
          WHEN PIPE_REGEX is applied
          THEN it does not match`,
        ({ testCase }) => {
          const regex = new RegExp(PIPE_REGEX, 'gm');
          const result = testCase.match(regex);

          expect(result).toBeNull();
        },
      );
    });
  });

  describe('HTML template', () => {
    it(`GIVEN HTML template files with ngx-translate pipes
        WHEN migration runs
        THEN all translate pipes are replaced with transloco pipes`, () => {
      // Define the template directories
      const ngxTranslateDir = path.join(
        import.meta.dirname,
        'tests/templates/pipes/ngx-translate',
      );
      const translocoDir = path.join(
        import.meta.dirname,
        'tests/templates/pipes/transloco',
      );

      // Find all template files
      const templateFiles = fs
        .readdirSync(ngxTranslateDir)
        .filter((file) => file.endsWith('.html'));

      // Copy template files into the folder that is migrated
      for (const file of templateFiles) {
        fs.copyFileSync(path.join(ngxTranslateDir, file), path.join(dir, file));
      }

      // Run the migration
      migrateNgxTranslate({ input: dir });

      // Verify that each file was updated correctly
      for (const file of templateFiles) {
        const updatedContent = fs.readFileSync(path.join(dir, file), 'utf8');
        const expectedContent = fs.readFileSync(
          path.join(translocoDir, file),
          'utf8',
        );
        expect(updatedContent).toBe(expectedContent);
      }
    });
  });

  describe('Modules', () => {
    const migrateModules = (source: string) => {
      const { tsReplacements } = generateMatchers();

      return tsReplacements
        .filter(({ step }) => step === 'modules' || step === 'imports')
        .flatMap(({ matchers }) => matchers)
        .reduce(applyMatcher, source);
    };

    it(`GIVEN a module importing TranslateModule.forRoot
        WHEN the modules and imports steps run
        THEN it imports the standalone directive and pipe instead`, () => {
      const result = migrateModules(
        [
          `import { TranslateModule } from '@ngx-translate/core';`,
          ``,
          `@NgModule({ imports: [TranslateModule.forRoot()] })`,
          `export class AppModule {}`,
        ].join('\n'),
      );

      expect(result).toContain(
        `import { TranslocoDirective, TranslocoPipe } from '@jsverse/transloco';`,
      );
      expect(result).toContain(`imports: [TranslocoDirective, TranslocoPipe]`);
      expect(result).not.toContain('TranslocoModule');
    });

    it(`GIVEN a module importing TranslateModule next to other ngx-translate symbols
        WHEN the modules and imports steps run
        THEN the other symbols stay and the standalone directive and pipe are imported`, () => {
      const result = migrateModules(
        [
          `import { TranslateModule, TranslateLoader } from '@ngx-translate/core';`,
          ``,
          `@NgModule({ imports: [TranslateModule.forChild()] })`,
          `export class FeatureModule {}`,
        ].join('\n'),
      );

      expect(result).toContain(
        `import { TranslateLoader } from '@ngx-translate/core';`,
      );
      expect(result).toContain(
        `import { TranslocoDirective, TranslocoPipe } from '@jsverse/transloco';`,
      );
      expect(result).toContain(`imports: [TranslocoDirective, TranslocoPipe]`);
    });

    it(`GIVEN a module re-exporting TranslateModule
        WHEN the modules and imports steps run
        THEN the standalone declarables are imported as well as exported`, () => {
      const result = migrateModules(
        [
          `import { TranslateModule } from '@ngx-translate/core';`,
          ``,
          `@NgModule({`,
          `  exports: [CommonModule, TranslateModule],`,
          `})`,
          `export class SharedModule {}`,
        ].join('\n'),
      );

      expect(result).toContain(
        `exports: [CommonModule, TranslocoDirective, TranslocoPipe], imports: [TranslocoDirective, TranslocoPipe],`,
      );
    });

    it(`GIVEN a module that both imports and re-exports TranslateModule
        WHEN the modules and imports steps run
        THEN the imports array is not given duplicate entries`, () => {
      const result = migrateModules(
        [
          `import { TranslateModule } from '@ngx-translate/core';`,
          ``,
          `@NgModule({`,
          `  imports: [TranslateModule.forChild()],`,
          `  exports: [TranslateModule],`,
          `})`,
          `export class SharedModule {}`,
        ].join('\n'),
      );

      expect(result).toContain(`imports: [TranslocoDirective, TranslocoPipe],`);
      expect(result).toContain(`exports: [TranslocoDirective, TranslocoPipe],`);
      expect(result.match(/TranslocoDirective/g)).toHaveLength(3);
    });

    it.each([
      [`@NgModule({ imports: SHARED, exports: [TranslateModule] })`],
      [`@NgModule({ ...base, exports: [TranslateModule] })`],
      [`const M = [TranslateModule];\n@NgModule({ exports: M })`],
      [`const M = [TranslateModule];\n@NgModule({ exports: [...M] })`],
      [`export const testing = TranslateModule;`],
      [`export type M = ModuleWithProviders<TranslateModule>;`],
      [`export const get = () => { return TranslateModule; };`],
      [`const o = { overrideModules: [[TranslateModule, { set: {} }]] };`],
    ])(
      `GIVEN %s, where two symbols cannot replace the module
        WHEN the modules and imports steps run
        THEN the deprecated TranslocoModule takes its place and is pointed at`,
      (source) => {
        const result = migrateModules(
          `import { TranslateModule } from '@ngx-translate/core';\n${source}`,
        );
        const expected = source.replace('TranslateModule', 'TranslocoModule');

        expect(result).toBe(
          `import { TranslocoModule } from '@jsverse/transloco';\n${expected}`,
        );
        expect(moduleUsages(result)).toEqual([
          result.lastIndexOf('TranslocoModule'),
        ]);
      },
    );

    it(`GIVEN a forRoot() call with nested parentheses kept in a variable
        WHEN the modules and imports steps run
        THEN the whole call is replaced by the module`, () => {
      const result = migrateModules(
        [
          `import { TranslateModule } from '@ngx-translate/core';`,
          `export const testing = TranslateModule.forRoot({ loader: { useValue: of({}) }, x: f() });`,
        ].join('\n'),
      );

      expect(result).toBe(
        [
          `import { TranslocoModule } from '@jsverse/transloco';`,
          `export const testing = TranslocoModule;`,
        ].join('\n'),
      );
    });

    it(`GIVEN a module in a list of imports and another in a variable
        WHEN the modules and imports steps run
        THEN the standalone symbols and the module are both imported`, () => {
      const result = migrateModules(
        [
          `import { TranslateModule } from '@ngx-translate/core';`,
          `const SHARED = [CommonModule, TranslateModule];`,
          `@Component({ imports: [...SHARED] }) class A {}`,
          `export const m = TranslateModule;`,
        ].join('\n'),
      );

      expect(result).toBe(
        [
          `import { TranslocoModule, TranslocoDirective, TranslocoPipe } from '@jsverse/transloco';`,
          `const SHARED = [CommonModule, TranslocoDirective, TranslocoPipe];`,
          `@Component({ imports: [...SHARED] }) class A {}`,
          `export const m = TranslocoModule;`,
        ].join('\n'),
      );
    });

    it.each([`'imports'`, `['imports']`])(
      `GIVEN a re-exporting module whose imports key is written %s
        WHEN the modules and imports steps run
        THEN that array is extended instead of adding a second imports`,
      (key) => {
        const result = migrateModules(
          `@NgModule({ ${key}: [CommonModule], exports: [TranslateModule] })`,
        );

        expect(result).toBe(
          `@NgModule({ ${key}: [CommonModule, TranslocoDirective, TranslocoPipe], exports: [TranslocoDirective, TranslocoPipe] })`,
        );
      },
    );

    it(`GIVEN no typescript installed
        WHEN the usages are migrated
        THEN every one becomes the module, which is valid anywhere`, () => {
      expect(
        migrateModuleUsages(
          `@NgModule({ exports: [TranslateModule.forChild()] })`,
          () => undefined,
        ),
      ).toBe(`@NgModule({ exports: [TranslocoModule] })`);
    });
  });
});
