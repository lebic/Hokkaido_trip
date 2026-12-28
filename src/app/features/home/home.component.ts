import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TravelService } from '../../services/travel.service';
import { TranslationService } from '../../services/translation.service';
import { PreparatifsService } from '../../core/preparatifs.service';
import { RevealDirective } from '../../ui/reveal/reveal.directive';
import { MagneticDirective } from '../../ui/magnetic/magnetic.directive';
import { resolveCardImage } from '../../utils/card-images';
import { transportMeta, type CardTone, type Stage } from '../../core/trip-stages';
import { localIsoDate, tripStatus } from '../../core/trip-status';

const TONE_CHIP: Record<CardTone, string> = {
  forest: 'text-emerald-700',
  clay: 'text-amber-700',
  berry: 'text-rose-700',
};

/**
 * Accueil du voyage actif : où on en est (compte à rebours), ce qu'il reste à
 * réserver, et la liste compacte des étapes. Remplace l'ancienne timeline.
 */
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, RevealDirective, MagneticDirective],
  templateUrl: './home.component.html',
})
export class HomeComponent {
  protected readonly travelService = inject(TravelService);
  protected readonly translationService = inject(TranslationService);
  protected readonly prep = inject(PreparatifsService);

  private readonly today = localIsoDate(new Date());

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

  /** Mots du titre, animés un à un sur l'affiche. */
  protected readonly titleWords = computed(() => this.travel().name.split(/\s+/));

  /** Vitesse du bandeau proportionnelle au nombre d'étapes (défilement constant). */
  protected readonly marqueeDuration = computed(() => `${Math.max(18, this.stages().length * 5)}s`);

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

  protected chipTone(stage: Stage): string {
    return TONE_CHIP[stage.tone];
  }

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
