import type {
  CallExpression,
  Node,
  ObjectLiteralExpression,
  StringLiteral,
  NoSubstitutionTemplateLiteral,
} from 'typescript';
import { flatten } from 'flat';

import ts from '../../utils/typescript';
import { notNil } from '../../utils/validators.utils';

import { TSExtractorResult } from './types';

/**
 * Resolve the keys of a `translate`-like call from its
 * `(key | key[], params?, lang?)` arguments.
 */
export function buildKeysFromCall(call: CallExpression): TSExtractorResult {
  const [keyNode, paramsNode, langNode] = call.arguments;
  const lang = isStringNode(langNode) ? langNode.text : '';
  const params: string[] =
    paramsNode && ts.isObjectLiteralExpression(paramsNode)
      ? resolveParams(paramsNode)
      : [];

  const keyNodes =
    keyNode && ts.isArrayLiteralExpression(keyNode)
      ? [...keyNode.elements]
      : [keyNode];

  return keyNodes
    .map(resolveKey)
    .filter(notNil)
    .map((key) => ({ key, lang, params }));
}

/**
 * Resolves a string literal, or string literals joined with `+`. Any other
 * operand makes the key dynamic, so nothing is resolved.
 */
function resolveKey(node: Node | undefined): string | undefined {
  if (isStringNode(node)) return node.text;
  if (!node) return undefined;

  if (ts.isParenthesizedExpression(node)) return resolveKey(node.expression);

  if (
    ts.isBinaryExpression(node) &&
    node.operatorToken.kind === ts.SyntaxKind.PlusToken
  ) {
    const left = resolveKey(node.left);
    const right = resolveKey(node.right);

    return left === undefined || right === undefined ? undefined : left + right;
  }

  return undefined;
}

function isStringNode(
  node: Node | undefined,
): node is StringLiteral | NoSubstitutionTemplateLiteral {
  return (
    !!node &&
    (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
  );
}

function resolveParams(params: ObjectLiteralExpression): string[] {
  return Object.keys(flatten(traverseParams(params)));
}

function traverseParams(params: ObjectLiteralExpression): Record<string, any> {
  const properties: Record<string, any> = {};

  for (const property of params.properties) {
    if (!ts.isPropertyAssignment(property)) continue;

    const key = property.name.getText().replace(/['"]/g, '');
    const initializer = property.initializer;

    properties[key] = ts.isObjectLiteralExpression(initializer)
      ? traverseParams(initializer)
      : initializer.getText();
  }

  return properties;
}
