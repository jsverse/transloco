import { join, dirname } from 'node:path';

import { dasherize } from '@angular-devkit/core/src/utils/strings';
import {
  Rule,
  Tree,
  SchematicContext,
  externalSchematic,
  mergeWith,
  empty,
  chain,
  SchematicsException,
} from '@angular-devkit/schematics';
import { PathFragment } from '@angular-devkit/core';
import { ScriptTarget, createSourceFile } from 'typescript';
import {
  addProviderToModule,
  insertImport,
  addImportToModule,
} from '@schematics/angular/utility/ast-utils';
import { applyChangesToFile } from '@schematics/angular/utility/standalone/util';
import { Change } from '@schematics/angular/utility/change';

import {
  NAMES,
  coerceArray,
  stringifyList,
  findModuleFromOptions,
  getProject,
  createTranslateFilesFromOptions,
  getGlobalConfig,
} from '../../schematics-core';

import { SchemaOptions } from './schema';
import { getProjectPath } from './utils';

function getProviderValue(options: SchemaOptions) {
  const name = dasherize(options.name);
  if (!options.inlineLoader) return `'${name}'`;
  return `{ scope: '${name}', loader }`;
}

function addScopeToModule(
  tree: Tree,
  modulePath: string,
  options: SchemaOptions,
) {
  const module = tree.read(modulePath);
  if (!module) {
    throw new Error(`Could not read module file at ${modulePath}`);
  }

  // `createSourceFile` here uses the workspace's own `typescript` package,
  // while `@schematics/angular`'s ast-utils vendors its own internal copy of
  // the TypeScript compiler API types (third_party/.../TypeScript). The AST
  // shapes are compatible at runtime, but structurally distinct to the type
  // checker, so an explicit cast is required at this interop boundary.
  const moduleSource = createSourceFile(
    modulePath,
    module.toString('utf-8'),
    ScriptTarget.Latest,
    true,
  ) as unknown as Parameters<typeof addProviderToModule>[0];
  const provider = `provideTranslocoScope(${getProviderValue(options)})`;
  const changes: Change[] = [];
  changes.push(
    addProviderToModule(moduleSource, modulePath, provider, NAMES.LIB_NAME)[0],
  );
  for (const standalone of ['TranslocoDirective', 'TranslocoPipe']) {
    changes.push(
      addImportToModule(
        moduleSource,
        modulePath,
        standalone,
        NAMES.LIB_NAME,
      )[0],
    );
  }
  changes.push(
    insertImport(
      moduleSource,
      modulePath,
      'provideTranslocoScope, TranslocoDirective, TranslocoPipe',
      NAMES.LIB_NAME,
    ),
  );
  if (options.inlineLoader) {
    changes.push(
      insertImport(moduleSource, modulePath, 'loader', './transloco.loader'),
    );
  }

  applyChangesToFile(tree, modulePath, changes);
}

function getTranslationFilesFromAssets(
  host: Tree,
  translationsPath: string,
): string[] {
  const langFiles = host.root.dir(
    translationsPath as unknown as PathFragment,
  ).subfiles;
  return Array.from(
    new Set(langFiles.map((file: string) => file.split('.')[0])),
  );
}

/** `--langs en,fr` is one comma separated string, as in `ng add`. */
function splitLangs(langs: string | string[] | undefined): string[] {
  return coerceArray(langs ?? [])
    .flatMap((lang) => lang.split(','))
    .map((lang) => lang.trim())
    .filter(Boolean);
}

function getTranslationFiles(
  options: SchemaOptions,
  host: Tree,
  translationsPath: string,
): string[] {
  const fromOption = splitLangs(options.langs);

  if (
    !fromOption.length &&
    coerceArray(options.langs ?? []).filter(Boolean).length
  ) {
    throw new SchematicsException(
      `No language in --langs=${JSON.stringify(options.langs)}, give them as in --langs=en,fr`,
    );
  }

  return fromOption.length
    ? fromOption
    : coerceArray(
        getGlobalConfig().langs ||
          getTranslationFilesFromAssets(host, translationsPath),
      );
}

function addInlineLoader(
  tree: Tree,
  modulePath: string,
  name: string,
  langs: string | string[],
) {
  const loader = `export const loader = [${stringifyList(
    coerceArray(langs),
  )}].reduce((acc: any, lang: string) => {
  acc[lang] = () => import(\`./i18n/\${lang}.json\`);
  return acc;
}, {});

`;
  const path = join(dirname(modulePath), 'transloco.loader.ts');
  tree.create(path, loader);
}

/** The folder of the root translation files: `rootTranslationsPath` of the config, `<source root>/assets/i18n` when it isn't set. */
function getTranslationsRoot(sourceRoot: string) {
  return (
    getGlobalConfig().rootTranslationsPath ?? join(sourceRoot, 'assets', 'i18n')
  );
}

function createTranslationFiles(
  options: SchemaOptions,
  rootPath: string,
  modulePath: string,
  host: Tree,
) {
  if (options.skipCreation) {
    return empty();
  }
  const defaultPath = options.inlineLoader
    ? join(dirname(modulePath), 'i18n')
    : join(getTranslationsRoot(rootPath), dasherize(options.name));
  const translationsPath = options.translationPath
    ? join(rootPath, options.translationPath)
    : defaultPath;

  return createTranslateFilesFromOptions(host, {
    ...options,
    langs: coerceArray(options.langs),
    translationFilePath: translationsPath,
  });
}

function extractModuleOptions({
  name,
  path,
  project,
  routing,
  flat,
  commonModule,
}: SchemaOptions) {
  return { name, path, project, routing, flat, commonModule };
}

export default function (options: SchemaOptions): Rule {
  return (host: Tree, context: SchematicContext) => {
    const project = getProject(host, options.project);
    const rootPath = project?.sourceRoot ?? 'src';
    const assetsPath = getTranslationsRoot(rootPath);
    options.langs = getTranslationFiles(options, host, assetsPath);
    if (options.module) {
      const projectPath = getProjectPath(host, project, options);
      const modulePath = findModuleFromOptions(host, options, projectPath);
      if (modulePath) {
        if (options.inlineLoader) {
          addInlineLoader(host, modulePath, options.name, options.langs);
        }
        addScopeToModule(host, modulePath, options);
        return mergeWith(
          createTranslationFiles(options, rootPath, modulePath, host),
        )(host, context);
      }
    }

    return chain([
      externalSchematic(
        '@schematics/angular',
        'module',
        extractModuleOptions(options),
      ),
      (tree) => {
        // Angular names the file `<name>.module.ts` up to v19 and
        // `<name>-module.ts` from v20 on. Match on the scope name so we never
        // pick another module the tree happens to hold (nor its routing one).
        const scopeFileName = dasherize(options.name.split('/').pop() ?? '');
        const moduleFile = new RegExp(`/${scopeFileName}[.-]module\\.ts$`);
        const moduleAction = tree.actions.find((action) =>
          moduleFile.test(action.path),
        );
        if (!moduleAction) {
          throw new Error('Could not find the generated module file.');
        }
        const modulePath = moduleAction.path;
        addScopeToModule(tree, modulePath, options);
        if (options.inlineLoader) {
          addInlineLoader(tree, modulePath, options.name, options.langs);
        }
        const translationRule = createTranslationFiles(
          options,
          rootPath,
          modulePath,
          host,
        );

        return mergeWith(translationRule);
      },
    ]);
  };
}
