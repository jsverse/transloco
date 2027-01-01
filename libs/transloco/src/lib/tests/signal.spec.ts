import {
  Component,
  inject,
  Injector,
  OnInit,
  Signal,
  signal,
  Type,
} from '@angular/core';
import { fakeAsync, TestBed } from '@angular/core/testing';
import { createComponentFactory, Spectator } from '@ngneat/spectator/vitest';

import { Translation } from '../transloco.types';
import { TranslocoModule } from '../transloco.module';
import { TranslocoTestingModule } from '../transloco-testing.module';
import { translateSignal, translateObjectSignal } from '../transloco.signal';
import { provideTranslocoScope } from '../transloco.providers';
import { TranslocoService } from '../transloco.service';

import { providersMock, runLoader } from './mocks';

@Component({
  imports: [TranslocoModule],
  template: `
    <div id="text">{{ translatedText() }}</div>
    <div id="textObject">{{ translatedObject().title }}</div>
    <div id="dynamicKey">{{ translatedDynamicKey() }}</div>
    <div id="dynamicParam">{{ translatedDynamicParam() }}</div>
    <div id="outsideInjectionContextText">
      {{ outsideInjectionContextTranslatedText() }}
    </div>
    @if (outsideInjectionContextTranslatedObject(); as object) {
      <div id="outsideInjectionContextObject">
        {{ object.title }}
      </div>
    }
  `,
})
class TestComponent implements OnInit {
  private readonly injector = inject(Injector);
  translatedText = translateSignal('home');
  translatedObject = translateObjectSignal('nested');

  dynamicKey = signal('home');
  dynamicParam = signal('Signal');

  translatedDynamicKey = translateSignal(this.dynamicKey);
  translatedDynamicParam = translateSignal('alert', {
    value: this.dynamicParam,
  });

  translatedObjectDynamicKey = translateObjectSignal(this.dynamicKey);
  translatedObjectDynamicParam = translateObjectSignal(
    this.dynamicKey,
    this.dynamicParam,
  );

  outsideInjectionContextTranslatedText: Signal<string> = signal('UNDEFINED');
  outsideInjectionContextTranslatedObject: Signal<Translation | undefined> =
    signal(undefined);

  ngOnInit(): void {
    this.outsideInjectionContextTranslatedText = translateSignal(
      'home',
      undefined,
      undefined,
      this.injector,
    );
    this.outsideInjectionContextTranslatedObject = translateObjectSignal(
      'nested',
      undefined,
      undefined,
      this.injector,
    );
  }

  setOutsideInjectionContextTranslatedTextWithoutInjector(): void {
    this.outsideInjectionContextTranslatedText = translateSignal('home');
  }

  setOutsideInjectionContextTranslatedObjectWithoutInjector(): void {
    this.outsideInjectionContextTranslatedObject =
      translateObjectSignal('nested');
  }

  changeKey(key: string) {
    this.dynamicKey.set(key);
  }

  changeParam(param: any) {
    this.dynamicParam.set(param);
  }
}

