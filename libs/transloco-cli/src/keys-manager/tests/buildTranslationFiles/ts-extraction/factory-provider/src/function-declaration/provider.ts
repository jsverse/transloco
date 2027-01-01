import { InjectionToken } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

const APP_NAME = new InjectionToken<string>('APP_NAME');

export const appNameProvider = {
  provide: APP_NAME,
  useFactory: appNameFactory,
  deps: [TranslocoService],
};

export function appNameFactory(transloco: TranslocoService) {
  return transloco.translate('function-declaration');
}
