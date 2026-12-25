import { createRequire } from 'node:module';
import * as path from 'node:path';

import {
  SchematicTestRunner,
  UnitTestTree,
} from '@angular-devkit/schematics/testing';
import type { TranslocoGlobalConfig } from '@jsverse/transloco-cli';

import { createWorkspace } from '../../schematics-core/testing';

// SchematicTestRunner loads the schematic with a raw Node `require`, outside of
// Vitest's module registry, so the config it reads is stubbed on the instance
// Node caches, as `join.spec.ts` does.
const nodeRequire = createRequire(__filename);
const translocoPath = nodeRequire.resolve(
  '../../schematics-core/utils/transloco',
);
nodeRequire(translocoPath);
const translocoModule = nodeRequire.cache[translocoPath]!;

let mockedConfig: Partial<TranslocoGlobalConfig> = {};
translocoModule.exports = {
  ...translocoModule.exports,
  __esModule: true,
  getGlobalConfig: () => mockedConfig,
};

const collectionPath = path.join(__dirname, '../collection.json');
const SYMBOLS = [
  'provideTranslocoScope',
  'TranslocoDirective',
  'TranslocoPipe',
];

describe('scope', () => {
  const schematicRunner = new SchematicTestRunner('schematics', collectionPath);
  let appTree: UnitTestTree;

  beforeEach(async () => {
    appTree = await createWorkspace(schematicRunner);
    mockedConfig = { langs: ['en', 'es'] };
  });

  it(`GIVEN a scope name
      WHEN the scope schematic runs
      THEN a module providing the scope is generated with a file per language`, async () => {
    const tree = await schematicRunner.runSchematic(
      'scope',
      { name: 'reports', project: 'bar' },
      appTree,
    );

    const modulePath = tree.files.find((file) =>
      /reports[.-]module\.ts$/.test(file),
    );

    expect(modulePath).toBeDefined();
    expect(tree.readContent(modulePath!)).toContain(
      "provideTranslocoScope('reports')",
    );
    expect(tree.files).toEqual(
      expect.arrayContaining([
        '/projects/bar/src/assets/i18n/reports/en.json',
        '/projects/bar/src/assets/i18n/reports/es.json',
      ]),
    );
  });

  it(`GIVEN a config with a rootTranslationsPath
      WHEN the scope schematic runs
      THEN the language files are created under it`, async () => {
    mockedConfig = {
      langs: ['en', 'es'],
      rootTranslationsPath: 'public/i18n/',
    };

    const tree = await schematicRunner.runSchematic(
      'scope',
      { name: 'reports', project: 'bar' },
      appTree,
    );

    expect(tree.files).toEqual(
      expect.arrayContaining([
        '/public/i18n/reports/en.json',
        '/public/i18n/reports/es.json',
      ]),
    );
    expect(tree.files).not.toContain(
      '/projects/bar/src/assets/i18n/reports/en.json',
    );
  });

  it(`GIVEN a scope name and the inline loader option
      WHEN the scope schematic runs
      THEN the loader is generated beside the module`, async () => {
    const tree = await schematicRunner.runSchematic(
      'scope',
      { name: 'reports', project: 'bar', inlineLoader: true },
      appTree,
    );

    expect(
      tree.files.some((file) => file.endsWith('reports/transloco.loader.ts')),
    ).toBe(true);
  });

  it.each([
    ['en,es', ['en', 'es']],
    ['en, es', ['en', 'es']],
    [' en ,es,', ['en', 'es']],
    ['fr', ['fr']],
  ])(
    `GIVEN the langs option %j
      WHEN the scope schematic runs
      THEN a translation file is created per language`,
    async (langs, expected) => {
      const tree = await schematicRunner.runSchematic(
        'scope',
        { name: 'reports', project: 'bar', langs },
        appTree,
      );
      const created = tree.files
        .filter((file) =>
          file.startsWith('/projects/bar/src/assets/i18n/reports/'),
        )
        .sort();

      expect(created).toEqual(
        expected.map(
          (lang) => `/projects/bar/src/assets/i18n/reports/${lang}.json`,
        ),
      );
    },
  );

  it(`GIVEN a langs option holding no language
      WHEN the scope schematic runs
      THEN it is rejected instead of creating files for other languages`, async () => {
    await expect(
      schematicRunner.runSchematic(
        'scope',
        { name: 'reports', project: 'bar', langs: ',,,' },
        appTree,
      ),
    ).rejects.toThrow(/No language in --langs/);
  });

  it(`GIVEN a comma separated langs option and the inline loader
      WHEN the scope schematic runs
      THEN the loader lists each language on its own`, async () => {
    const tree = await schematicRunner.runSchematic(
      'scope',
      { name: 'reports', project: 'bar', langs: 'en, es', inlineLoader: true },
      appTree,
    );
    const loader = tree.files.find((file) =>
      file.endsWith('reports/transloco.loader.ts'),
    );

    expect(tree.readContent(loader!)).toContain(`['en', 'es']`);
  });
});

