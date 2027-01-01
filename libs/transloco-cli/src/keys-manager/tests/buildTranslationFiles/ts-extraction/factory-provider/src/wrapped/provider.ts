import { InjectionToken } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

const APP_NAME = new InjectionToken<string>('APP_NAME');

type Factory = (transloco: TranslocoService) => string;

const appNameFactory = ((variable: TranslocoService) =>
  variable.translate('wrapped.variable')) as Factory;

// Each parameter has its own name, as the collected names apply file-wide
export const providers = [
  {
    provide: APP_NAME,
    // prettier-ignore
    useFactory: ((parentheses: TranslocoService) =>
      parentheses.translate('wrapped.parentheses')),
    deps: [TranslocoService],
  },
  {
    provide: APP_NAME,
    useFactory: ((asserted: TranslocoService) =>
      asserted.translate('wrapped.as')) as Factory,
    deps: [TranslocoService],
  },
  {
    provide: APP_NAME,
    useFactory: ((satisfied: TranslocoService) =>
      satisfied.translate('wrapped.satisfies')) satisfies Factory,
    deps: [TranslocoService],
  },
  {
    provide: APP_NAME,
    useFactory: appNameFactory as Factory,
    deps: [TranslocoService],
  },
];