describe('translateSignal in component', () => {
  let spectator: Spectator<TestComponent>;
  const createComponent = createComponentFactory({
    component: TestComponent,
    imports: [TranslocoModule],
    providers: providersMock,
  });

  it(`GIVEN translateSignal with static key
      WHEN translations are loaded
      THEN should display translated text`, fakeAsync(() => {
    spectator = createComponent();
    runLoader();
    spectator.detectChanges();
    expect(spectator.query('#text')).toHaveText('home english');
  }));

  it(`GIVEN translateSignal with static key outside of an injection context
      WHEN translations are loaded with injector
      THEN should display translated text`, fakeAsync(() => {
    spectator = createComponent();
    runLoader();
    spectator.detectChanges();
    expect(spectator.query('#outsideInjectionContextText')).toHaveText(
      'home english',
    );
  }));

  it(`GIVEN translateSignal with static key outside of an injection context
      WHEN translations are loaded without injector
      THEN should throw error`, fakeAsync(() => {
    spectator = createComponent();
    runLoader();
    spectator.detectChanges();
    expect(() =>
      spectator.component.setOutsideInjectionContextTranslatedTextWithoutInjector(),
    ).toThrow();
  }));

  it(`GIVEN translateSignal with dynamic key
      WHEN key changes
      THEN should update translated text`, fakeAsync(() => {
    spectator = createComponent();
    runLoader();
    spectator.detectChanges();
    spectator.component.changeKey('fromList');
    spectator.detectChanges();
    expect(spectator.query('#dynamicKey')).toHaveText('from list');
  }));

  it(`GIVEN translateSignal with dynamic params
      WHEN params change
      THEN should update translation with new params`, fakeAsync(() => {
    spectator = createComponent();
    runLoader();
    spectator.detectChanges();
    spectator.component.changeParam('Signal Changed');
    spectator.detectChanges();
    expect(spectator.query('#dynamicParam')).toHaveText(
      'alert Signal Changed english',
    );
  }));
});

describe('translateObjectSignal in component', () => {
  let spectator: Spectator<TestComponent>;
  const createComponent = createComponentFactory({
    component: TestComponent,
    imports: [TranslocoModule],
    providers: providersMock,
  });

  it(`GIVEN translateObjectSignal with static key
      WHEN translations are loaded
      THEN should return translation object`, fakeAsync(() => {
    spectator = createComponent();
    runLoader();
    spectator.detectChanges();
    expect(spectator.query('#textObject')).toHaveText('Title english');
  }));

  it(`GIVEN translateObjectSignal with static key outside of an injection context
      WHEN translations are loaded with injector
      THEN should return translation object`, fakeAsync(() => {
    spectator = createComponent();
    runLoader();
    spectator.detectChanges();
    expect(spectator.query('#outsideInjectionContextObject')).toHaveText(
      'Title english',
    );
  }));

  it(`GIVEN translateObjectSignal with static key outside of an injection context
      WHEN translations are loaded without injector
      THEN should throw error`, fakeAsync(() => {
    spectator = createComponent();
    runLoader();
    spectator.detectChanges();
    expect(() =>
      spectator.component.setOutsideInjectionContextTranslatedObjectWithoutInjector(),
    ).toThrow();
  }));

  it(`GIVEN translateObjectSignal with dynamic key
      WHEN key changes
      THEN should return updated translation object`, fakeAsync(() => {
    spectator = createComponent();
    runLoader();
    spectator.detectChanges();
    spectator.component.changeKey('key.is.like');
    spectator.detectChanges();
    expect(spectator.component.translatedObjectDynamicKey()).toEqual({
      path: 'key is like path',
    });
  }));

  it(`GIVEN translateObjectSignal with dynamic params
      WHEN key and params change
      THEN should return translation object with interpolated params`, fakeAsync(() => {
    spectator = createComponent();
    runLoader();
    spectator.detectChanges();
    spectator.component.changeKey('a.b');
    spectator.component.changeParam({ c: { fromList: 'Signal Changed' } });
    spectator.detectChanges();
    console.log(spectator.component.translatedObjectDynamicParam());
    expect(spectator.component.translatedObjectDynamicParam()).toEqual({
      c: 'a.b.c Signal Changed english',
    });
  }));
});

describe('Synchronous translateSignal', () => {
  @Component({
    imports: [TranslocoModule],
    template: ` <div id="text">{{ translatedText() }}</div> `,
  })
  class TestComponentStatic {
    translatedText = translateSignal('home');
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        TestComponentStatic,
        TranslocoTestingModule.forRoot({
          translocoConfig: {
            availableLangs: ['en'],
            defaultLang: 'en',
          },
          langs: {
            en: {
              home: 'TranslatedHome',
            },
          },
        }),
      ],
    }).compileComponents();
  });

  it(`GIVEN translateSignal with static key
      WHEN translations are already loaded
      THEN should syncronously render the translated text`, () => {
    const fixture = TestBed.createComponent(TestComponentStatic);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('#text')?.textContent).toContain(
      'TranslatedHome',
    );
  });
});

