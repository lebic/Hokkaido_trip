/** Où en est un voyage par rapport à aujourd'hui (dates locales AAAA-MM-JJ). */
export type TripPhase = 'upcoming' | 'ongoing' | 'done';

export interface TripStatus {
  phase: TripPhase;
  /** À venir : jours avant le départ. En cours : numéro du jour. Terminé : 0. */
  days: number;
  /** Durée totale du voyage en jours. */
  total: number;
}

const DAY_MS = 86_400_000;

function toUtc(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function localIsoDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function tripStatus(startDate: string, endDate: string, today: string): TripStatus {
  const start = toUtc(startDate);
  const end = toUtc(endDate);
  const now = toUtc(today);
  const total = Math.round((end - start) / DAY_MS) + 1;
  if (now < start) return { phase: 'upcoming', days: Math.round((start - now) / DAY_MS), total };
  if (now > end) return { phase: 'done', days: 0, total };
  return { phase: 'ongoing', days: Math.round((now - start) / DAY_MS) + 1, total };
}
