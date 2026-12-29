import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CliError } from '../errors';

import {
  runMigrateAngularI18n,
  type MigrateAngularI18nCommandOptions,
} from './migrate-angular-i18n';

describe('runMigrateAngularI18n', () => {
  const originalCwd = process.cwd();
  let dir: string;
  let log: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // The real path, as that's what `process.cwd()` reports once inside it.
    dir = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), 'transloco-cli-migrate-ng-')),
    );
    process.chdir(dir);
    log = vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    process.chdir(originalCwd);
    vi.restoreAllMocks();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  function write(file: string, content: string) {
    const filePath = path.join(dir, file);

    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
  }

  function writeConfig(config: object, file = 'transloco.config.js') {
    write(file, `module.exports = ${JSON.stringify(config)};`);
  }

  const read = (file: string) => fs.readFileSync(path.join(dir, file), 'utf-8');
  const exists = (file: string) => fs.existsSync(path.join(dir, file));

  const options = (
    overrides: Partial<MigrateAngularI18nCommandOptions> = {},
  ): MigrateAngularI18nCommandOptions => ({
    input: 'src/app',
    langs: ['en'],
    ...overrides,
  });

  function writeTemplate(file = 'src/app/a.html') {
    write(file, '<p i18n>One</p>');
  }

  describe('the translations folder', () => {
    it(`GIVEN no translations path and no config
        WHEN the command runs
        THEN the files go to src/assets/i18n`, async () => {
      writeTemplate();

      await runMigrateAngularI18n(options({ langs: ['en', 'es'] }));

      expect(read('src/app/a.html')).toBe(`<p>{{ 'one' | transloco }}</p>`);
      expect(read('src/assets/i18n/en.json')).toBe('{\n  "one": "One"\n}\n');
      expect(read('src/assets/i18n/es.json')).toBe('{\n  "one": "One"\n}\n');
    });

    it(`GIVEN a public folder, no translations path and no config
        WHEN the command runs
        THEN the files go to public/i18n, where ng add and init put them`, async () => {
      write('public/favicon.ico', '');
      writeTemplate();

      await runMigrateAngularI18n(options({ langs: ['en'] }));

      expect(read('public/i18n/en.json')).toBe('{\n  "one": "One"\n}\n');
      expect(exists('src/assets/i18n/en.json')).toBe(false);
    });

    it(`GIVEN a config with a root translations path
        WHEN the command runs without a translations path
        THEN the files go to the root of the config`, async () => {
      writeTemplate();
      writeConfig({ rootTranslationsPath: 'public/i18n' });

      await runMigrateAngularI18n(options());

      expect(read('public/i18n/en.json')).toBe('{\n  "one": "One"\n}\n');
      expect(exists('src/assets/i18n/en.json')).toBe(false);
    });

    it(`GIVEN a config with a root translations path and the option
        WHEN the command runs
        THEN the option wins`, async () => {
      writeTemplate();
      writeConfig({ rootTranslationsPath: 'public/i18n' });

      await runMigrateAngularI18n(options({ translationsPath: 'other/i18n' }));

      expect(exists('other/i18n/en.json')).toBe(true);
      expect(exists('public/i18n/en.json')).toBe(false);
    });

    it(`GIVEN a config without a root translations path
        WHEN the command runs
        THEN the files go to src/assets/i18n`, async () => {
      writeTemplate();
      writeConfig({ defaultLang: 'en' });

      await runMigrateAngularI18n(options());

      expect(exists('src/assets/i18n/en.json')).toBe(true);
    });

    it(`GIVEN two projects and an input in the one that is not the default
        WHEN the command runs without a translations path
        THEN the files go to the folder of the project owning the input`, async () => {
      write(
        'angular.json',
        JSON.stringify({
          defaultProject: 'admin',
          projects: {
            admin: { root: 'apps/admin', sourceRoot: 'apps/admin/src' },
            shop: { root: 'apps/shop', sourceRoot: 'apps/shop/src' },
          },
        }),
      );
      write('apps/admin/src/assets/keep', '');
      write('apps/shop/src/assets/keep', '');
      write('apps/shop/src/app/a.html', '<p i18n>One</p>');

      await runMigrateAngularI18n(options({ input: 'apps/shop/src/app' }));

      expect(exists('apps/shop/src/assets/i18n/en.json')).toBe(true);
      expect(exists('apps/admin/src/assets/i18n/en.json')).toBe(false);
    });

    it(`GIVEN two projects, each with its own public folder, and an input in the second
        WHEN the command runs without a translations path
        THEN the files go to the public folder of the project owning the input`, async () => {
      write(
        'angular.json',
        JSON.stringify({
          projects: {
            admin: { root: 'apps/admin', sourceRoot: 'apps/admin/src' },
            shop: { root: 'apps/shop', sourceRoot: 'apps/shop/src' },
          },
        }),
      );
      write('apps/admin/public/favicon.ico', '');
      write('apps/shop/public/favicon.ico', '');
      write('apps/shop/src/app/a.html', '<p i18n>One</p>');

      await runMigrateAngularI18n(options({ input: 'apps/shop/src/app' }));

      expect(exists('apps/shop/public/i18n/en.json')).toBe(true);
      expect(exists('apps/admin/public/i18n/en.json')).toBe(false);
      expect(exists('public/i18n/en.json')).toBe(false);
    });

    it(`GIVEN a public/i18n folder that is a link to a folder outside
        WHEN the command runs without a translations path
        THEN it fails before anything is written`, async (ctx) => {
      writeTemplate();
      const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'transloco-out-'));

      try {
        fs.mkdirSync(path.join(dir, 'public'));
        fs.symlinkSync(outside, path.join(dir, 'public', 'i18n'));
      } catch {
        fs.rmSync(outside, { recursive: true });

        return ctx.skip();
      }

      await expect(runMigrateAngularI18n(options())).rejects.toThrow(CliError);
      expect(fs.readdirSync(outside)).toEqual([]);
      fs.rmSync(outside, { recursive: true });
    });

    it(`GIVEN a config given by its path
        WHEN the command runs
        THEN its root translations path is used`, async () => {
      writeTemplate();
      writeConfig({ rootTranslationsPath: 'from/custom' }, 'configs/custom.js');

      await runMigrateAngularI18n(options({ config: 'configs/custom.js' }));

      expect(exists('from/custom/en.json')).toBe(true);
    });

    it(`GIVEN a config path that points at nothing
        WHEN the command runs
        THEN it fails before anything is written`, async () => {
      writeTemplate();

      await expect(
        runMigrateAngularI18n(options({ config: 'missing.config.js' })),
      ).rejects.toThrow(
        new CliError(
          'error: the --config path does not exist: missing.config.js',
        ),
      );
      expect(read('src/app/a.html')).toBe('<p i18n>One</p>');
    });

    it(`GIVEN a translations path and a config that cannot be loaded
        WHEN the command runs
        THEN the config is not read`, async () => {
      writeTemplate();
      write('transloco.config.js', 'throw new Error("broken");');

      await runMigrateAngularI18n(options({ translationsPath: 'i18n' }));

      expect(exists('i18n/en.json')).toBe(true);
    });
  });

  describe('what it refuses', () => {
    it(`GIVEN an input that does not exist
        WHEN the command runs
        THEN it fails naming the folder, and writes and prints nothing`, async () => {
      await expect(runMigrateAngularI18n(options())).rejects.toThrow(
        new CliError(
          'Transloco Migrate: The input folder does not exist: src/app',
        ),
      );
      expect(exists('src/assets')).toBe(false);
      expect(log).not.toHaveBeenCalled();
    });

    it(`GIVEN an input that is a file
        WHEN the command runs
        THEN it fails saying it is no folder`, async () => {
      write('src/app', '');

      await expect(runMigrateAngularI18n(options())).rejects.toThrow(
        new CliError(
          'Transloco Migrate: The input folder is not a folder: src/app',
        ),
      );
    });

    it(`GIVEN a folder without a template
        WHEN the command runs
        THEN it fails saying it looked for .html files, and writes and prints nothing`, async () => {
      write('src/app/a.ts', '<p i18n>One</p>');

      await expect(runMigrateAngularI18n(options())).rejects.toThrow(
        new CliError('Transloco Migrate: No .html files found in src/app'),
      );
      expect(exists('src/assets')).toBe(false);
      expect(log).not.toHaveBeenCalled();
    });

    it(`GIVEN a language that holds a comma
        WHEN the command runs
        THEN it fails pointing at the separate arguments, before anything is written`, async () => {
      writeTemplate();

      await expect(
        runMigrateAngularI18n(options({ langs: ['en,es'] })),
      ).rejects.toThrow(
        new CliError(
          `Transloco Migrate: The languages are separate arguments, not a comma separated list: 'en,es'. Run with --langs en es`,
        ),
      );
      expect(read('src/app/a.html')).toBe('<p i18n>One</p>');
      expect(exists('src/assets')).toBe(false);
    });

    it.each([[['en', 'es,fr']], [['en,es', 'fr']]])(
      `GIVEN the languages %j, one of them with a comma
       WHEN the command runs
       THEN it fails, wherever the comma stands, before anything is written`,
      async (langs) => {
        writeTemplate();

        await expect(runMigrateAngularI18n(options({ langs }))).rejects.toThrow(
          'The languages are separate arguments, not a comma separated list',
        );
        expect(exists('src/assets')).toBe(false);
      },
    );
  });

  describe('a translations path outside of the working directory', () => {
    it.each(['../outside', path.join(os.tmpdir(), 'transloco-cli-outside')])(
      `GIVEN the translations path %s
       WHEN the command runs
       THEN it fails before anything is written`,
      async (translationsPath) => {
        writeTemplate();

        await expect(
          runMigrateAngularI18n(options({ translationsPath })),
        ).rejects.toThrow(
          new CliError(
            `Transloco Migrate: The translations path is not inside the current directory: ${translationsPath}`,
          ),
        );
        expect(read('src/app/a.html')).toBe('<p i18n>One</p>');
        expect(fs.existsSync(path.resolve(translationsPath))).toBe(false);
      },
    );

    it(`GIVEN an absolute translations path inside of the working directory
        WHEN the command runs
        THEN the files go there`, async () => {
      writeTemplate();

      await runMigrateAngularI18n(
        options({ translationsPath: path.join(dir, 'i18n') }),
      );

      expect(exists('i18n/en.json')).toBe(true);
    });

    it(`GIVEN a translations path through a link to a folder outside
        WHEN the command runs
        THEN it fails before anything is written`, async (ctx) => {
      writeTemplate();
      const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'transloco-out-'));

      try {
        fs.symlinkSync(outside, path.join(dir, 'link'));
      } catch {
        fs.rmSync(outside, { recursive: true });

        return ctx.skip();
      }

      await expect(
        runMigrateAngularI18n(options({ translationsPath: 'link/i18n' })),
      ).rejects.toThrow(CliError);
      expect(fs.readdirSync(outside)).toEqual([]);
      fs.rmSync(outside, { recursive: true });
    });
  });

  describe('symlinks', () => {
    /** Where the system allows symlinks: the link at `link` to `target`, which is relative to the link. */
    function symlink(target: string, link: string) {
      try {
        fs.symlinkSync(target, path.join(dir, link));

        return true;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'EPERM') {
          return false;
        }

        throw error;
      }
    }

    it(`GIVEN an input that is a symlink to a folder
        WHEN the command runs
        THEN the templates behind the link are migrated and their texts written`, async (ctx) => {
      writeTemplate();
      if (!symlink('src/app', 'linkroot')) {
        return ctx.skip();
      }

      await runMigrateAngularI18n(options({ input: 'linkroot' }));

      expect(read('src/app/a.html')).toBe(`<p>{{ 'one' | transloco }}</p>`);
      expect(read('src/assets/i18n/en.json')).toBe('{\n  "one": "One"\n}\n');
    });

    it(`GIVEN a symlinked folder below the input, to a folder outside of it
        WHEN the command runs
        THEN the templates behind the link are left as they are`, async (ctx) => {
      writeTemplate();
      write('src/shared/shared.html', '<p i18n>Shared</p>');
      if (!symlink('../shared', 'src/app/linked')) {
        return ctx.skip();
      }

      await runMigrateAngularI18n(options());

      expect(read('src/shared/shared.html')).toBe('<p i18n>Shared</p>');
      expect(JSON.parse(read('src/assets/i18n/en.json'))).toEqual({
        one: 'One',
      });
    });
  });
});
