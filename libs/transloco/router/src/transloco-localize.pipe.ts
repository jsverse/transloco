import {
  ChangeDetectorRef,
  OnDestroy,
  Pipe,
  PipeTransform,
  inject,
} from '@angular/core';
import { Subscription } from 'rxjs';

import { TranslocoService } from '@jsverse/transloco';

import { TranslocoLocalizedRouter } from './route-localization';

/**
 * Localizes `routerLink` commands to the active language, for templates
 * that prefer keeping the plain `routerLink`:
 *
 * @example
 * <a [routerLink]="['/gallery'] | translocoLocalize">Gallery</a>
 * <!-- href="/en/gallery", updated to "/es/gallery" on language change -->
 *
 * An optional argument localizes to a specific language instead, e.g. a
 * language switcher linking to the same page in each language:
 * `[routerLink]="currentUrl | translocoLocalize: 'es'"`.
 *
 * {@link TranslocoRouterLinkDirective} is the same idea without the pipe;
 * use whichever reads better in the template.
 */
@Pipe({
  name: 'translocoLocalize',
  pure: false,
})
export class TranslocoLocalizePipe implements PipeTransform, OnDestroy {
  private readonly transloco = inject(TranslocoService);
  private readonly localizedRouter = inject(TranslocoLocalizedRouter);
  private readonly cdr = inject(ChangeDetectorRef);

  private subscription: Subscription | null = null;
  private lastKey: string | undefined;
  private lastLang: string | undefined;
  private lastValue: string | any[] | null | undefined;

  transform(
    commands: string | readonly any[] | null | undefined,
    lang?: string,
  ): string | any[] | null | undefined {
    const targetLang = lang ?? this.transloco.getActiveLang();

    // Templates rebuild command arrays on every change-detection pass, so
    // cache on their serialized form rather than their identity.
    const key = JSON.stringify(commands ?? null);
    if (key === this.lastKey && targetLang === this.lastLang) {
      return this.lastValue;
    }

    this.lastKey = key;
    this.lastLang = targetLang;
    this.lastValue = this.localizedRouter.localizeCommands(
      commands,
      targetLang,
    );

    // Re-run when the language changes so links follow a switch without a
    // navigation. An explicit `lang` argument is fixed, so only the
    // active-language form needs the subscription.
    this.subscription?.unsubscribe();
    this.subscription =
      lang === undefined
        ? this.transloco.langChanges$.subscribe(() => this.cdr.markForCheck())
        : null;

    return this.lastValue;
  }

  ngOnDestroy() {
    this.subscription?.unsubscribe();
    this.subscription = null;
  }
}
