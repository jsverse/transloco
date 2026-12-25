import { InjectionToken } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

const APP_NAME = new InjectionToken<string>('APP_NAME');

export function provideAppName() {
  const useFactory = (transloco: TranslocoService) =>
    transloco.translate('shorthand');

  return { provide: APP_NAME, useFactory, deps: [TranslocoService] };
}
