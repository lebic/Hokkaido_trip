import { Component, inject, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TravelService } from '../../services/travel.service';
import { TranslationService } from '../../services/translation.service';
import { RevealDirective } from '../../ui/reveal/reveal.directive';
import { MagneticDirective } from '../../ui/magnetic/magnetic.directive';
import { TiltDirective } from '../../ui/tilt/tilt.directive';
import { localIsoDate } from '../../core/trip-status';

type TravelFilter = 'upcoming' | 'done' | 'all';

@Component({
  selector: 'app-travels',
  standalone: true,
  imports: [RevealDirective, MagneticDirective, TiltDirective],
  templateUrl: './travels.component.html',
})
export class TravelsComponent {
  private readonly router = inject(Router);
  protected readonly travelService = inject(TravelService);
  protected readonly translationService = inject(TranslationService);
  /** Date du jour (AAAA-MM-JJ, heure locale) pour séparer voyages terminés / à venir. */
  private readonly today = localIsoDate(new Date());

  private readonly allTravels = computed(() =>
    this.travelService
      .localizedTravels()
      .map((t, i) => ({ ...t, no: i + 1, done: t.endDate < this.today })),
  );

  protected readonly counts = computed(() => {
    const all = this.allTravels();
    const done = all.filter((t) => t.done).length;
    return { all: all.length, done, upcoming: all.length - done };
  });

  protected readonly filters: TravelFilter[] = ['upcoming', 'done', 'all'];

  /** Par défaut : les voyages à venir (ou tous s'il n'y en a aucun). */
  protected readonly filter = signal<TravelFilter>(
    this.counts().upcoming > 0 ? 'upcoming' : 'all',
  );

  protected readonly travels = computed(() => {
    const filter = this.filter();
    const all = this.allTravels();
    if (filter === 'all') return all;
    return all.filter((t) => t.done === (filter === 'done'));
  });

  /** Mots du titre, animés un à un. */
  protected readonly titleWords = computed(() =>
    this.translationService.t().travels.title.split(/\s+/),
  );

  protected pad(value: number): string {
    return String(value).padStart(2, '0');
  }

  protected filterLabel(filter: TravelFilter): string {
    const t = this.translationService.t().travels;
    return filter === 'upcoming' ? t.filterUpcoming : filter === 'done' ? t.filterDone : t.filterAll;
  }

  protected selectTravel(id: string): void {
    this.travelService.select(id);
    void this.router.navigate(['/accueil']);
  }
}
