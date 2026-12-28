import { Injectable, signal, computed, inject } from '@angular/core';
import { ALL_TRAVEL_DATA, TRAVELS_REGISTRY } from '../data/all-travels';
import { TranslationService } from './translation.service';
import { buildStages, type RawTripData } from '../core/trip-stages';

export type TravelId = keyof typeof ALL_TRAVEL_DATA;

const STORAGE_KEY = 'selected-travel-id';
const LAST_STAGE_KEY = 'travelbook-last-stage';

function loadLastStages(): Record<string, number> {
  try {
    const raw = localStorage.getItem(LAST_STAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function loadPersistedId(): string {
  const fallback = TRAVELS_REGISTRY[0].id;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    // Un voyage renommé ou supprimé (ex : 'vienna-munich') ne doit pas casser l'app.
    return stored && stored in ALL_TRAVEL_DATA ? stored : fallback;
  } catch {
    return fallback;
  }
}

@Injectable({ providedIn: 'root' })
export class TravelService {
  private readonly translationService = inject(TranslationService);

  readonly selectedId = signal<string>(loadPersistedId());

  readonly currentTravel = computed(() =>
    TRAVELS_REGISTRY.find((t) => t.id === this.selectedId()) ?? TRAVELS_REGISTRY[0]
  );

  readonly localizedTravels = computed(() => {
    const locale = this.translationService.locale();
    return TRAVELS_REGISTRY.map((t) => ({
      ...t,
      subtitle: locale === 'en' ? t.subtitleEn : t.subtitle,
      duration: locale === 'en' ? t.durationEn : t.duration,
      description: locale === 'en' ? t.descriptionEn : t.description,
    }));
  });

  readonly currentTravelLocalized = computed(() => {
    const locale = this.translationService.locale();
    const travel = this.currentTravel();
    return {
      ...travel,
      subtitle: locale === 'en' ? travel.subtitleEn : travel.subtitle,
      duration: locale === 'en' ? travel.durationEn : travel.duration,
      description: locale === 'en' ? travel.descriptionEn : travel.description,
    };
  });

  private readonly localeData = computed(() =>
    ALL_TRAVEL_DATA[this.selectedId() as TravelId][this.translationService.locale()]
  );

  readonly itineraireData = computed(() => this.localeData().itineraire);
  readonly hebergementsData = computed(() => this.localeData().hebergements);
  readonly transportsData = computed(() => this.localeData().transports);
  readonly activitesData = computed(() => this.localeData().activites);

  /** Vue "centrée étape" dérivée de l'itinéraire (source unique de vérité). */
  readonly stages = computed(() => buildStages(this.itineraireData() as unknown as RawTripData));

  /** Métadonnées d'en-tête du voyage (titre, dates, budget estimé). */
  readonly tripHero = computed(() => (this.itineraireData() as unknown as RawTripData).hero);

  stageAt(index: number) {
    const list = this.stages();
    return index >= 0 && index < list.length ? list[index] : null;
  }

  /** Dernière étape consultée, par voyage (pour l'onglet « Étapes » et « Reprendre »). */
  private readonly lastStages = signal<Record<string, number>>(loadLastStages());

  /** true si une étape de ce voyage a déjà été ouverte. */
  readonly hasVisitedStage = computed(() => this.selectedId() in this.lastStages());

  readonly lastStageIndex = computed(() => {
    const stored = this.lastStages()[this.selectedId()] ?? 0;
    return stored >= 0 && stored < this.stages().length ? stored : 0;
  });

  rememberStage(index: number): void {
    const id = this.selectedId();
    if (this.lastStages()[id] === index) return;
    const next = { ...this.lastStages(), [id]: index };
    this.lastStages.set(next);
    try {
      localStorage.setItem(LAST_STAGE_KEY, JSON.stringify(next));
    } catch { /* ignore */ }
  }

  select(id: string): void {
    this.selectedId.set(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch { /* ignore */ }
  }
}