describe('scope standalone APIs', () => {
  const schematicRunner = new SchematicTestRunner('schematics', collectionPath);

  let appTree: UnitTestTree;

  beforeEach(async () => {
    appTree = await createWorkspace(schematicRunner, {
      appOptions: { standalone: false },
    });
  });

  it(`GIVEN an existing NgModule
      WHEN the scope schematic adds a scope to it
      THEN the module imports the standalone directive and pipe and provides the scope`, async () => {
    const modulePath = '/projects/bar/src/app/admin/admin-module.ts';
    appTree = await schematicRunner.runExternalSchematic(
      '@schematics/angular',
      'module',
      { name: 'admin', project: 'bar' },
      appTree,
    );
    expect(appTree.files).toContain(modulePath);

    const tree = await schematicRunner.runSchematic(
      'scope',
      {
        name: 'admin',
        project: 'bar',
        langs: 'en',
        skipCreation: true,
        module: 'admin/admin-module',
      },
      appTree,
    );

    const content = tree.readContent(modulePath);
    expect(content).toContain(
      "import { provideTranslocoScope, TranslocoDirective, TranslocoPipe } from '@jsverse/transloco'",
    );
    expect(content).toContain('TranslocoDirective');
    expect(content).toContain('TranslocoPipe');
    expect(content).toContain("provideTranslocoScope('admin')");
    expect(content).not.toContain('TranslocoModule');
  });

  describe('imports', () => {
    const modulePath = '/projects/bar/src/app/admin/admin-module.ts';
    const scopeOptions = {
      name: 'admin',
      project: 'bar',
      langs: 'en',
      skipCreation: true,
      module: 'admin/admin-module',
    };
    const count = (content: string, text: string) =>
      content.split(text).length - 1;

    beforeEach(async () => {
      appTree = await schematicRunner.runExternalSchematic(
        '@schematics/angular',
        'module',
        { name: 'admin', project: 'bar' },
        appTree,
      );
    });

    it(`GIVEN a module that already imports from @jsverse/transloco
        WHEN the scope schematic runs
        THEN the symbols join that import instead of adding another statement`, async () => {
      appTree.overwrite(
        modulePath,
        [
          `import { TranslocoService } from '@jsverse/transloco';`,
          appTree.readContent(modulePath),
        ].join('\n'),
      );

      const tree = await schematicRunner.runSchematic(
        'scope',
        scopeOptions,
        appTree,
      );
      const content = tree.readContent(modulePath);

      expect(count(content, `from '@jsverse/transloco'`)).toBe(1);
      expect(content).toContain('TranslocoService');
      expect(count(content, 'import { TranslocoService')).toBe(1);
    });

    it(`GIVEN a module that already imports one of the symbols
        WHEN the scope schematic runs
        THEN that symbol is not imported twice`, async () => {
      appTree.overwrite(
        modulePath,
        [
          `import { TranslocoDirective } from '@jsverse/transloco';`,
          appTree.readContent(modulePath),
        ].join('\n'),
      );

      const tree = await schematicRunner.runSchematic(
        'scope',
        scopeOptions,
        appTree,
      );
      const importLine = tree
        .readContent(modulePath)
        .split('\n')
        .find((line) => line.includes(`from '@jsverse/transloco'`)) as string;

      expect(count(importLine, 'TranslocoDirective')).toBe(1);
      expect(importLine).toContain('provideTranslocoScope');
      expect(importLine).toContain('TranslocoPipe');
    });

    it(`GIVEN a module with an empty imports array
        WHEN the scope schematic runs
        THEN both declarables land in it, separated by a comma`, async () => {
      appTree.overwrite(
        modulePath,
        [
          `import { NgModule } from '@angular/core';`,
          `@NgModule({ imports: [] })`,
          `export class AdminModule {}`,
        ].join('\n'),
      );

      const tree = await schematicRunner.runSchematic(
        'scope',
        scopeOptions,
        appTree,
      );
      const content = tree.readContent(modulePath);

      expect(content).toMatch(
        /imports:\s*\[\s*TranslocoDirective,\s*TranslocoPipe\s*,?\s*\]/,
      );
      expect(count(content, 'imports:')).toBe(1);
    });

    it(`GIVEN a module with no imports property
        WHEN the scope schematic runs
        THEN a single imports property is added with both declarables`, async () => {
      appTree.overwrite(
        modulePath,
        [
          `import { NgModule } from '@angular/core';`,
          `@NgModule({ declarations: [] })`,
          `export class AdminModule {}`,
        ].join('\n'),
      );

      const tree = await schematicRunner.runSchematic(
        'scope',
        scopeOptions,
        appTree,
      );
      const content = tree.readContent(modulePath);

      expect(count(content, 'imports:')).toBe(1);
      expect(count(content, 'providers:')).toBe(1);
      expect(count(content, 'TranslocoDirective')).toBe(2);
      expect(count(content, 'TranslocoPipe')).toBe(2);
    });

    it(`GIVEN the scope schematic already ran on a module
        WHEN it runs again
        THEN the imports are not duplicated`, async () => {
      const once = await schematicRunner.runSchematic(
        'scope',
        scopeOptions,
        appTree,
      );
      const twice = await schematicRunner.runSchematic(
        'scope',
        { ...scopeOptions, name: 'other' },
        once,
      );
      const importLine = twice
        .readContent(modulePath)
        .split('\n')
        .find((line) => line.includes(`from '@jsverse/transloco'`)) as string;

      for (const symbol of SYMBOLS) {
        expect(count(importLine, symbol)).toBe(1);
      }
      expect(count(twice.readContent(modulePath), 'TranslocoDirective')).toBe(
        2,
      );
    });
  });

  it(`GIVEN an NgModule-based project and no target module
      WHEN the scope schematic runs
      THEN it generates the scope module and wires the standalone directive, pipe and scope into it`, async () => {
    const tree = await schematicRunner.runSchematic(
      'scope',
      { name: 'admin', project: 'bar', langs: 'en', skipCreation: true },
      appTree,
    );

    const modulePath = '/projects/bar/src/app/admin/admin-module.ts';
    expect(tree.files).toContain(modulePath);
    // The routing module must not be picked as the scope module.
    expect(tree.files).not.toContain(
      '/projects/bar/src/app/admin/admin-routing-module.ts',
    );

    const content = tree.readContent(modulePath);
    expect(content).toContain(
      "import { provideTranslocoScope, TranslocoDirective, TranslocoPipe } from '@jsverse/transloco'",
    );
    expect(content).toContain("provideTranslocoScope('admin')");
    // ...and the app's own module must be left alone.
    expect(
      tree.readContent('/projects/bar/src/app/app-module.ts'),
    ).not.toContain('provideTranslocoScope');
  });
});
