import { fakeAsync } from '@angular/core/testing';

import { createService, mockLangs, runLoader } from '../mocks';
import { TranslocoService } from '../../transloco.service';

import { loadLang } from './service-spec-utils';

describe('showTranslationKeys', () => {
  let service: TranslocoService;

  beforeEach(() => (service = createService()));

  it(`GIVEN a TranslocoService instance
      WHEN reading showTranslationKeys before it was set
      THEN should be false`, () => {
    expect(service.showTranslationKeys()).toBe(false);
  });

  it(`GIVEN a TranslocoService instance
      WHEN calling setShowTranslationKeys
      THEN should update the signal and return the service for chaining`, () => {
    expect(service.setShowTranslationKeys(true)).toBe(service);
    expect(service.showTranslationKeys()).toBe(true);
    expect(service.setShowTranslationKeys(false)).toBe(service);
    expect(service.showTranslationKeys()).toBe(false);
  });

  it(`GIVEN a TranslocoService with English translations loaded and the keys shown
      WHEN translating various keys (simple, with params, nested paths, arrays)
      THEN should return the keys instead of their values`, fakeAsync(() => {
    loadLang(service);
    service.setShowTranslationKeys(true);
    expect(service.translate('home')).toEqual('home');
    expect(service.translate('alert', { value: 'val' })).toEqual('alert');
    expect(service.translate('a.b.c')).toEqual('a.b.c');
    expect(service.translate('key.is.like.path')).toEqual('key.is.like.path');
    expect(service.translate(['home', 'b'])).toEqual(['home', 'b']);
  }));

  it(`GIVEN a TranslocoService with the keys shown and a spied missing handler
      WHEN translating a key that has no translation
      THEN should return the key without calling the missing handler`, fakeAsync(() => {
    vi.spyOn((service as any).missingHandler, 'handle');
    loadLang(service);
    service.setShowTranslationKeys(true);
    expect(service.translate('kazaz')).toEqual('kazaz');
    expect((service as any).missingHandler.handle).not.toHaveBeenCalled();
  }));

  it(`GIVEN a TranslocoService with a scoped language (lazy-page/en) loaded and the keys shown
      WHEN translating a key with the scope
      THEN should return the key prefixed with the scope`, fakeAsync(() => {
    loadLang(service, 'lazy-page/en');
    service.setShowTranslationKeys(true);
    expect(service.translate('title', {}, 'lazy-page')).toEqual(
      'lazyPage.title',
    );
    expect(service.translate('title', {}, 'lazy-page/en')).toEqual(
      'lazyPage.title',
    );
  }));

  it(`GIVEN a TranslocoService with English translations loaded and the keys shown
      WHEN the keys are hidden again
      THEN should return the translated values`, fakeAsync(() => {
    loadLang(service);
    service.setShowTranslationKeys(true);
    expect(service.translate('home')).toEqual('home');
    service.setShowTranslationKeys(false);
    expect(service.translate('home')).toEqual(mockLangs['en'].home);
  }));

  it(`GIVEN a TranslocoService with English translations loaded and the keys shown
      WHEN calling translateObject with keys that resolve to objects
      THEN should return the objects with the full keys as their values`, fakeAsync(() => {
    loadLang(service);
    service.setShowTranslationKeys(true);
    expect(service.translateObject('a')).toEqual({ b: { c: 'a.b.c' } });
    expect(
      service.translateObject('a.b', { c: { fromList: 'Hello' } }),
    ).toEqual({ c: 'a.b.c' });
    expect(service.translateObject(['a', 'nested'])).toEqual([
      { b: { c: 'a.b.c' } },
      { title: 'nested.title', desc: 'nested.desc' },
    ]);
  }));

  it(`GIVEN a TranslocoService with English translations loaded and the keys shown
      WHEN calling translateObject with a key that resolves to a string
      THEN should return the key`, fakeAsync(() => {
    loadLang(service);
    service.setShowTranslationKeys(true);
    expect(service.translateObject('home')).toEqual('home');
  }));

  it(`GIVEN a TranslocoService with English translations loaded and the keys shown
      WHEN translating a key that resolves to an array
      THEN should return an array of the same length with the key and the index of each item`, fakeAsync(() => {
    loadLang(service);
    service.setShowTranslationKeys(true);
    expect(service.translate('array')).toEqual(['array.0', 'array.1']);
    expect(service.translateObject('array')).toEqual(['array.0', 'array.1']);
  }));

  it(`GIVEN a TranslocoService with a translation object that holds arrays and the keys shown
      WHEN calling translateObject with the key of that object
      THEN should keep the arrays and replace each of their leaves with its full path`, fakeAsync(() => {
    loadLang(service);
    service.setTranslation({
      menu: { items: ['One', 'Two'], steps: [{ title: 'First' }] },
    });
    service.setShowTranslationKeys(true);
    expect(service.translateObject('menu')).toEqual({
      items: ['menu.items.0', 'menu.items.1'],
      steps: [{ title: 'menu.steps.0.title' }],
    });
  }));

  it(`GIVEN a TranslocoService with a subscription to langChanges$
      WHEN calling setShowTranslationKeys with a new value and then with the same value
      THEN should emit the active language only when the value changed`, () => {
    const spy = vi.fn();
    service.langChanges$.subscribe(spy);
    expect(spy).toHaveBeenCalledTimes(1);
    service.setShowTranslationKeys(true);
    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy).toHaveBeenLastCalledWith('en');
    service.setShowTranslationKeys(true);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it(`GIVEN a TranslocoService with an active subscription to a translation key
      WHEN the keys are shown and then hidden
      THEN should emit the key and then the translated value`, fakeAsync(() => {
    const spy = vi.fn();
    service.selectTranslate('home').subscribe(spy);
    runLoader();
    expect(spy).toHaveBeenLastCalledWith('home english');
    service.setShowTranslationKeys(true);
    runLoader();
    expect(spy).toHaveBeenLastCalledWith('home');
    service.setShowTranslationKeys(false);
    runLoader();
    expect(spy).toHaveBeenLastCalledWith('home english');
  }));

  it(`GIVEN a TranslocoService with an active subscription to a translation object
      WHEN the keys are shown
      THEN should emit the object with the full keys as its values`, fakeAsync(() => {
    const spy = vi.fn();
    service.selectTranslateObject('nested').subscribe(spy);
    runLoader();
    expect(spy).toHaveBeenLastCalledWith({
      title: 'Title english',
      desc: 'Desc english',
    });
    service.setShowTranslationKeys(true);
    runLoader();
    expect(spy).toHaveBeenLastCalledWith({
      title: 'nested.title',
      desc: 'nested.desc',
    });
  }));
});
