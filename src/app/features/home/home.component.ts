import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TravelService } from '../../services/travel.service';
import { TranslationService } from '../../services/translation.service';
import { PreparatifsService } from '../../core/preparatifs.service';
import { RevealDirective } from '../../ui/reveal/reveal.directive';
import { MagneticDirective } from '../../ui/magnetic/magnetic.directive';
import { ExpeditionMapComponent } from '../../ui/expedition-map/expedition-map.component';
import { resolveCardImage } from '../../utils/card-images';
import { transportMeta, type Stage } from '../../core/trip-stages';
import { localIsoDate, tripStatus } from '../../core/trip-status';

/**
 * Accueil du voyage actif : où on en est (compte à rebours), ce qu'il reste à
 * réserver, et la liste compacte des étapes. Remplace l'ancienne timeline.
 */
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, RevealDirective, MagneticDirective, ExpeditionMapComponent],
  templateUrl: './home.component.html',
})
export class HomeComponent {
  protected readonly travelService = inject(TravelService);
  protected readonly translationService = inject(TranslationService);
  protected readonly prep = inject(PreparatifsService);

  private readonly today = localIsoDate(new Date());
  private readonly router = inject(Router);

  /** Heure locale affichée sur le tableau des départs. */
  protected readonly clock = signal(clockNow());

  constructor() {
    const timer = setInterval(() => this.clock.set(clockNow()), 15_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected readonly travel = computed(() => this.travelService.currentTravelLocalized());
  protected readonly hero = computed(() => this.travelService.tripHero());
  protected readonly stages = computed(() => this.travelService.stages());

  protected readonly status = computed(() => {
    const t = this.travel();
    return tripStatus(t.startDate, t.endDate, this.today);
  });

  /** Ce qu'il reste à réserver, tous groupes confondus. */
  protected readonly todo = computed(() =>
    this.prep.allItems().filter((i) => !this.prep.isChecked(i.id)),
  );
  /** Rang du voyage dans le carnet (affiché sur l'affiche). */
  protected readonly tripNumber = computed(
    () => this.travelService.localizedTravels().findIndex((t) => t.id === this.travel().id) + 1,
  );

  /** Codes d'aéroport du premier trajet (« LUX » → « TPE »), lus dans les noms des points. */
  protected readonly routeCodes = computed(() => {
    const codes = (this.stages()[0]?.routeWaypoints ?? [])
      .map((wp) => /\(([A-Z]{3})\)/.exec(wp.name)?.[1])
      .filter((code): code is string => !!code);
    const from = codes[0];
    const to = codes[codes.length - 1];
    return from && to && from !== to ? { from, to } : null;
  });

  /** Par étape : ce qu'il y a à réserver, et ce qu'il en reste. */
  protected readonly stageStatus = computed(() => {
    const status: Record<number, { total: number; todo: number }> = {};
    for (const item of this.prep.allItems()) {
      if (item.stageIndex === null) continue;
      const entry = (status[item.stageIndex] ??= { total: 0, todo: 0 });
      entry.total++;
      if (!this.prep.isChecked(item.id)) entry.todo++;
    }
    return status;
  });

  protected openStage(index: number): void {
    void this.router.navigate(['/stage', index]);
  }

  /** Mots du titre, animés un à un sur l'affiche. */
  protected readonly titleWords = computed(() => this.travel().name.split(/\s+/));

  /** Chiffres d'un compteur à volets, sur deux positions minimum. */
  protected digits(value: number): string[] {
    return this.pad(value).split('');
  }

  protected pad(value: number): string {
    return String(value).padStart(2, '0');
  }

  protected readonly todoPreview = computed(() => this.todo().slice(0, 4));

  protected readonly stayCount = computed(
    () => this.prep.groups().find((g) => g.key === 'stay')?.items.length ?? 0,
  );

  protected transportIcon(stage: Stage): string | null {
    return transportMeta(stage.transportMode)?.icon ?? null;
  }

  protected imageSrc(stage: Stage): string {
    return resolveCardImage(`${stage.title} ${stage.chip}`, stage.image).src;
  }

  protected imagePosition(stage: Stage): string {
    return stage.image?.position ?? 'center 60%';
  }

  private readonly rotations = ['-3deg', '2.2deg', '-1.6deg', '3deg', '-2.4deg', '1.6deg'];

  protected photoRotation(index: number): string {
    return this.rotations[index % this.rotations.length];
  }

  protected revealDelay(index: number): number {
    return Math.min(index, 5) * 40;
  }
}

function clockNow(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}
