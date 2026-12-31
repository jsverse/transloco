import {
  AST,
  BindingPipe,
  ParenthesizedExpression,
  tmplAstVisitAll,
} from '@angular/compiler';
import {
  AstPipeCollector,
  isBindingPipe,
  isConditionalExpression,
  isLiteralMap,
  TmplPipeCollector,
} from '@jsverse/angular-utils';

import { ExtractorConfig, OrArray } from '../../types';
import { addKey } from '../add-key';
import { resolveAliasAndKey } from '../utils/resolvers.utils';
import { notNil } from '../../utils/validators.utils';
import { coerceArray } from '../../utils/collection.utils';

import { TemplateExtractorConfig } from './types';
import {
  parseTemplate,
  resolveStaticKey,
  resolveKeysFromLiteralMap,
} from './utils';

export function pipeExtractor(config: TemplateExtractorConfig) {
  const parsedTemplate = parseTemplate(config);
  const tmplVisitor = new TmplPipeCollector('transloco');
  tmplAstVisitAll(tmplVisitor, parsedTemplate.nodes);
  const astVisitor = new AstPipeCollector();
  astVisitor.visitAll([...tmplVisitor.astTrees], {});
  const keysWithParams = astVisitor.pipes
    .get('transloco')
    ?.map((p) => resolveKeyAndParam(p.node))
    .flat()
    .filter(notNil);
  if (keysWithParams) {
    addKeysFromAst(keysWithParams, config);
  }
}

interface KeyWithParam {
  key: string;
  paramsNode: AST;
}

function resolveKeys(ast: OrArray<AST>): string[] {
  return coerceArray(ast)
    .flatMap((expression) => {
      if (isConditionalExpression(expression)) {
        return resolveKeys([expression.trueExp, expression.falseExp]);
      } else if (expression instanceof ParenthesizedExpression) {
        return resolveKeys(expression.expression);
      }
      return resolveStaticKey(expression);
    })
    .filter(notNil);
}

function resolveKeyAndParam(
  pipe: BindingPipe,
  paramsNode?: AST,
): KeyWithParam | KeyWithParam[] | null {
  const resolvedParams: AST = paramsNode ?? pipe.args[0];
  if (isBindingPipe(pipe.exp)) {
    let nestedPipe = pipe;
    while (isBindingPipe(nestedPipe.exp)) {
      nestedPipe = nestedPipe.exp;
    }

    return resolveKeyAndParam(nestedPipe, resolvedParams);
  } else {
    const keys = resolveKeys(pipe.exp);
    if (keys.length >= 1) {
      return keys.map((key) => ({
        key,
        paramsNode: resolvedParams,
      }));
    }
  }

  return null;
}

function addKeysFromAst(keys: KeyWithParam[], config: ExtractorConfig): void {
  for (const { key: rawKey, paramsNode } of keys) {
    const [key, scopeAlias] = resolveAliasAndKey(rawKey, config.scopes);
    const params = isLiteralMap(paramsNode)
      ? resolveKeysFromLiteralMap(paramsNode)
      : [];
    addKey({
      ...config,
      keyWithoutScope: key,
      scopeAlias,
      params,
    });
  }
}
