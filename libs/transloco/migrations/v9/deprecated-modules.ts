import { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import type {
  ArrayLiteralExpression,
  CallExpression,
  Identifier,
  ImportDeclaration,
  Node,
  ObjectLiteralElementLike,
  ObjectLiteralExpression,
  PropertyAssignment,
} from 'typescript';

import { loadTypeScript } from './lazy-deps';
import { collectFiles } from './workspace-utils';

const CORE = '@jsverse/transloco';
const LOCALE = '@jsverse/transloco-locale';

const CORE_DECLARABLES = ['TranslocoDirective', 'TranslocoPipe'];
const LOCALE_PIPES = [
  'TranslocoCurrencyPipe',
  'TranslocoDatePipe',
  'TranslocoDecimalPipe',
  'TranslocoPercentPipe',
];
const TESTING_PROVIDER = 'provideTranslocoTesting';

type ModuleKind = 'module' | 'testing' | 'locale';

/** The deprecated NgModules, by exported name. */
const DEPRECATED: Record<string, { pkg: string; kind: ModuleKind }> = {
  TranslocoModule: { pkg: CORE, kind: 'module' },
  TranslocoTestingModule: { pkg: CORE, kind: 'testing' },
  TranslocoLocaleModule: { pkg: LOCALE, kind: 'locale' },
};

const MODULE_NAMES = /Transloco(Locale|Testing)?Module/;

/** What an array is used as, see `listUse`. */
type ListUse = 'imports' | 'exports' | 'unknown';

const toListUse = (key: string | undefined): ListUse =>
  key === 'imports' || key === 'exports' ? key : 'unknown';

/** The Spectator factories, whose options go to `TestBed.configureTestingModule`. */
const SPECTATOR_FACTORY =
  /^create(Component|Host|Routing|Directive|Pipe|Service|Http|InjectionContext)Factory$/;

interface Edit {
  start: number;
  end: number;
  text: string;
}

interface Binding {
  imported: string;
  pkg: string;
  kind: ModuleKind;
}

export interface UnresolvedUsage {
  name: string;
  line: number;
}

export interface DeprecatedModulesResult {
  content: string;
  /** Usages rewritten to the standalone API. */
  migrated: number;
  /** Usages left as they were, because they can't be rewritten safely. */
  unresolved: UnresolvedUsage[];
}

/**
 * Rewrites the deprecated NgModules to the standalone API they wrap:
 *
 * - `TranslocoModule` -> `TranslocoDirective, TranslocoPipe`
 * - `TranslocoLocaleModule` -> the four locale pipes
 * - `TranslocoTestingModule.forRoot(opts)` -> `TranslocoDirective, TranslocoPipe`
 *   in `imports`, plus `provideTranslocoTesting(opts)` in the `providers` of the
 *   same object literal
 *
 * Only usages in a list of imports are rewritten: an array that is the `imports`
 * or the `exports` of an object literal, or a constant used as `imports`. For
 * `forRoot` that is the `imports` of an NgModule or of a TestBed configuration,
 * as its provider is an environment one. Anything else, such as a tuple, a
 * constant an NgModule exports, a Storybook `moduleMetadata`, a helper returning the
 * module from a function, a namespace import (`transloco.TranslocoModule`) or a
 * barrel re-export, is left alone and reported: moving a module between
 * `imports` and `providers` needs to know where it ends up.
 *
 * A rewrite inside an NgModule's `exports` also adds the names to its `imports`,
 * since a standalone declarable can only be re-exported by a module that imports
 * it (NG6004).
 *
 * Both the directive and the pipe are always added, without reading templates,
 * because that is exactly what the module exported. A component using only one
 * of them may get Angular's unused-standalone-import warning.
 *
 * Positions come from the AST so aliases and quote style survive and the rest of
 * the file is left untouched (re-printing would reformat it).
 */
export function migrateDeprecatedModulesSource(
  source: string,
): DeprecatedModulesResult | null {
  if (!MODULE_NAMES.test(source)) return null;

  const ts = loadTypeScript();
  if (!ts) return null;

  const file = ts.createSourceFile(
    'deprecated-modules.ts',
    source,
    ts.ScriptTarget.Latest,
    true,
  );

  // Local name -> what it refers to, and every import declaration per package,
  // so new names can be added to the one the old ones came from.
  const bindings = new Map<string, Binding>();
  const declarations = new Map<string, ImportDeclaration[]>();
  const existing = new Map<string, Map<string, string>>();
  // `import * as transloco from '@jsverse/transloco'`: local name -> package.
  // There is no named binding to rewrite, but `transloco.TranslocoModule` still
  // stops compiling in v10, so those usages are reported.
  const namespaces = new Map<string, string>();
  const unresolved: UnresolvedUsage[] = [];
  // The local names of what is imported from Angular's own packages.
  const angularNames = new Set<string>();

  const lineOf = (node: Node) =>
    file.getLineAndCharacterOfPosition(node.getStart()).line + 1;

  for (const statement of file.statements) {
    // A barrel that re-exports a deprecated module passes it on to its own
    // consumers, so it is reported rather than rewritten: the migration cannot
    // see what the re-exported name is used for downstream.
    if (
      ts.isExportDeclaration(statement) &&
      statement.moduleSpecifier &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.exportClause &&
      ts.isNamedExports(statement.exportClause)
    ) {
      const pkg = statement.moduleSpecifier.text;
      for (const element of statement.exportClause.elements) {
        const exported = (element.propertyName ?? element.name).text;
        if (DEPRECATED[exported]?.pkg === pkg) {
          unresolved.push({ name: exported, line: lineOf(element) });
        }
      }
      continue;
    }

    if (
      !ts.isImportDeclaration(statement) ||
      !ts.isStringLiteral(statement.moduleSpecifier)
    )
      continue;

    const pkg = statement.moduleSpecifier.text;
    const clause = statement.importClause;
    if (
      pkg.startsWith('@angular/') &&
      clause?.namedBindings &&
      ts.isNamedImports(clause.namedBindings)
    ) {
      clause.namedBindings.elements.forEach((element) =>
        angularNames.add(element.name.text),
      );
    }
    if (pkg !== CORE && pkg !== LOCALE) continue;
    if (!clause || clause.isTypeOnly || !clause.namedBindings) continue;

    if (ts.isNamespaceImport(clause.namedBindings)) {
      namespaces.set(clause.namedBindings.name.text, pkg);
      continue;
    }

    if (!ts.isNamedImports(clause.namedBindings)) continue;

    declarations.set(pkg, [...(declarations.get(pkg) ?? []), statement]);
    const names = existing.get(pkg) ?? new Map<string, string>();
    existing.set(pkg, names);

    for (const element of clause.namedBindings.elements) {
      if (element.isTypeOnly) continue;
      const imported = (element.propertyName ?? element.name).text;
      names.set(imported, element.name.text);

      const deprecated = DEPRECATED[imported];
      if (deprecated?.pkg === pkg) {
        bindings.set(element.name.text, { imported, ...deprecated });
      }
    }
  }

  if (!bindings.size && !namespaces.size && !unresolved.length) return null;

  const edits: Edit[] = [];
  // NgModule object literal -> the standalone names its `exports` array needs
  // in `imports` as well. Collected while walking, emitted once per object.
  const reExports = new Map<ObjectLiteralExpression, Set<string>>();
  // Package -> standalone export -> the local name it is imported under.
  const added = new Map<string, Map<string, string>>();
  const rewritten = new Set<string>();
  const blocked = new Set<string>();
  // Array element -> the standalone names it was rewritten to, so an `imports`
  // array is matched against what it will hold, not what it holds now.
  const produced = new Map<Node, string[]>();
  let migrated = 0;

  // Every identifier the file already uses, so a name we add can't collide with
  // one of the user's own declarations or an import from another package.
  const occupied = new Set<string>();
  const collect = (node: Node): void => {
    if (ts.isIdentifier(node)) occupied.add(node.text);
    ts.forEachChild(node, collect);
  };
  ts.forEachChild(file, collect);

  /**
   * The local name for a standalone export, queued for import if it's new. An
   * import that is already there is reused; a name the file uses for something
   * else gets an alias instead of a second binding.
   */
  const local = (pkg: string, name: string) => {
    const known = existing.get(pkg)?.get(name) ?? added.get(pkg)?.get(name);
    if (known) return known;

    let alias = name;
    for (let suffix = 1; occupied.has(alias); suffix++) {
      alias = `${name}_${suffix}`;
    }
    occupied.add(alias);
    added.set(
      pkg,
      (added.get(pkg) ?? new Map<string, string>()).set(name, alias),
    );

    return alias;
  };

  /** A property's key, whether written bare, quoted or computed from a literal. */
  const keyOf = (property: ObjectLiteralElementLike): string | undefined => {
    const name = (property as { name?: Node }).name;
    if (!name) return undefined;

    if (
      ts.isIdentifier(name) ||
      ts.isStringLiteral(name) ||
      ts.isNoSubstitutionTemplateLiteral(name)
    )
      return name.text;

    if (
      ts.isComputedPropertyName(name) &&
      (ts.isStringLiteral(name.expression) ||
        ts.isNoSubstitutionTemplateLiteral(name.expression))
    )
      return name.expression.text;

    return undefined;
  };

  /**
   * Where the value of an expression ends up: in the `imports` of an object
   * literal, in its `exports`, or somewhere it can't be told to be a list of
   * imports, such as a Spectator `overrideModules` tuple or an `it.each` table.
   */
  const listUse = (from: Node, seen = new Set<string>()): ListUse => {
    let node = from;

    while (
      ts.isArrayLiteralExpression(node.parent) ||
      ts.isSpreadElement(node.parent) ||
      ts.isParenthesizedExpression(node.parent) ||
      ts.isAsExpression(node.parent) ||
      ts.isSatisfiesExpression(node.parent) ||
      (ts.isConditionalExpression(node.parent) &&
        node.parent.condition !== node)
    ) {
      node = node.parent;
    }

    const parent = node.parent;
    if (ts.isPropertyAssignment(parent) && parent.initializer === node) {
      return toListUse(keyOf(parent));
    }

    return ts.isVariableDeclaration(parent) &&
      parent.initializer === node &&
      ts.isIdentifier(parent.name)
      ? constantUse(parent.name, seen)
      : 'unknown';
  };

  /**
   * Where the constant is used in this file. One that is only exported, or not
   * used at all, counts as a list of imports.
   */
  const constantUse = (name: Identifier, seen: Set<string>): ListUse => {
    if (seen.has(name.text)) return 'imports';
    seen.add(name.text);

    const uses: ListUse[] = [];
    const collectUses = (node: Node): void => {
      ts.forEachChild(node, collectUses);
      if (!ts.isIdentifier(node) || node.text !== name.text) return;

      const parent = node.parent;
      const isUse = !(
        (ts.isVariableDeclaration(parent) && parent.name === node) ||
        (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
        (ts.isPropertyAssignment(parent) && parent.name === node) ||
        ts.isTypeQueryNode(parent) ||
        ts.isExportSpecifier(parent) ||
        ts.isExportAssignment(parent)
      );
      if (!isUse) return;

      uses.push(
        ts.isShorthandPropertyAssignment(parent)
          ? toListUse(node.text)
          : listUse(node, seen),
      );
    };
    ts.forEachChild(file, collectUses);

    return (
      uses.find((use) => use === 'exports') ??
      uses.find((use) => use === 'unknown') ??
      'imports'
    );
  };

  /**
   * Whether the `providers` of the object take environment providers: the
   * metadata of an NgModule, or what ends up in `configureTestingModule`. The
   * ones of a component, which Storybook's `moduleMetadata` gives them to, throw
   * on them (NG0207).
   */
  const takesEnvironmentProviders = (object: ObjectLiteralExpression) => {
    const call = object.parent;
    if (!ts.isCallExpression(call)) return false;

    const callee = ts.isPropertyAccessExpression(call.expression)
      ? call.expression.name
      : call.expression;
    if (!ts.isIdentifier(callee)) return false;

    const position = call.arguments.indexOf(object);

    return callee.text === 'render'
      ? position === 1
      : position === 0 &&
          (callee.text === 'NgModule' ||
            callee.text === 'configureTestingModule' ||
            SPECTATOR_FACTORY.test(callee.text));
  };

  /**
   * Whether an element of `imports` may provide something of its own that
   * competes with the testing providers. There are no types to tell, so it goes
   * by the name: a module that isn't Angular's, a call, a spread or a constant
   * may, while any other class is taken for a standalone declarable.
   */
  const mayProvide = (element: Node): boolean => {
    let root = element;
    while (ts.isCallExpression(root) || ts.isPropertyAccessExpression(root)) {
      root = root.expression;
    }
    if (!ts.isIdentifier(root)) return true;
    if (angularNames.has(root.text)) return false;
    if (root !== element) return true;

    return (
      !bindings.has(root.text) &&
      (/Module$/.test(root.text) || !/^[A-Z].*[a-z]/.test(root.text))
    );
  };

  const isTestingForRoot = (node: Node) =>
    ts.isCallExpression(node) &&
    ts.isPropertyAccessExpression(node.expression) &&
    node.expression.name.text === 'forRoot' &&
    ts.isIdentifier(node.expression.expression) &&
    bindings.get(node.expression.expression.text)?.kind === 'testing';

  const standaloneFor = (binding: Binding) =>
    binding.kind === 'locale'
      ? LOCALE_PIPES.map((name) => local(LOCALE, name))
      : CORE_DECLARABLES.map((name) => local(CORE, name));

  const report = (node: Node, binding: Binding, localName: string) => {
    blocked.add(localName);
    unresolved.push({ name: binding.imported, line: lineOf(node) });
  };

  const propertyOf = (object: ObjectLiteralExpression, key: string) =>
    object.properties.find((candidate) => keyOf(candidate) === key);

  /**
   * An NgModule can re-export a module it never imported, but it cannot
   * re-export a standalone directive or pipe it does not import - that is
   * NG6004. So a rewrite inside an `exports` array has to put the same names in
   * the sibling `imports`: this returns the object literal to add them to,
   * `'none'` when the array is not an `exports`, or `'blocked'` when they
   * cannot be added there.
   */
  const reExportTarget = (
    array: ArrayLiteralExpression,
  ): ObjectLiteralExpression | 'none' | 'blocked' => {
    const property = array.parent;
    if (!ts.isPropertyAssignment(property) || keyOf(property) !== 'exports')
      return 'none';

    const object = property.parent;
    if (!ts.isObjectLiteralExpression(object)) return 'none';
    // A spread may already carry `imports`, which a sibling property shadows.
    if (object.properties.some((candidate) => ts.isSpreadAssignment(candidate)))
      return 'blocked';

    const imports = propertyOf(object, 'imports');
    if (
      imports &&
      !(
        ts.isPropertyAssignment(imports) &&
        ts.isArrayLiteralExpression(imports.initializer)
      )
    )
      return 'blocked';

    return object;
  };

  /**
   * `TranslocoTestingModule.forRoot(...)` in the `imports` of an object literal:
   * returns whether it could be rewritten.
   */
  const migrateForRoot = (call: CallExpression): boolean => {
    const array = call.parent;
    if (!ts.isArrayLiteralExpression(array)) return false;

    const property = array.parent;
    if (
      !ts.isPropertyAssignment(property) ||
      keyOf(property) !== 'imports' ||
      !ts.isObjectLiteralExpression(property.parent)
    )
      return false;

    // Two `forRoot` calls in one `imports` can't be told apart once moved: a
    // `providers` entry overrides an imported module's, whatever the order was.
    // Leave them all as they are, and let each one be reported.
    if (array.elements.filter(isTestingForRoot).length > 1) return false;

    // As an import, a later module overrode the testing providers. Moved to
    // `providers` they would override it instead.
    const following = array.elements.slice(array.elements.indexOf(call) + 1);
    if (following.some(mayProvide)) return false;

    const object = property.parent;
    if (!takesEnvironmentProviders(object)) return false;

    // A spread can carry a `providers` of its own. Appending to or adding a
    // `providers` property next to it either shadows the user's providers or
    // is shadowed by them, depending on which side the spread sits on, so the
    // whole object is left alone.
    if (object.properties.some((candidate) => ts.isSpreadAssignment(candidate)))
      return false;

    const providers = object.properties.find(
      (candidate) => keyOf(candidate) === 'providers',
    );
    // `providers` given by reference can't be appended to in place.
    if (
      providers &&
      !(
        ts.isPropertyAssignment(providers) &&
        ts.isArrayLiteralExpression(providers.initializer)
      )
    )
      return false;

    const declarables = CORE_DECLARABLES.map((name) => local(CORE, name));
    const provider = `${local(CORE, TESTING_PROVIDER)}(${call.arguments
      .map((argument) => argument.getText())
      .join(', ')})`;

    edits.push({
      start: call.getStart(),
      end: call.getEnd(),
      text: declarables.join(', '),
    });

    if (providers && ts.isPropertyAssignment(providers)) {
      const list = providers.initializer as ArrayLiteralExpression;
      const first = list.elements[0];
      // The module came from `imports`, where the user's own `providers` took
      // precedence over it. Going in first keeps that: the later entries of a
      // `providers` array win, so appending would let the testing defaults
      // override whatever the user configured.
      edits.push(
        first
          ? {
              start: first.getStart(),
              end: first.getStart(),
              text: `${provider}, `,
            }
          : {
              start: list.getStart() + 1,
              end: list.getStart() + 1,
              text: provider,
            },
      );
    } else {
      edits.push({
        start: property.getEnd(),
        end: property.getEnd(),
        text: `, providers: [${provider}]`,
      });
    }

    return true;
  };

  const visit = (node: Node): void => {
    if (ts.isImportDeclaration(node)) return;

    // `transloco.TranslocoModule` off a namespace import: there is no local
    // binding to rewrite, so it is only reported.
    if (
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      namespaces.has(node.expression.text)
    ) {
      const deprecated = DEPRECATED[node.name.text];
      if (deprecated?.pkg === namespaces.get(node.expression.text)) {
        unresolved.push({ name: node.name.text, line: lineOf(node) });
        return;
      }
    }

    if (ts.isIdentifier(node) && bindings.has(node.text)) {
      const binding = bindings.get(node.text) as Binding;
      const parent = node.parent;

      const isMemberName =
        (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
        (ts.isPropertyAssignment(parent) && parent.name === node);
      if (isMemberName) return;

      const isForRoot =
        binding.kind === 'testing' &&
        ts.isPropertyAccessExpression(parent) &&
        parent.expression === node &&
        parent.name.text === 'forRoot' &&
        ts.isCallExpression(parent.parent) &&
        parent.parent.expression === parent;

      if (isForRoot) {
        const call = parent.parent as CallExpression;
        if (migrateForRoot(call)) {
          rewritten.add(node.text);
          migrated++;
        } else {
          report(call, binding, node.text);
        }
        // The call is either rewritten or reported; nothing inside is left to do.
        return;
      }

      if (ts.isArrayLiteralExpression(parent)) {
        const target = reExportTarget(parent);
        if (
          target === 'blocked' ||
          (target === 'none' && listUse(parent) !== 'imports')
        ) {
          report(node, binding, node.text);
          return;
        }

        const names = standaloneFor(binding);
        if (target !== 'none') {
          const queued = reExports.get(target) ?? new Set<string>();
          reExports.set(target, queued);
          names.forEach((name) => queued.add(name));
        }

        edits.push({
          start: node.getStart(),
          end: node.getEnd(),
          text: names.join(', '),
        });
        produced.set(node, names);
        rewritten.add(node.text);
        migrated++;
        return;
      }

      report(node, binding, node.text);
      return;
    }

    ts.forEachChild(node, visit);
  };

  ts.forEachChild(file, visit);

  // The standalone names an `exports` array picked up also have to be in
  // `imports`, or the NgModule fails to compile with NG6004.
  for (const [object, names] of reExports) {
    const imports = propertyOf(object, 'imports') as
      PropertyAssignment | undefined;

    if (!imports) {
      const last = object.properties[object.properties.length - 1];
      edits.push({
        start: last.getEnd(),
        end: last.getEnd(),
        text: `, imports: [${[...names].join(', ')}]`,
      });
      continue;
    }

    const list = imports.initializer as ArrayLiteralExpression;
    const present = new Set(
      list.elements.flatMap(
        (element) => produced.get(element) ?? [element.getText()],
      ),
    );
    const missing = [...names].filter((name) => !present.has(name));
    if (!missing.length) continue;

    const last = list.elements[list.elements.length - 1];
    edits.push(
      last
        ? {
            start: last.getEnd(),
            end: last.getEnd(),
            text: `, ${missing.join(', ')}`,
          }
        : {
            start: list.getStart() + 1,
            end: list.getStart() + 1,
            text: missing.join(', '),
          },
    );
  }

  if (!edits.length && !unresolved.length) return null;

  // Import declarations: drop the deprecated names that no longer have a use,
  // and add the standalone ones to the first declaration of each package.
  for (const [pkg, decls] of declarations) {
    decls.forEach((declaration, index) => {
      const namedImports = declaration.importClause?.namedBindings;
      if (!namedImports || !ts.isNamedImports(namedImports)) return;

      const kept = namedImports.elements.filter((element) => {
        const binding = bindings.get(element.name.text);
        const isDeprecated =
          binding &&
          !element.isTypeOnly &&
          (element.propertyName ?? element.name).text === binding.imported;
        return !(
          isDeprecated &&
          rewritten.has(element.name.text) &&
          !blocked.has(element.name.text)
        );
      });
      const additions =
        index === 0
          ? [...(added.get(pkg) ?? [])].map(([name, alias]) =>
              alias === name ? name : `${name} as ${alias}`,
            )
          : [];

      if (
        kept.length === namedImports.elements.length &&
        additions.length === 0
      )
        return;

      if (!kept.length && !additions.length) {
        const end = declaration.getEnd();
        edits.push({
          start: declaration.getStart(),
          end: source[end] === '\n' ? end + 1 : end,
          text: '',
        });
        return;
      }

      edits.push({
        start: namedImports.getStart(),
        end: namedImports.getEnd(),
        text: `{ ${[...kept.map((element) => element.getText()), ...additions].join(', ')} }`,
      });
    });
  }

  let content = source;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    content =
      content.slice(0, edit.start) + edit.text + content.slice(edit.end);
  }

  return { content, migrated, unresolved };
}

/** Walks every `.ts` file in the tree, rewriting the deprecated modules. */
export function migrateDeprecatedModules(): Rule {
  return (tree: Tree, context: SchematicContext) => {
    let migrated = 0;
    let unresolved = 0;

    for (const path of collectFiles(tree, '', ['.ts', '.mts'])) {
      const source = tree.read(path)?.toString();
      if (!source) continue;

      const result = migrateDeprecatedModulesSource(source);
      if (!result) continue;

      if (result.content !== source) tree.overwrite(path, result.content);
      migrated += result.migrated;

      for (const usage of result.unresolved) {
        unresolved++;
        context.logger.warn(
          `  ↳ ${path}:${usage.line} uses ${usage.name} in a form this migration cannot rewrite.\n` +
            `    It is deprecated and will be removed in v10 - replace it by hand.`,
        );
      }
    }

    if (migrated) {
      context.logger.info(
        `  ↳ Replaced ${migrated} deprecated module usage(s) with the standalone API.\n` +
          `    The directive and pipe are both added, because that is what the module exported, so a\n` +
          `    component that uses only one of them now has an unused import. Remove those with Angular's\n` +
          `    own migration:\n` +
          `      ng generate @angular/core:cleanup-unused-imports\n` +
          `    https://angular.dev/reference/migrations/cleanup-unused-imports`,
      );
    }

    if (!migrated && !unresolved) {
      context.logger.info('  ↳ No deprecated module usages found.');
    }
  };
}
