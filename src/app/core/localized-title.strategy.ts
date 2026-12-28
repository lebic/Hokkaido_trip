import { effect, inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslationService } from '../services/translation.service';
import type { UiTranslations } from '../services/ui-translations';

type TitleKey = keyof UiTranslations['titles'];

/**
 * Titre d'onglet dans la langue choisie : le `title` d'une route est une clé
 * (`home`, `voyages`, `stage`, `preparatifs`), traduite ici, et mise à jour
 * aussi quand on change de langue sans changer de page.
 */
@Injectable({ providedIn: 'root' })
export class LocalizedTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly translation = inject(TranslationService);
  private key: TitleKey = 'home';

  constructor() {
    super();
    effect(() => this.apply(this.translation.t().titles));
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const key = this.buildTitle(snapshot);
    this.key = key && key in this.translation.t().titles ? (key as TitleKey) : 'home';
    this.apply(this.translation.t().titles);
  }

  private apply(titles: Record<TitleKey, string>): void {
    this.title.setTitle(titles[this.key]);
  }
}
