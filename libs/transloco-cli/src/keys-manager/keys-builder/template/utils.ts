import {
  AST,
  Binary,
  Call,
  Interpolation,
  LiteralMap,
  ParenthesizedExpression,
  parseTemplate as ngParseTemplate,
  ParseTemplateOptions,
  PropertyRead,
  TmplAstBoundAttribute,
  TmplAstBoundText,
  TmplAstDeferredBlock,
  TmplAstDeferredBlockError,
  TmplAstDeferredBlockLoading,
  TmplAstDeferredBlockPlaceholder,
  TmplAstElement,
  TmplAstForLoopBlock,
  TmplAstForLoopBlockEmpty,
  TmplAstIfBlock,
  TmplAstIfBlockBranch,
  TmplAstLetDeclaration,
  TmplAstNode,
  TmplAstSwitchBlock,
  TmplAstTemplate,
  TmplAstTextAttribute,
} from '@angular/compiler';
import { isLiteralExpression, isLiteralMap } from '@jsverse/angular-utils';

import { readFile } from '../../utils/file.utils';

import { TemplateExtractorConfig } from './types';
import {
  isLiteralMapPropertyKey,
  isSwitchCaseChildrenOwner,
  isTmplAstBoundaryBlock,
  isTmplAstBoundaryErrorBlock,
  resolveSwitchBlockChildren,
  SwitchCaseChildrenOwner,
  TmplAstBoundaryBlock,
  TmplAstBoundaryErrorBlock,
} from './compiler-compat';

export function isTemplate(node: unknown): node is TmplAstTemplate {
  return node instanceof TmplAstTemplate;
}

export function isElement(node: unknown): node is TmplAstElement {
  return node instanceof TmplAstElement;
}

export function isBoundText(node: unknown): node is TmplAstBoundText {
  return node instanceof TmplAstBoundText;
}

export function isBoundAttribute(node: unknown): node is TmplAstBoundAttribute {
  return node instanceof TmplAstBoundAttribute;
}

export function isLetDeclaration(node: unknown): node is TmplAstLetDeclaration {
  return node instanceof TmplAstLetDeclaration;
}

export function isTextAttribute(node: unknown): node is TmplAstTextAttribute {
  return node instanceof TmplAstTextAttribute;
}

export function isInterpolation(ast: unknown): ast is Interpolation {
  return ast instanceof Interpolation;
}

export function isCall(ast: unknown): ast is Call {
  return ast instanceof Call;
}

export function isPropertyRead(ast: unknown): ast is PropertyRead {
  return ast instanceof PropertyRead;
}

export function isNgTemplateTag(node: TmplAstTemplate) {
  return node.tagName === 'ng-template';
}

export function parseTemplate(
  config: TemplateExtractorConfig,
  options?: ParseTemplateOptions,
) {
  if (config.parsedTemplate) {
    return config.parsedTemplate;
  }

  const { file, content } = config;
  const resolvedContent = content || readFile(file);

  return ngParseTemplate(resolvedContent, file, options);
}

type GuardedType<T> = T extends (x: any) => x is infer U ? U : never;

export function isSupportedNode<Predicates extends any[]>(
  node: unknown,
  predicates: Predicates,
): node is GuardedType<Predicates[number]> {
  return predicates.some((predicate) => predicate(node));
}

type BlockNode =
  | TmplAstDeferredBlockError
  | TmplAstDeferredBlockLoading
  | TmplAstDeferredBlockPlaceholder
  | TmplAstForLoopBlockEmpty
  | TmplAstIfBlockBranch
  | SwitchCaseChildrenOwner
  | TmplAstBoundaryErrorBlock
  | TmplAstForLoopBlock
  | TmplAstDeferredBlock
  | TmplAstIfBlock
  | TmplAstSwitchBlock
  | TmplAstBoundaryBlock;

export function isBlockWithChildren(
  node: unknown,
): node is { children: TmplAstNode[] } {
  return (
    node instanceof TmplAstDeferredBlockError ||
    node instanceof TmplAstDeferredBlockLoading ||
    node instanceof TmplAstDeferredBlockPlaceholder ||
    node instanceof TmplAstForLoopBlockEmpty ||
    node instanceof TmplAstIfBlockBranch ||
    isSwitchCaseChildrenOwner(node) ||
    isTmplAstBoundaryErrorBlock(node)
  );
}

export function isTmplAstForLoopBlock(
  node: unknown,
): node is TmplAstForLoopBlock {
  return node instanceof TmplAstForLoopBlock;
}

export function isTmplAstDeferredBlock(
  node: unknown,
): node is TmplAstDeferredBlock {
  return node instanceof TmplAstDeferredBlock;
}

export function isTmplAstIfBlock(node: unknown): node is TmplAstIfBlock {
  return node instanceof TmplAstIfBlock;
}

export function isTmplAstSwitchBlock(
  node: unknown,
): node is TmplAstSwitchBlock {
  return node instanceof TmplAstSwitchBlock;
}

export function isBlockNode(node: TmplAstNode): node is BlockNode {
  return (
    isTmplAstIfBlock(node) ||
    isTmplAstForLoopBlock(node) ||
    isTmplAstDeferredBlock(node) ||
    isTmplAstSwitchBlock(node) ||
    isTmplAstBoundaryBlock(node) ||
    isBlockWithChildren(node)
  );
}

export function resolveBlockChildNodes(node: BlockNode): TmplAstNode[] {
  if (isTmplAstIfBlock(node)) {
    return node.branches;
  }

  if (isTmplAstForLoopBlock(node)) {
    return node.empty ? [...node.children, node.empty] : node.children;
  }

  if (isTmplAstDeferredBlock(node)) {
    return [
      ...node.children,
      ...([node.loading, node.error, node.placeholder].filter(
        Boolean,
      ) as TmplAstNode[]),
    ];
  }

  if (isTmplAstSwitchBlock(node)) {
    return resolveSwitchBlockChildren(node);
  }

  if (isTmplAstBoundaryBlock(node)) {
    return [...node.children, ...node.errorBlocks];
  }

  return node.children;
}

/**
 * Resolves a string literal, or string literals joined with `+`. Any other
 * operand makes the key dynamic, so nothing is resolved.
 */
export function resolveStaticKey(ast: AST | undefined): string | undefined {
  if (ast instanceof ParenthesizedExpression) {
    return resolveStaticKey(ast.expression);
  }

  if (isLiteralExpression(ast)) {
    return typeof ast.value === 'string' ? ast.value : undefined;
  }

  if (ast instanceof Binary && ast.operation === '+') {
    const left = resolveStaticKey(ast.left);
    const right = resolveStaticKey(ast.right);

    return left === undefined || right === undefined ? undefined : left + right;
  }

  return undefined;
}

export function resolveKeysFromLiteralMap(node: LiteralMap): string[] {
  let keys: string[] = [];

  // `keys` and `values` are parallel arrays, and a spread key owns an entry in
  // both - so the walk skips over the keys it cannot name rather than filtering
  // them out, which would shift every later value onto the wrong key and run
  // off the end of the shortened list.
  for (let i = 0; i < node.keys.length; i++) {
    const mapKey = node.keys[i];
    if (!isLiteralMapPropertyKey(mapKey)) continue;

    const { key } = mapKey;
    const value = node.values[i];

    if (isLiteralMap(value)) {
      const prefixedKeys = resolveKeysFromLiteralMap(value).map(
        (k) => `${key}.${k}`,
      );
      keys = keys.concat(prefixedKeys);
    } else {
      keys.push(key);
    }
  }

  return keys;
}
