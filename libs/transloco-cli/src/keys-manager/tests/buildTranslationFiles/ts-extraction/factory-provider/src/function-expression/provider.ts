import { InjectionToken } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

const APP_NAME = new InjectionToken<string>('APP_NAME');

export const appNameProvider = {
  provide: APP_NAME,
  useFactory: function (transloco: TranslocoService) {
    return transloco.translate('function-expression');
  },
  deps: [TranslocoService],
};
