import { Component, computed, effect, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { NavLinkComponent } from './ui/nav-link/nav-link.component';
import { LangPickerComponent } from './ui/lang-picker/lang-picker.component';
import { TravelService } from './services/travel.service';
import { TranslationService } from './services/translation.service';
import { ThemeService } from './core/theme.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, NavLinkComponent, LangPickerComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly travelService = inject(TravelService);
  protected readonly translationService = inject(TranslationService);
  // Instancié pour activer l'application du thème par destination.
  private readonly themeService = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly doc = inject(DOCUMENT);

  constructor() {
    // La langue du document suit la langue choisie (lecteurs d'écran, césure, traduction auto).
    effect(() => {
      this.doc.documentElement.lang = this.translationService.locale();
    });
  }

  /** L'onglet « Étapes » rouvre la dernière étape consultée du voyage. */
  protected readonly stageLink = computed(() => `/stage/${this.travelService.lastStageIndex()}`);

  /** Sur une page d'étape, l'onglet « Étapes » reste allumé. */
  protected readonly onStage = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects.startsWith('/stage')),
    ),
    { initialValue: false },
  );
}
