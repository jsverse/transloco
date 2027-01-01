import { InjectionToken } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

const APP_NAME = new InjectionToken<string>('APP_NAME');

const appNameFactory = (transloco: TranslocoService) =>
  transloco.translate('function-variable');

export const appNameProvider = {
  provide: APP_NAME,
  useFactory: appNameFactory,
  deps: [TranslocoService],
};