describe('translateSignal with a scope alias', () => {
  const scopeWithAlias = provideTranslocoScope({
    scope: 'lazy-page',
    alias: 'myAlias',
  });

  @Component({
    template: `<div id="text">{{ title() }}</div>`,
    providers: [scopeWithAlias],
  })
  class SignalComponent {
    title = translateSignal('title');
  }

  @Component({
    template: `<div id="object">{{ obj().a?.b }}</div>`,
    providers: [scopeWithAlias],
  })
  class ObjectSignalComponent {
    obj = translateObjectSignal('obj');
  }

  @Component({
    imports: [TranslocoModule],
    template: `<div id="pipe">{{ 'myAlias.title' | transloco }}</div>`,
    providers: [scopeWithAlias],
  })
  class PipeComponent {}

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [providersMock] });
  });

  function render(component: Type<unknown>): HTMLElement {
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    runLoader();
    fixture.detectChanges();

    return fixture.nativeElement;
  }

  it(`GIVEN a scope with an alias that translateSignal loaded first
      WHEN another component uses the alias in the pipe
      THEN should display the translation in both`, fakeAsync(() => {
    expect(render(SignalComponent).textContent).toBe('Admin Lazy english');
    expect(render(PipeComponent).textContent).toBe('Admin Lazy english');
  }));

  it(`GIVEN a scope with an alias that translateObjectSignal loaded first
      WHEN another component uses the alias in the pipe
      THEN should display the translation in both`, fakeAsync(() => {
    expect(render(ObjectSignalComponent).textContent).toBe('a.b english');
    expect(render(PipeComponent).textContent).toBe('Admin Lazy english');
  }));

  it(`GIVEN a scope with an alias that the pipe loaded first
      WHEN another component uses translateSignal
      THEN should display the translation in both`, fakeAsync(() => {
    expect(render(PipeComponent).textContent).toBe('Admin Lazy english');
    expect(render(SignalComponent).textContent).toBe('Admin Lazy english');
  }));

  it(`GIVEN a scope that was loaded without its alias
      WHEN components use the alias in translateSignal and in the pipe
      THEN should display the translation in both`, fakeAsync(() => {
    TestBed.inject(TranslocoService).load('lazy-page/en').subscribe();
    runLoader();

    expect(render(SignalComponent).textContent).toBe('Admin Lazy english');
    expect(render(PipeComponent).textContent).toBe('Admin Lazy english');
    expect(render(SignalComponent).textContent).toBe('Admin Lazy english');
  }));

  it(`GIVEN a scope with an alias that translateSignal loaded first
      WHEN another component uses the scope without the alias in the pipe
      THEN should display the translation in both`, fakeAsync(() => {
    @Component({
      imports: [TranslocoModule],
      template: `{{ 'lazyPage.title' | transloco }}`,
      providers: [provideTranslocoScope('lazy-page')],
    })
    class PipeWithoutAliasComponent {}

    expect(render(SignalComponent).textContent).toBe('Admin Lazy english');
    expect(render(PipeWithoutAliasComponent).textContent).toBe(
      'Admin Lazy english',
    );
  }));

  it(`GIVEN a scope that is already loaded
      WHEN a component provides the scope with an empty alias
      THEN should not add its translations without a prefix`, fakeAsync(() => {
    @Component({
      imports: [TranslocoModule],
      template: `{{ 'lazyPage.title' | transloco }}`,
      providers: [provideTranslocoScope({ scope: 'lazy-page', alias: '' })],
    })
    class EmptyAliasComponent {}

    const service = TestBed.inject(TranslocoService);
    service.load('lazy-page/en').subscribe();
    runLoader();

    expect(render(EmptyAliasComponent).textContent).toBe('Admin Lazy english');
    expect(service.getTranslation('en')).not.toHaveProperty('title');
  }));
});
