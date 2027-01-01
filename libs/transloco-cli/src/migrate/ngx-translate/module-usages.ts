// A namespace import: a named `createRequire` import makes the bundler keep a
// bare `import "node:module"` in the chunk that holds its own runtime helpers.
import * as nodeModule from 'node:module';

import type {
  ArrayLiteralExpression,
  Identifier,
  Node,
  ObjectLiteralElementLike,
  ObjectLiteralExpression,
} from 'typescript';

type TypeScript = typeof import('typescript');

/** What an array is used as, see `listUse`. */
type ListUse = 'imports' | 'exports' | 'unknown';

const toListUse = (key: string | undefined): ListUse =>
  key === 'imports' || key === 'exports' ? key : 'unknown';

interface Edit {
  start: number;
  end: number;
  text: string;
}

const NGX_MODULE = 'TranslateModule';
const MODULE = 'TranslocoModule';
const DECLARABLES = ['TranslocoDirective', 'TranslocoPipe'];

/** What the elements of an `imports` are once every step has run. */
const migratedNames: Record<string, string[]> = {
  [NGX_MODULE]: DECLARABLES,
  TranslateDirective: ['TranslocoDirective'],
  TranslatePipe: ['TranslocoPipe'],
};

/** The module of a source without the TypeScript API, not the one of an import, whose braces are followed by `from`. */
const NGX_MODULE_REGEX =
  /(?<![a-zA-Z])TranslateModule(?![^{}]*}\s*from\b)(\.(forRoot|forChild)\(({[^}]*})*[^)]*\))?/g;

/**
 * Replaces the `TranslateModule`, and its `forRoot()` and `forChild()` calls.
 *
 * In a list of imports it becomes the standalone directive and pipe. Anywhere
 * else (a variable, a return, a type argument, a tuple) two names can't stand
 * for one, so it becomes the deprecated `TranslocoModule`, see `moduleUsages`.
 *
 * An NgModule may only export a standalone declarable it imports (NG6004), so
 * the ones that replace an export are added to the sibling `imports`, and an
 * export whose `imports` can't be extended in place keeps the module as well.
 *
 * Without `typescript`, an optional peer, every one becomes `TranslocoModule`.
 */
export function migrateModuleUsages(
  content: string,
  load: () => TypeScript | undefined = loadTypeScript,
): string {
  // It's a large file, so it's only loaded once a source needs it.
  if (content.search(NGX_MODULE_REGEX) === -1) return content;

  const ts = load();
  if (!ts) return content.replace(NGX_MODULE_REGEX, MODULE);

  const file = parse(ts, content);
  const edits: Edit[] = [];
  const reExports = new Set<ObjectLiteralExpression>();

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

  const propertyOf = (object: ObjectLiteralExpression, key: string) =>
    object.properties.find((candidate) => keyOf(candidate) === key);

  /** The object whose `exports` the array is, when its `imports` can be extended. */
  const reExportTarget = (array: ArrayLiteralExpression) => {
    const property = array.parent;
    if (
      !ts.isPropertyAssignment(property) ||
      keyOf(property) !== 'exports' ||
      // A spread may carry an `imports` of its own.
      property.parent.properties.some(ts.isSpreadAssignment)
    )
      return undefined;

    const imports = propertyOf(property.parent, 'imports');

    return !imports ||
      (ts.isPropertyAssignment(imports) &&
        ts.isArrayLiteralExpression(imports.initializer))
      ? property.parent
      : undefined;
  };

  for (const identifier of identifiersOf(ts, file, NGX_MODULE)) {
    const usage = withCall(ts, identifier);
    const array = usage.parent;
    let text = MODULE;

    if (ts.isArrayLiteralExpression(array)) {
      const target = reExportTarget(array);

      if (target) reExports.add(target);
      if (target || listUse(array) === 'imports') text = DECLARABLES.join(', ');
    }

    edits.push({ start: usage.getStart(), end: usage.getEnd(), text });
  }

  for (const object of reExports) {
    const imports = propertyOf(object, 'imports');

    if (!imports || !ts.isPropertyAssignment(imports)) {
      const end = object.properties[object.properties.length - 1].getEnd();

      edits.push({
        start: end,
        end,
        text: `, imports: [${DECLARABLES.join(', ')}]`,
      });
      continue;
    }

    const { elements } = imports.initializer as ArrayLiteralExpression;
    const present = elements.flatMap((element) => {
      const name = element.getText().replace(/\.(forRoot|forChild)\([^]*$/, '');

      return migratedNames[name] ?? [name];
    });
    const missing = DECLARABLES.filter((name) => !present.includes(name));
    if (!missing.length) continue;

    const last = elements[elements.length - 1];
    const at = last ? last.getEnd() : imports.initializer.getStart() + 1;

    edits.push({
      start: at,
      end: at,
      text: `${last ? ', ' : ''}${missing.join(', ')}`,
    });
  }

  return edits
    .sort((a, b) => b.start - a.start)
    .reduce(
      (acc, { start, end, text }) =>
        acc.slice(0, start) + text + acc.slice(end),
      content,
    );
}

/** Where the source uses `TranslocoModule`, its imports, comments and strings aside. */
export function moduleUsages(content: string): number[] {
  if (!content.includes(MODULE)) return [];

  const ts = loadTypeScript();

  return ts
    ? identifiersOf(ts, parse(ts, content), MODULE).map((node) =>
        node.getStart(),
      )
    : [
        ...content.matchAll(
          /(?<![\w$.])TranslocoModule\b(?![^{}]*}\s*from\b)/g,
        ),
      ].map(({ index }) => index);
}

function parse(ts: TypeScript, content: string) {
  return ts.createSourceFile(
    'ngx-migrate.ts',
    content,
    ts.ScriptTarget.Latest,
    true,
  );
}

/** The references to the name, not its imports, nor a member of something else. */
function identifiersOf(ts: TypeScript, file: Node, name: string) {
  const found: Identifier[] = [];

  const visit = (node: Node): void => {
    if (
      ts.isImportDeclaration(node) ||
      (ts.isExportDeclaration(node) && node.moduleSpecifier)
    )
      return;

    if (ts.isIdentifier(node) && node.text === name) {
      const parent = node.parent;
      const isMember =
        (ts.isPropertyAccessExpression(parent) ||
          ts.isPropertyAssignment(parent)) &&
        parent.name === node;

      if (!isMember) found.push(node);
    }

    ts.forEachChild(node, visit);
  };

  ts.forEachChild(file, visit);

  return found;
}

/** The `forRoot()` or `forChild()` call of the module, or the module itself. */
function withCall(ts: TypeScript, identifier: Identifier): Node {
  const access = identifier.parent;

  return ts.isPropertyAccessExpression(access) &&
    /^for(Root|Child)$/.test(access.name.text) &&
    ts.isCallExpression(access.parent) &&
    access.parent.expression === access
    ? access.parent
    : identifier;
}

function loadTypeScript(): TypeScript | undefined {
  try {
    return nodeModule.createRequire(import.meta.url)('typescript');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'MODULE_NOT_FOUND') {
      return undefined;
    }

    throw error;
  }
}
