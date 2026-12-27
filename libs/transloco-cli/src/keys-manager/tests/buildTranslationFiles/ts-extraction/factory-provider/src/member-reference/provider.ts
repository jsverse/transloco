import { InjectionToken } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

const APP_NAME = new InjectionToken<string>('APP_NAME');

class Factories {
  static create(staticMethod: TranslocoService) {
    return staticMethod.translate('member.static-method');
  }

  static build = (staticProperty: TranslocoService) =>
    staticProperty.translate('member.static-property');
}

function shorthand(objectShorthand: TranslocoService) {
  return objectShorthand.translate('member.object-shorthand');
}

const aliasFactory = (objectAlias: TranslocoService) =>
  objectAlias.translate('member.object-alias');

const factories = {
  create(objectMethod: TranslocoService) {
    return objectMethod.translate('member.object-method');
  },
  build: (objectProperty: TranslocoService) =>
    objectProperty.translate('member.object-property'),
  shorthand,
  alias: aliasFactory,
};

// Each parameter has its own name, as the collected names apply file-wide
export const providers = [
  {
    provide: APP_NAME,
    useFactory: Factories.create,
    deps: [TranslocoService],
  },
  {
    provide: APP_NAME,
    useFactory: Factories.build,
    deps: [TranslocoService],
  },
  {
    provide: APP_NAME,
    useFactory: factories.create,
    deps: [TranslocoService],
  },
  {
    provide: APP_NAME,
    useFactory: factories.build,
    deps: [TranslocoService],
  },
  {
    provide: APP_NAME,
    useFactory: factories.shorthand,
    deps: [TranslocoService],
  },
  {
    provide: APP_NAME,
    useFactory: factories.alias,
    deps: [TranslocoService],
  },
];
