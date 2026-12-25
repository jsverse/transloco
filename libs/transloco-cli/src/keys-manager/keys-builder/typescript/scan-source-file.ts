import type {
  ArrowFunction,
  CallExpression,
  ClassElement,
  Decorator,
  Expression,
  FunctionExpression,
  ImportDeclaration,
  Node,
  NoSubstitutionTemplateLiteral,
  ObjectLiteralElementLike,
  ParameterDeclaration,
  PropertyDeclaration,
  SignatureDeclaration,
  SourceFile,
  Statement,
  VariableDeclaration,
} from 'typescript';

import { hasDescendant, isNamed, nameText } from '../../utils/ts-ast.utils';
import ts from '../../utils/typescript';

/**
 * Everything the TS extractors need, collected in a single walk of the AST so
 * no extractor has to traverse the file again.
 */
export interface SourceFileScan {
  imports: ImportDeclaration[];
  calls: CallExpression[];
  // Local names bound to a `TranslocoService` instance, e.g. `transloco` in
  // `constructor(private transloco: TranslocoService)`,
  // `transloco = inject(TranslocoService)` or
  // `useFactory: (transloco: TranslocoService) => ...`.
  serviceNames: Set<string>;
  // `template: \`...\`` literals of `@Component` decorators.
  inlineTemplates: NoSubstitutionTemplateLiteral[];
}

export function scanSourceFile(ast: SourceFile): SourceFileScan {
  const scan: SourceFileScan = {
    imports: [],
    calls: [],
    serviceNames: new Set(),
    inlineTemplates: [],
  };

  ast.forEachChild(function walk(node) {
    if (ts.isImportDeclaration(node)) {
      scan.imports.push(node);
    } else if (ts.isCallExpression(node)) {
      scan.calls.push(node);
      if (isInjectTranslocoService(node)) {
        const name = nameText(resolveInjectTarget(node)?.name);
        if (name) scan.serviceNames.add(name);
      }
    } else if (ts.isConstructorDeclaration(node)) {
      addServiceParams(node, scan.serviceNames);
    } else if (ts.isObjectLiteralElementLike(node)) {
      for (const factory of resolveProviderFactories(node)) {
        addServiceParams(factory, scan.serviceNames);
      }
    } else if (ts.isDecorator(node)) {
      scan.inlineTemplates.push(...resolveInlineTemplates(node));
    }

    node.forEachChild(walk);
  });

  return scan;
}

function addServiceParams(
  { parameters }: SignatureDeclaration,
  serviceNames: Set<string>,
) {
  for (const param of parameters) {
    const name = nameText(param.name);
    if (name && isTranslocoServiceParam(param)) serviceNames.add(name);
  }
}

// `transloco: TranslocoService`. Callers only pass the parameters Angular
// injects, as the collected names apply to the whole file.
function isTranslocoServiceParam(param: ParameterDeclaration) {
  return (
    !!param.type &&
    hasDescendant(
      param,
      (node) =>
        ts.isTypeReferenceNode(node) &&
        (isNamed(node.typeName, 'TranslocoService') ||
          hasDescendant(node, (n) => isNamed(n, 'TranslocoService'))),
    )
  );
}

// The functions a provider's `useFactory` property refers to: an inline
// function, a `useFactory() {}` method, or a function or a static/object member
// (`Factories.create`) declared in this file.
function resolveProviderFactories(
  prop: ObjectLiteralElementLike,
): SignatureDeclaration[] {
  if (!prop.name || !isNamed(prop.name, 'useFactory')) return [];
  if (ts.isMethodDeclaration(prop)) return [prop];
  if (ts.isShorthandPropertyAssignment(prop)) {
    const { text } = prop.name;

    return resolveInClosestScope(prop, (statement) =>
      declaredFunctions(statement, text),
    );
  }
  if (!ts.isPropertyAssignment(prop)) return [];

  const factory = unwrapExpression(prop.initializer);
  if (isInlineFunction(factory)) return [factory];
  if (ts.isIdentifier(factory)) {
    return resolveInClosestScope(prop, (statement) =>
      declaredFunctions(statement, factory.text),
    );
  }
  if (!ts.isPropertyAccessExpression(factory)) return [];

  const owner = unwrapExpression(factory.expression);

  return ts.isIdentifier(owner)
    ? resolveInClosestScope(prop, (statement) =>
        declaredMemberFunctions(statement, owner.text, factory.name.text),
      )
    : [];
}

// The functions `find` returns for the closest scope around `from` that has
// any; empty when there is none, e.g. the factory is imported.
function resolveInClosestScope(
  from: Node,
  find: (statement: Statement) => SignatureDeclaration[],
): SignatureDeclaration[] {
  for (let node: Node | undefined = from; node; node = node.parent) {
    if (
      !ts.isSourceFile(node) &&
      !ts.isBlock(node) &&
      !ts.isModuleBlock(node)
    ) {
      continue;
    }

    const functions = node.statements.flatMap(find);
    if (functions.length) return functions;
  }

  return [];
}

