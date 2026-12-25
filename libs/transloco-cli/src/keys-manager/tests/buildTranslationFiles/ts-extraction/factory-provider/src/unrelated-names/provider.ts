import { InjectionToken } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

const APP_NAME = new InjectionToken<string>('APP_NAME');

interface Dictionary {
  translate(word: string): string;
}

export const appNameProvider = {
  provide: APP_NAME,
  useFactory: (dictionary: Dictionary, transloco: TranslocoService) =>
    dictionary.translate('other-dependency') +
    transloco.translate('from-factory'),
  deps: ['DICTIONARY', TranslocoService],
};

// Not a factory, so `helper` must not be taken for the service file-wide
export function setLang(helper: TranslocoService) {
  helper.setActiveLang('en');
}

export function lookUp(helper: Dictionary) {
  return helper.translate('unrelated-object');
}

// Shares its name with a static factory, but is an instance method
export class Factories {
  static create(transloco: TranslocoService) {
    return transloco.translate('from-static-factory');
  }

  create(instanceHelper: TranslocoService) {
    instanceHelper.setActiveLang('en');
  }
}

export const staticProvider = {
  provide: APP_NAME,
  useFactory: Factories.create,
  deps: [TranslocoService],
};

export function lookUpInstance(instanceHelper: Dictionary) {
  return instanceHelper.translate('unrelated-instance');
}
