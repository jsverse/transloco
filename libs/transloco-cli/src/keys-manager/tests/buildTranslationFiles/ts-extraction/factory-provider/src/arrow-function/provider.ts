import { InjectionToken } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

const APP_NAME = new InjectionToken<string>('APP_NAME');

export const appNameProvider = {
  provide: APP_NAME,
  useFactory: (transloco: TranslocoService) =>
    transloco.translate('arrow.translate'),
  deps: [TranslocoService],
};

export const appName$Provider = {
  provide: APP_NAME,
  useFactory: (prefix: string, service: TranslocoService) => () =>
    service.selectTranslate('arrow.select-translate'),
  deps: ['PREFIX', TranslocoService],
};