// `function name() {}` or `const name = () => {}`
function declaredFunctions(
  statement: Statement,
  name: string,
): SignatureDeclaration[] {
  if (ts.isFunctionDeclaration(statement)) {
    return statement.name?.text === name ? [statement] : [];
  }
  if (!ts.isVariableStatement(statement)) return [];

  return statement.declarationList.declarations.flatMap((declaration) =>
    isNamed(declaration.name, name)
      ? initializerFunctions(declaration.initializer)
      : [],
  );
}

// `class owner { static name() {} }` or `const owner = { name() {} }`, where
// the member can also be a property holding a function.
function declaredMemberFunctions(
  statement: Statement,
  owner: string,
  name: string,
): SignatureDeclaration[] {
  return declaredMembers(statement, owner).flatMap((member) => {
    if (!member.name || !isNamed(member.name, name)) return [];
    if (ts.isMethodDeclaration(member)) return [member];

    return ts.isPropertyDeclaration(member) || ts.isPropertyAssignment(member)
      ? initializerFunctions(member.initializer)
      : [];
  });
}

function declaredMembers(
  statement: Statement,
  owner: string,
): (ClassElement | ObjectLiteralElementLike)[] {
  if (ts.isClassDeclaration(statement)) {
    return statement.name?.text === owner
      ? statement.members.filter(isStaticMember)
      : [];
  }
  if (!ts.isVariableStatement(statement)) return [];

  return statement.declarationList.declarations.flatMap((declaration) => {
    if (!isNamed(declaration.name, owner) || !declaration.initializer) {
      return [];
    }
    const value = unwrapExpression(declaration.initializer);

    return ts.isObjectLiteralExpression(value) ? [...value.properties] : [];
  });
}

function isStaticMember(member: ClassElement) {
  return (
    ts.canHaveModifiers(member) &&
    !!ts
      .getModifiers(member)
      ?.some(({ kind }) => kind === ts.SyntaxKind.StaticKeyword)
  );
}

function initializerFunctions(
  initializer: Expression | undefined,
): SignatureDeclaration[] {
  const value = initializer && unwrapExpression(initializer);

  return value && isInlineFunction(value) ? [value] : [];
}

// Strips what doesn't change the value: `(x)`, `x as T`, `<T>x`,
// `x satisfies T` and `x!`.
function unwrapExpression(expression: Expression): Expression {
  let node = expression;
  while (
    ts.isParenthesizedExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isTypeAssertionExpression(node) ||
    ts.isSatisfiesExpression(node) ||
    ts.isNonNullExpression(node)
  ) {
    node = node.expression;
  }

  return node;
}

function isInlineFunction(
  node: Node,
): node is ArrowFunction | FunctionExpression {
  return ts.isArrowFunction(node) || ts.isFunctionExpression(node);
}

// `inject(TranslocoService)`, with or without extra options
function isInjectTranslocoService(call: CallExpression) {
  return (
    isNamed(call.expression, 'inject') &&
    hasDescendant(call, (node) => isNamed(node, 'TranslocoService'))
  );
}

// The property or variable an `inject(...)` call initializes, if any.
function resolveInjectTarget(
  call: CallExpression,
): PropertyDeclaration | VariableDeclaration | undefined {
  let node: Node | undefined = call.parent;
  while (node && !ts.isSourceFile(node)) {
    if (ts.isPropertyDeclaration(node) || ts.isVariableDeclaration(node)) {
      return node;
    }
    node = node.parent;
  }

  return undefined;
}

// `@Component({ template: \`...\` })`; substitution templates are skipped as
// their content cannot be resolved statically.
function resolveInlineTemplates(
  decorator: Decorator,
): NoSubstitutionTemplateLiteral[] {
  const call = decorator.expression;
  if (!ts.isCallExpression(call) || !isComponentDecorator(call)) return [];

  const templates: NoSubstitutionTemplateLiteral[] = [];
  for (const arg of call.arguments) {
    if (!ts.isObjectLiteralExpression(arg)) continue;
    for (const prop of arg.properties) {
      if (
        ts.isPropertyAssignment(prop) &&
        isNamed(prop.name, 'template') &&
        ts.isNoSubstitutionTemplateLiteral(prop.initializer)
      ) {
        templates.push(prop.initializer);
      }
    }
  }

  return templates;
}

function isComponentDecorator(call: CallExpression) {
  const callee = call.expression;

  return (
    isNamed(callee, 'Component') ||
    (ts.isPropertyAccessExpression(callee) && isNamed(callee.name, 'Component'))
  );
}
