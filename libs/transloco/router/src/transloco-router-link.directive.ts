import { Directive, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoService } from '@jsverse/transloco';

import { TranslocoLocalizedRouter } from './route-localization';

/**
 * A `routerLink` that carries the active language prefix, so templates
 * never have to inject the current language just to build a link:
 *
 * @example
 * <!-- instead of [routerLink]="['/', currentLang, 'gallery']" -->
 * <a [translocoRouterLink]="['/gallery']">{{ 'common.gallery' | transloco }}</a>
 * <!-- renders href="/en/gallery", and href="/es/gallery" after switching -->
 *
 * It composes the real `RouterLink` as a host directive, so every
 * `RouterLink` input (`queryParams`, `fragment`, `queryParamsHandling`,
 * `preserveFragment`, `skipLocationChange`, `replaceUrl`, `state`,
 * `info`, `relativeTo`, `target`) and `routerLinkActive` keep working as
 * usual; only the commands are localized, and they are re-localized
 * whenever the active language changes. Absolute commands get the prefix
 * (an existing one is replaced), relative commands and `null` pass
 * through unchanged - see {@link localizeCommands}.
 */
@Directive({
  selector: 'a[translocoRouterLink], area[translocoRouterLink]',
  hostDirectives: [
    {
      directive: RouterLink,
      inputs: [
        'target',
        'queryParams',
        'fragment',
        'queryParamsHandling',
        'state',
        'info',
        'relativeTo',
        'preserveFragment',
        'skipLocationChange',
        'replaceUrl',
      ],
    },
  ],
})
export class TranslocoRouterLinkDirective {
  readonly translocoRouterLink = input<
    string | readonly any[] | null | undefined
  >(undefined);

  private readonly link = inject(RouterLink);
  private readonly transloco = inject(TranslocoService);
  private readonly localizedRouter = inject(TranslocoLocalizedRouter);

  constructor() {
    effect(() => {
      const commands = this.translocoRouterLink();
      const lang = this.transloco.activeLang();

      this.link.routerLink = this.localizedRouter.localizeCommands(
        commands,
        lang,
      );
      // RouterLink only recomputes its href in ngOnChanges, which Angular
      // calls for template-bound inputs - not for the programmatic
      // assignment above - so notify it ourselves.
      this.link.ngOnChanges();
    });
  }
}
