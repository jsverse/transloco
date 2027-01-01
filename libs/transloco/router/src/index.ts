export {
  TranslocoTitleStrategy,
  provideTranslocoTitleStrategy,
} from './title-strategy';
export type { TranslocoTitleStrategyConfig } from './title-strategy';
export {
  TranslocoLocalizedRouter,
  extractLangFromUrl,
  localizeCommands,
  localizeUrl,
  provideTranslocoRouteLocalization,
  translocoLangGuard,
} from './route-localization';
export type {
  LocalizeUrlOptions,
  TranslocoRouteLocalizationConfig,
} from './route-localization';
export { TranslocoRouterLinkDirective } from './transloco-router-link.directive';
export { TranslocoLocalizePipe } from './transloco-localize.pipe';
