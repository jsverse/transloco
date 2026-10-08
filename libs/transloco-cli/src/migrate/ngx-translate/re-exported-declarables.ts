// A namespace import: a named `createRequire` import makes the bundler keep a
// bare `import "node:module"` in the chunk that holds its own runtime helpers.
import * as nodeModule from 'node:module';

import type { Node, ObjectLiteralExpression } from 'typescript';

import type { MatcherWarning } from './migration-matchers';

type TypeScript = typeof import('typescript');

const DECLARABLES = ['TranslocoDirective', 'TranslocoPipe'];

/** An NgModule metadata property holding an array literal. */
function arrayProperty(
  ts: TypeScript,
  object: ObjectLiteralExpression,
  key: string,
) {
  const property = object.properties.find(
    (candidate) =>
      ts.isPropertyAssignment(candidate) &&
      ts.isIdentifier(candidate.name) &&
      candidate.name.text === key,
  );

  if (
    !property ||
    !ts.isPropertyAssignment(property) ||
    !ts.isArrayLiteralExpression(property.initializer)
  )
    return undefined;

  return property.initializer;
}

function isNgModuleMetadata(ts: TypeScript, object: ObjectLiteralExpression) {
  const call = object.parent;

  return (
    !!call &&
    ts.isCallExpression(call) &&
    ts.isIdentifier(call.expression) &&
    call.expression.text === 'NgModule'
  );
}

/**
 * `TranslateModule` could be re-exported by an NgModule that never imported it.
 * `TranslocoDirective` and `TranslocoPipe` cannot: an NgModule may only export
 * a standalone declarable it imports, or the build fails with NG6004. So once
 * the modules step has rewritten the exports, the same names are added to the
 * sibling `imports`.
 */
export function importReExportedDeclarables(content: string): string {
  if (reExportIndex(content) === -1) return content;

  const ts = loadTypeScript();
  if (!ts) return content;

  const file = ts.createSourceFile(
    'ngx-migrate.ts',
    content,
    ts.ScriptTarget.Latest,
    true,
  );
  const edits: { position: number; text: string }[] = [];

  const visit = (node: Node): void => {
    ts.forEachChild(node, visit);

    if (!ts.isObjectLiteralExpression(node) || !isNgModuleMetadata(ts, node))
      return;

    const exported = arrayProperty(ts, node, 'exports');
    if (!exported) return;

    const texts = exported.elements.map((element) => element.getText());
    const needed = DECLARABLES.filter((name) => texts.includes(name));
    if (!needed.length) return;

    const imported = arrayProperty(ts, node, 'imports');
    const hasImportsKey = node.properties.some(
      (candidate) =>
        ts.isPropertyAssignment(candidate) &&
        ts.isIdentifier(candidate.name) &&
        candidate.name.text === 'imports',
    );
    // An `imports` that is not an array literal, or a spread that may carry one
    // of its own, cannot be extended in place - that is left to the developer.
    if (hasImportsKey && !imported) return;
    if (
      node.properties.some((candidate) => !ts.isPropertyAssignment(candidate))
    )
      return;

    if (!imported) {
      const last = node.properties[node.properties.length - 1];
      if (!last) return;
      edits.push({
        position: last.getEnd(),
        text: `, imports: [${needed.join(', ')}]`,
      });
      return;
    }

    const present = imported.elements.map((element) => element.getText());
    const missing = needed.filter((name) => !present.includes(name));
    if (!missing.length) return;

    const last = imported.elements[imported.elements.length - 1];
    edits.push(
      last
        ? { position: last.getEnd(), text: `, ${missing.join(', ')}` }
        : { position: imported.getStart() + 1, text: missing.join(', ') },
    );
  };

  ts.forEachChild(file, visit);

  return edits
    .sort((a, b) => b.position - a.position)
    .reduce(
      (acc, edit) =>
        acc.slice(0, edit.position) + edit.text + acc.slice(edit.position),
      content,
    );
}

/** What `importReExportedDeclarables` leaves to be done by hand without `typescript`. */
export function reExportWarnings(
  content: string,
  load: () => TypeScript | undefined = loadTypeScript,
): MatcherWarning[] {
  const index = reExportIndex(content);

  return index === -1 || load()
    ? []
    : [
        {
          index,
          message: `typescript is not installed, so the exports of the NgModule were not checked: add the ${DECLARABLES.join(' and ')} it exports to its imports`,
        },
      ];
}

/** Where an `exports` array seems to hold one of the declarables, or -1. */
function reExportIndex(content: string) {
  return content.includes('NgModule')
    ? content.search(
        new RegExp(
          `\\bexports\\s*:\\s*\\[[^]*?\\b(?:${DECLARABLES.join('|')})\\b`,
        ),
      )
    : -1;
}

/**
 * `typescript` is an optional peer and a large file, so it's only loaded once
 * a source needs it, and the migration runs without it.
 */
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
