import path from 'node:path';
import { styleText } from 'node:util';

import {
  vi,
  MockInstance,
  beforeAll,
  beforeEach,
  afterAll,
  expect,
  describe,
  it,
} from 'vitest';

import { defaultConfig as _defaultConfig } from '../../config';
import { messages } from '../../messages';
import { spyOnConsole, spyOnProcess } from '../spec-utils';
import { resolveConfig } from '../../utils/resolve-config';
import { resolveProjectBasePath } from '../../utils/resolve-project-base-path';

const sourceRoot = 'libs/transloco-cli/src/keys-manager/tests/resolveConfig';
let mockedGlobalConfig = {};

vi.mock('../../utils/resolve-project-base-path', () => ({
  resolveProjectBasePath: vi.fn().mockReturnValue({
    projectBasePath: 'libs/transloco-cli/src/keys-manager/tests/resolveConfig',
  }),
}));

vi.mock('../../../config', () => ({
  getGlobalConfig: () => mockedGlobalConfig,
  searchGlobalConfig: () => ({ config: mockedGlobalConfig }),
}));

describe('resolveConfig', () => {
  const inlineConfig = {
    defaultValue: 'test2',
    input: [`${sourceRoot}/somePath`],
    outputFormat: 'pot',
  };
  let spies: MockInstance[];
  const defaultConfig = _defaultConfig({ sourceRoot });
  const validInput = [`${sourceRoot}/src/folder`];

  beforeAll(() => {
    mockedGlobalConfig = {};
    spies = [spyOnProcess('exit'), spyOnConsole('error')];
  });

  afterAll(() => {
    spies.forEach((s) => s.mockRestore());
  });

  function resolvePath(configPath: string[]): string[];
  function resolvePath(configPath: string): string;
  function resolvePath(configPath: string, asArray: true): string[];
  function resolvePath(configPath: string | string[], asArray = false) {
    const resolve = (p: string) => path.resolve(process.cwd(), p);
    if (Array.isArray(configPath)) {
      return configPath.map(resolve);
    }

    return asArray ? [resolve(configPath)] : resolve(configPath);
  }

  function assertConfig<T>(expected: T, inline = {}) {
    const { scopes, __sourceRoot, ...config } = resolveConfig(inline);
    expect(config).toEqual(expected);
    expect(scopes).toBeDefined();
  }

  it('should return the default config', () => {
    const expected = {
      ...defaultConfig,
      input: resolvePath(defaultConfig.input),
      output: resolvePath(defaultConfig.output),
      translationsPath: resolvePath(defaultConfig.translationsPath),
      fileFormat: 'json',
    };
    assertConfig(expected);
  });

  it('should merge the default and inline config ', () => {
    const expected = {
      ...defaultConfig,
      defaultValue: inlineConfig.defaultValue,
      outputFormat: inlineConfig.outputFormat,
      input: resolvePath(inlineConfig.input),
      output: resolvePath(defaultConfig.output),
      translationsPath: resolvePath(defaultConfig.translationsPath),
    };
    assertConfig(expected, inlineConfig);
  });

  describe('with transloco config', () => {
    const translocoConfig = {
      rootTranslationsPath: `${sourceRoot}/1/2`,
      langs: ['en', 'jp'],
      keysManager: {
        defaultValue: 'test',
        input: `${sourceRoot}/src/test`,
        output: `${sourceRoot}/src/assets/override`,
      },
    };

    beforeAll(() => {
      mockedGlobalConfig = translocoConfig;
    });

    afterAll(() => {
      mockedGlobalConfig = {};
    });

    it('should merge the default and the transloco config', () => {
      const expected = {
        ...defaultConfig,
        defaultValue: translocoConfig.keysManager.defaultValue,
        input: resolvePath(translocoConfig.keysManager.input, true),
        output: resolvePath(translocoConfig.keysManager.output),
        translationsPath: resolvePath(translocoConfig.rootTranslationsPath),
        langs: translocoConfig.langs,
      };
      assertConfig(expected);
    });

    it('should merge the default, transloco config and inline config ', () => {
      const expected = {
        ...defaultConfig,
        defaultValue: inlineConfig.defaultValue,
        outputFormat: inlineConfig.outputFormat,
        input: resolvePath(inlineConfig.input),
        output: resolvePath(translocoConfig.keysManager.output),
        translationsPath: resolvePath(translocoConfig.rootTranslationsPath),
        langs: translocoConfig.langs,
      };
      assertConfig(expected, inlineConfig);
    });
  });

  describe('output of extract', () => {
    const rootTranslationsPaths = [
      `${sourceRoot}/public/i18n/`,
      `${sourceRoot}/public/i18n`,
      `./${sourceRoot}/public/i18n`,
      '${sourceRoot}/public/i18n',
      '${sourceRoot}/../public/i18n',
      path.resolve(process.cwd(), sourceRoot, 'absolute/i18n'),
    ];

    afterAll(() => {
      mockedGlobalConfig = {};
    });

    it.each(rootTranslationsPaths)(
      'should write to the folder find reads, given rootTranslationsPath %s and no output',
      (rootTranslationsPath) => {
        mockedGlobalConfig = { rootTranslationsPath, keysManager: {} };

        const { output } = resolveConfig({ command: 'extract' });
        const { translationsPath } = resolveConfig({ command: 'find' });

        expect(output).toBe(translationsPath);
        expect(output).toBe(
          path.resolve(
            process.cwd(),
            rootTranslationsPath.replace('${sourceRoot}', sourceRoot),
          ),
        );
      },
    );

    it('should write to the default folder given a config without rootTranslationsPath', () => {
      mockedGlobalConfig = { langs: ['en', 'es'], keysManager: {} };

      const { output } = resolveConfig({ command: 'extract' });

      expect(output).toBe(resolvePath(defaultConfig.output));
    });

    it('should write to the translations path of keysManager given no output and no rootTranslationsPath', () => {
      mockedGlobalConfig = {
        keysManager: { translationsPath: `${sourceRoot}/public/i18n` },
      };

      const { output } = resolveConfig({ command: 'extract' });
      const { translationsPath } = resolveConfig({ command: 'find' });

      expect(output).toBe(resolvePath(`${sourceRoot}/public/i18n`));
      expect(output).toBe(translationsPath);
    });

    it('should write to the output of the config given rootTranslationsPath too', () => {
      mockedGlobalConfig = {
        rootTranslationsPath: `${sourceRoot}/public/i18n`,
        keysManager: { output: `${sourceRoot}/out/i18n` },
      };

      const { output, translationsPath } = resolveConfig({
        command: 'extract',
      });

      expect(output).toBe(resolvePath(`${sourceRoot}/out/i18n`));
      expect(translationsPath).toBe(resolvePath(`${sourceRoot}/public/i18n`));
    });

    it('should write to the inline output given rootTranslationsPath and an output in the config', () => {
      mockedGlobalConfig = {
        rootTranslationsPath: `${sourceRoot}/public/i18n`,
        keysManager: { output: `${sourceRoot}/out/i18n` },
      };

      const { output } = resolveConfig({
        command: 'extract',
        output: `${sourceRoot}/inline/i18n`,
      });

      expect(output).toBe(resolvePath(`${sourceRoot}/inline/i18n`));
    });
  });

  describe('validate directories', () => {
    function shouldFail(prop: string, msg: 'pathDoesntExist' | 'pathIsNotDir') {
      const [processExitSpy, consoleErrorSpy] = spies;
      expect(processExitSpy).toHaveBeenCalledWith(1);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        styleText(['bgRed', 'black'], `${prop} ${messages[msg]}`, {
          stream: process.stderr,
        }),
      );
      clearSpies();
    }

    function shouldPass() {
      spies.forEach((s) => expect(s).not.toHaveBeenCalled());
      clearSpies();
    }

    function clearSpies() {
      spies.forEach((s) => s.mockClear());
    }

    it('should fail on invalid input path', () => {
      resolveConfig({ input: ['noFolder'] });
      shouldFail('Input', 'pathDoesntExist');
      resolveConfig({ input: validInput.concat('anotherMissingFolder') });
      shouldFail('Input', 'pathDoesntExist');
      resolveConfig({ input: [`${sourceRoot}/src/1.html`] });
      shouldFail('Input', 'pathIsNotDir');
    });

    it('should pass on invalid translations path in extract mode', () => {
      resolveConfig({
        input: validInput,
        translationsPath: 'noFolder',
        command: 'extract',
      });
      shouldPass();
    });

    it('should fail on invalid translations path in find mode', () => {
      resolveConfig({
        input: validInput,
        translationsPath: 'noFolder',
        command: 'find',
      });
      shouldFail('Translations', 'pathDoesntExist');
      resolveConfig({
        input: validInput,
        translationsPath: `${sourceRoot}/src/1.html`,
        command: 'find',
      });
      shouldFail('Translations', 'pathIsNotDir');
    });

    it('should exit with a non-zero code so CI fails (issue #217)', () => {
      const [processExitSpy] = spies;
      resolveConfig({ input: ['noFolder'] });
      const [exitCode] = processExitSpy.mock.calls.at(-1)!;
      expect(exitCode).not.toBe(0);
      expect(exitCode).toBeDefined();
      clearSpies();
    });
  });

  describe('resolveConfigPaths', () => {
    it('should prefix all the paths in the config with the process cwd', () => {
      const config = resolveConfig({ input: ['folder'] });
      const assertPath = (p: string) =>
        expect(p.startsWith(path.resolve(process.cwd()))).toBe(true);
      config.input.forEach(assertPath);
      assertPath(config.translationsPath);
      assertPath(config.output);
    });
  });

  describe('${sourceRoot} interpolation', () => {
    it('should interpolate ${sourceRoot} in output path', () => {
      const config = resolveConfig({
        input: validInput,
        output: '${sourceRoot}/public/i18n',
      });
      expect(config.output).toBe(resolvePath(`${sourceRoot}/public/i18n`));
    });

    it('should interpolate ${sourceRoot} with relative paths', () => {
      const config = resolveConfig({
        input: validInput,
        output: '${sourceRoot}/../dist/i18n',
      });
      expect(config.output).toBe(resolvePath(`${sourceRoot}/../dist/i18n`));
    });

    it('should interpolate ${sourceRoot} in translationsPath', () => {
      const config = resolveConfig({
        input: validInput,
        translationsPath: '${sourceRoot}/custom/translations',
      });
      expect(config.translationsPath).toBe(
        resolvePath(`${sourceRoot}/custom/translations`),
      );
    });

    it('should interpolate ${sourceRoot} in input paths', () => {
      const config = resolveConfig({
        input: ['${sourceRoot}/src/app'],
      });
      expect(config.input).toEqual(resolvePath([`${sourceRoot}/src/app`]));
    });

    it('should leave paths without ${sourceRoot} unchanged', () => {
      const config = resolveConfig({
        input: validInput,
        output: 'custom/path/i18n',
      });
      expect(config.output).toBe(resolvePath('custom/path/i18n'));
    });

    it('should store sourceRoot in config for scopePathMap interpolation', () => {
      const config = resolveConfig({ input: validInput });
      expect(config.__sourceRoot).toBe(sourceRoot);
    });

    describe('NX workspace scenario (issue #220)', () => {
      afterAll(() => {
        // Reset mock to default behavior
        vi.mocked(resolveProjectBasePath).mockReturnValue({
          projectBasePath:
            'libs/transloco-cli/src/keys-manager/tests/resolveConfig',
        });
      });

      it('should resolve different paths for different projects in NX workspace', () => {
        // Simulate NX workspace with multiple projects
        // Mock resolveProjectBasePath to return different sourceRoots for different projects
        vi.mocked(resolveProjectBasePath).mockImplementation(
          (projectName?: string) => {
            if (projectName === 'my-app') {
              return {
                projectBasePath: 'apps/my-app/src',
                projectType: 'application',
              };
            } else if (projectName === 'my-lib') {
              return {
                projectBasePath: 'libs/my-lib/src',
                projectType: 'library',
              };
            }
            return {
              projectBasePath:
                'libs/transloco-cli/src/keys-manager/tests/resolveConfig',
            };
          },
        );

        // Same config used for both projects (simulating a shared transloco.config.js)
        const sharedConfig = {
          output: '${sourceRoot}/../public/i18n',
          input: ['${sourceRoot}/app'],
        };

        // Run for my-app
        const appConfig = resolveConfig({
          ...sharedConfig,
          project: 'my-app',
        });

        // Run for my-lib
        const libConfig = resolveConfig({
          ...sharedConfig,
          project: 'my-lib',
        });

        // Verify each got their own interpolated paths
        expect(appConfig.output).toBe(
          resolvePath('apps/my-app/src/../public/i18n'),
        );
        expect(appConfig.input).toEqual([resolvePath('apps/my-app/src/app')]);

        expect(libConfig.output).toBe(
          resolvePath('libs/my-lib/src/../public/i18n'),
        );
        expect(libConfig.input).toEqual([resolvePath('libs/my-lib/src/app')]);

        // Paths should be different for each project
        expect(appConfig.output).not.toBe(libConfig.output);
        expect(appConfig.input).not.toEqual(libConfig.input);
      });
    });
  });

  describe('output of extract for a project of a multi-project workspace', () => {
    const projectA = `${sourceRoot}/projects/a`;
    const projectB = `${sourceRoot}/projects/b`;
    let warn: MockInstance;

    beforeAll(() => {
      warn = spyOnConsole('warn');
      vi.mocked(resolveProjectBasePath).mockImplementation(
        (projectName?: string) => {
          const root = projectName === 'b' ? projectB : projectA;

          return {
            projectBasePath: `${root}/src`,
            projectType: 'application',
            projectRoot: root,
          };
        },
      );
    });

    beforeEach(() => {
      warn.mockClear();
    });

    afterAll(() => {
      warn.mockRestore();
      mockedGlobalConfig = {};
      vi.mocked(resolveProjectBasePath).mockReturnValue({
        projectBasePath: sourceRoot,
      });
    });

    it(`GIVEN a root config whose rootTranslationsPath is in project a
        WHEN the keys of project b are extracted
        THEN they are written to the default folder of b, and a notice says so`, () => {
      mockedGlobalConfig = {
        rootTranslationsPath: `${projectA}/public/i18n/`,
        keysManager: {},
      };

      const { output } = resolveConfig({
        command: 'extract',
        project: 'b',
        input: validInput,
      });

      expect(output).toBe(resolvePath(`${projectB}/src/assets/i18n`));
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining(
          `is outside project 'b' (${projectB}). Writing to ${projectB}/src/assets/i18n instead.`,
        ),
      );
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining(
          'pass --output, set keysManager.output, or put a Transloco config',
        ),
      );
    });

    it(`GIVEN a root config whose rootTranslationsPath is in project a
        WHEN the keys of project a are extracted
        THEN they are written to rootTranslationsPath`, () => {
      mockedGlobalConfig = {
        rootTranslationsPath: `${projectA}/public/i18n/`,
        keysManager: {},
      };

      const { output } = resolveConfig({
        command: 'extract',
        project: 'a',
        input: validInput,
      });

      expect(output).toBe(resolvePath(`${projectA}/public/i18n/`));
      expect(warn).not.toHaveBeenCalledWith(
        expect.stringContaining('is outside project'),
      );
    });

    it(`GIVEN a root config whose rootTranslationsPath is in project a
        WHEN the keys are extracted without --project
        THEN they are written to rootTranslationsPath`, () => {
      mockedGlobalConfig = {
        rootTranslationsPath: `${projectA}/public/i18n/`,
        keysManager: {},
      };

      const { output } = resolveConfig({
        command: 'extract',
        input: validInput,
      });

      expect(output).toBe(resolvePath(`${projectA}/public/i18n/`));
    });

    it.each([
      ['--output', { output: `${projectA}/out` }, {}],
      ['keysManager.output', {}, { output: `${projectA}/out` }],
    ])(
      `GIVEN a root config whose rootTranslationsPath is in project a and an output given by %s
        WHEN the keys of project b are extracted
        THEN they are written to that output`,
      (_, inline, keysManager) => {
        mockedGlobalConfig = {
          rootTranslationsPath: `${projectA}/public/i18n/`,
          keysManager,
        };

        const { output } = resolveConfig({
          command: 'extract',
          project: 'b',
          input: validInput,
          ...inline,
        });

        expect(output).toBe(resolvePath(`${projectA}/out`));
        expect(warn).not.toHaveBeenCalled();
      },
    );

    it(`GIVEN a root config whose rootTranslationsPath is in project a
        WHEN the keys of project b are looked for
        THEN find reads the folder extract writes to, and a notice says so`, () => {
      mockedGlobalConfig = {
        rootTranslationsPath: `${projectA}/public/i18n/`,
        keysManager: {},
      };

      const { translationsPath } = resolveConfig({
        command: 'find',
        project: 'b',
        input: validInput,
      });
      const { output } = resolveConfig({
        command: 'extract',
        project: 'b',
        input: validInput,
      });

      expect(translationsPath).toBe(resolvePath(`${projectB}/src/assets/i18n`));
      expect(translationsPath).toBe(output);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining(
          `Transloco find: The translations folder of the config, ${projectA}/public/i18n, is outside project 'b' (${projectB}). Reading ${projectB}/src/assets/i18n instead.`,
        ),
      );
      // keysManager.translationsPath does not bypass the redirect, so it is not offered
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining(
          'pass --translations-path or put a Transloco config',
        ),
      );
      expect(warn).not.toHaveBeenCalledWith(
        expect.stringContaining('keysManager.translationsPath'),
      );
    });

    it(`GIVEN a root config whose rootTranslationsPath is in project a
        WHEN the keys of project a are looked for, or of project b with --translations-path
        THEN find reads rootTranslationsPath or that path, without a notice`, () => {
      mockedGlobalConfig = {
        rootTranslationsPath: `${projectA}/public/i18n/`,
        keysManager: {},
      };

      expect(
        resolveConfig({ command: 'find', project: 'a', input: validInput })
          .translationsPath,
      ).toBe(resolvePath(`${projectA}/public/i18n/`));
      expect(
        resolveConfig({
          command: 'find',
          project: 'b',
          input: validInput,
          translationsPath: `${projectA}/other`,
        }).translationsPath,
      ).toBe(resolvePath(`${projectA}/other`));
      expect(warn).not.toHaveBeenCalled();
    });
  });

  describe('output of extract that does not exist', () => {
    let warn: MockInstance;

    beforeAll(() => {
      warn = spyOnConsole('warn');
    });

    beforeEach(() => {
      warn.mockClear();
    });

    afterAll(() => {
      warn.mockRestore();
      mockedGlobalConfig = {};
    });

    it(`GIVEN a rootTranslationsPath that does not exist
        WHEN the keys are extracted
        THEN a notice names the folder that will be created`, () => {
      mockedGlobalConfig = {
        rootTranslationsPath: `${sourceRoot}/missing/i18n`,
        keysManager: {},
      };

      resolveConfig({ command: 'extract', input: validInput });

      expect(warn).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining(
          `${sourceRoot}/missing/i18n, does not exist and will be created. The paths of the config are relative to the working directory.`,
        ),
      );
    });

    it(`GIVEN a rootTranslationsPath that exists
        WHEN the keys are extracted
        THEN there is no notice`, () => {
      mockedGlobalConfig = {
        rootTranslationsPath: `${sourceRoot}/src`,
        keysManager: {},
      };

      resolveConfig({ command: 'extract', input: validInput });

      expect(warn).not.toHaveBeenCalled();
    });

    it(`GIVEN a rootTranslationsPath that does not exist and is the default folder
        WHEN the keys are extracted
        THEN there is no notice, as extract has always created that folder`, () => {
      mockedGlobalConfig = {
        rootTranslationsPath: `${sourceRoot}/assets/i18n/`,
        keysManager: {},
      };

      resolveConfig({ command: 'extract', input: validInput });

      expect(warn).not.toHaveBeenCalled();
    });

    it(`GIVEN an output that does not exist, given by --output or no config at all
        WHEN the keys are extracted
        THEN there is no notice`, () => {
      mockedGlobalConfig = {};

      resolveConfig({ command: 'extract', input: validInput });
      resolveConfig({
        command: 'extract',
        input: validInput,
        output: `${sourceRoot}/missing/i18n`,
      });

      expect(warn).not.toHaveBeenCalled();
    });
  });
});
