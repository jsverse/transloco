import { InjectionToken } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

const APP_NAME = new InjectionToken<string>('APP_NAME');

type Factory = (transloco: TranslocoService) => string;

// Never used as a factory: every `useFactory` below refers to a closer binding
export function create(outer: TranslocoService) {
  return outer.translate('shadowed.function');
}

export const useFactory = (outerShorthand: TranslocoService) =>
  outerShorthand.translate('shadowed.shorthand');

export const factories = {
  create: (outerMember: TranslocoService) =>
    outerMember.translate('shadowed.member'),
};

export function fromParameter(create: Factory) {
  return { provide: APP_NAME, useFactory: create };
}

export function fromDestructuredParameter({
  useFactory,
}: {
  useFactory: Factory;
}) {
  return { provide: APP_NAME, useFactory };
}

export function fromOwnerParameter(factories: { create: Factory }) {
  return { provide: APP_NAME, useFactory: factories.create };
}

export function fromVariable(registry: Factory[]) {
  const create = registry[0];

  return { provide: APP_NAME, useFactory: create };
}

export function fromSwitchClause(registry: Factory[], kind: number) {
  switch (kind) {
    case 0:
      const create = registry[0];

      return { provide: APP_NAME, useFactory: create };
    default:
      return { provide: APP_NAME, useFactory: create };
  }
}

export function fromClosestFunction() {
  const create = (closest: TranslocoService) =>
    closest.translate('shadowed.closest');

  return { provide: APP_NAME, useFactory: create };
}
