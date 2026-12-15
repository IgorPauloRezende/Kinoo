import type {Language, TrendingItem} from '../i18n';

export type TitleReactionValue = 'like' | 'dislike' | null;

export interface WatchHistoryEntry {
  item: TrendingItem;
  progress: number;
  currentTimeSec: number;
  durationSec: number;
  completed: boolean;
  seasonNumber?: number;
  episodeNumber?: number;
  startedAt: number;
  updatedAt: number;
}

export interface WatchProgressUpdate {
  progress?: number;
  currentTimeSec?: number;
  durationSec?: number;
  completed?: boolean;
  restart?: boolean;
  seasonNumber?: number;
  episodeNumber?: number;
}

export const COMPLETION_THRESHOLD_PERCENT = 95;
const MAX_HISTORY_ENTRIES = 40;

function getWatchHistoryKey(email: string, profileId: string): string {
  return `kinoo:watch-history:v1:${email.trim().toLowerCase()}:${profileId}`;
}

function getLegacyContinueKey(email: string, profileId: string): string {
  return `kinoo:continue:v1:${email.trim().toLowerCase()}:${profileId}`;
}

export function inferDurationSeconds(item: TrendingItem, overrideMinutes?: number): number {
  const explicitMinutes = overrideMinutes ?? item.runtimeMinutes;
  if (typeof explicitMinutes === 'number' && Number.isFinite(explicitMinutes) && explicitMinutes > 0) {
    return Math.round(explicitMinutes * 60);
  }
  const rawDuration = (item.duration || '').trim().toLowerCase();
  const hoursMatch = rawDuration.match(/(\d+)\s*h/);
  const minsMatch = rawDuration.match(/(\d+)\s*min/);
  if (hoursMatch || minsMatch) {
    const hours = hoursMatch ? Number(hoursMatch[1]) : 0;
    const mins = minsMatch ? Number(minsMatch[1]) : 0;
    const total = hours * 60 + mins;
    if (total > 0) return total * 60;
  }
  return item.mediaType === 'tv' ? 45 * 60 : 110 * 60;
}

function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function isEntryInProgress(entry: WatchHistoryEntry): boolean {
  return !entry.completed && entry.progress > 0 && entry.progress < COMPLETION_THRESHOLD_PERCENT;
}

export function getActiveContinueWatching(entries: WatchHistoryEntry[]): WatchHistoryEntry[] {
  return entries
    .filter(isEntryInProgress)
    .slice()
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function upsertWatchHistory(
  entries: WatchHistoryEntry[],
  item: TrendingItem,
  update: WatchProgressUpdate = {},
  now = Date.now(),
): WatchHistoryEntry[] {
  const existing = entries.find((entry) => entry.item.id === item.id);
  const mergedItem: TrendingItem = existing ? {...existing.item, ...item} : item;

  const rawDurationSec =
    typeof update.durationSec === 'number' && update.durationSec > 0
      ? Math.round(update.durationSec)
      : existing?.durationSec && existing.durationSec > 0
        ? existing.durationSec
        : inferDurationSeconds(mergedItem);
  const durationSec = Math.max(60, rawDurationSec);

  let currentTimeSec: number;
  let progress: number;
  let completed: boolean;

  if (update.restart) {
    progress = 2;
    currentTimeSec = Math.max(15, Math.round(durationSec * 0.02));
    completed = false;
  } else if (update.completed) {
    progress = 100;
    currentTimeSec = durationSec;
    completed = true;
  } else if (typeof update.currentTimeSec === 'number' && Number.isFinite(update.currentTimeSec)) {
    currentTimeSec = Math.max(0, Math.min(durationSec, Math.round(update.currentTimeSec)));
    progress = clampProgress((currentTimeSec / durationSec) * 100);
    if (progress === 0 && currentTimeSec > 0) {
      progress = 1;
    }
    completed = progress >= COMPLETION_THRESHOLD_PERCENT;
  } else if (typeof update.progress === 'number' && Number.isFinite(update.progress)) {
    progress = clampProgress(update.progress);
    currentTimeSec = Math.round((progress / 100) * durationSec);
    completed = progress >= COMPLETION_THRESHOLD_PERCENT;
  } else if (existing && !existing.completed) {
    // Resuming an existing playback without explicit seek keeps real progress rather than jumping arbitrarily
    progress = existing.progress > 0 ? existing.progress : 5;
    currentTimeSec =
      existing.currentTimeSec > 0
        ? Math.min(durationSec, existing.currentTimeSec)
        : Math.round((progress / 100) * durationSec);
    completed = progress >= COMPLETION_THRESHOLD_PERCENT;
  } else {
    // Starting playback from 0
    progress = 3;
    currentTimeSec = Math.max(30, Math.round(durationSec * 0.03));
    completed = false;
  }

  const nextEntry: WatchHistoryEntry = {
    item: mergedItem,
    progress,
    currentTimeSec,
    durationSec,
    completed,
    seasonNumber:
      update.seasonNumber ?? existing?.seasonNumber ?? (mergedItem.mediaType === 'tv' ? 1 : undefined),
    episodeNumber:
      update.episodeNumber ?? existing?.episodeNumber ?? (mergedItem.mediaType === 'tv' ? 1 : undefined),
    startedAt: existing?.startedAt ?? now,
    updatedAt: now,
  };

  return [nextEntry, ...entries.filter((entry) => entry.item.id !== item.id)].slice(
    0,
    MAX_HISTORY_ENTRIES,
  );
}

export function removeWatchHistoryEntry(
  entries: WatchHistoryEntry[],
  itemId: string,
): WatchHistoryEntry[] {
  return entries.filter((entry) => entry.item.id !== itemId);
}

export function formatRemainingTime(entry: WatchHistoryEntry, lang: Language): string {
  if (entry.completed || entry.durationSec <= 0) return '';
  const remainingSec = Math.max(0, entry.durationSec - entry.currentTimeSec);
  if (remainingSec <= 0) return '';

  const totalMinutes = Math.max(1, Math.ceil(remainingSec / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (lang === 'en') {
    if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m left`;
    if (hours > 0) return `${hours}h left`;
    return `${totalMinutes} min left`;
  }

  if (lang === 'es') {
    if (hours > 0 && minutes > 0) return `${hours}h ${minutes} min restantes`;
    if (hours > 0) return `${hours}h ${hours === 1 ? 'restante' : 'restantes'}`;
    return `${totalMinutes} min ${totalMinutes === 1 ? 'restante' : 'restantes'}`;
  }

  if (hours > 0 && minutes > 0) return `${hours}h ${minutes} min restantes`;
  if (hours > 0) return `${hours}h ${hours === 1 ? 'restante' : 'restantes'}`;
  return `${totalMinutes} min ${totalMinutes === 1 ? 'restante' : 'restantes'}`;
}

export function selectBecauseWatchedAnchors(
  history: WatchHistoryEntry[],
  reactions: Record<string, TitleReactionValue>,
  max = 4,
): TrendingItem[] {
  if (history.length === 0 || max <= 0) return [];

  const scored = history
    .filter((entry) => {
      if (!entry.item?.id || !entry.item.tmdbId || !entry.item.mediaType) return false;
      return reactions[entry.item.id] !== 'dislike';
    })
    .map((entry, idx) => {
      const likedBonus = reactions[entry.item.id] === 'like' ? 1000 : 0;
      const completedBonus = entry.completed ? 200 : 0;
      const recencyScore = Math.max(0, 500 - idx * 12);
      return {
        item: entry.item,
        score: likedBonus + completedBonus + recencyScore,
      };
    })
    .sort((a, b) => b.score - a.score);

  const unique: TrendingItem[] = [];
  const seen = new Set<string>();
  for (const row of scored) {
    if (seen.has(row.item.id)) continue;
    seen.add(row.item.id);
    unique.push(row.item);
    if (unique.length >= max) break;
  }

  return unique;
}

function normalizeStoredEntry(raw: unknown): WatchHistoryEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<WatchHistoryEntry>;
  if (!candidate.item || typeof candidate.item.id !== 'string' || typeof candidate.item.title !== 'string') {
    return null;
  }
  const durationSec =
    typeof candidate.durationSec === 'number' && candidate.durationSec > 0
      ? Math.round(candidate.durationSec)
      : inferDurationSeconds(candidate.item);
  const rawProgress = typeof candidate.progress === 'number' ? clampProgress(candidate.progress) : 0;
  const completed = Boolean(
    candidate.completed || rawProgress >= COMPLETION_THRESHOLD_PERCENT,
  );
  const progress = completed ? 100 : rawProgress;
  const currentTimeSec =
    typeof candidate.currentTimeSec === 'number' && candidate.currentTimeSec >= 0
      ? Math.min(durationSec, Math.round(candidate.currentTimeSec))
      : Math.round((progress / 100) * durationSec);
  const updatedAt = typeof candidate.updatedAt === 'number' ? candidate.updatedAt : Date.now();
  const startedAt = typeof candidate.startedAt === 'number' ? candidate.startedAt : updatedAt;

  return {
    item: candidate.item,
    progress,
    currentTimeSec,
    durationSec,
    completed,
    seasonNumber:
      typeof candidate.seasonNumber === 'number' && candidate.seasonNumber > 0
        ? candidate.seasonNumber
        : undefined,
    episodeNumber:
      typeof candidate.episodeNumber === 'number' && candidate.episodeNumber > 0
        ? candidate.episodeNumber
        : undefined,
    startedAt,
    updatedAt,
  };
}

export function readStoredWatchHistory(
  email: string | null,
  profileId: string,
): WatchHistoryEntry[] {
  if (typeof window === 'undefined' || !email) return [];
  try {
    const primaryRaw = window.localStorage.getItem(getWatchHistoryKey(email, profileId));
    if (primaryRaw) {
      const parsed = JSON.parse(primaryRaw);
      if (Array.isArray(parsed)) {
        return parsed
          .map(normalizeStoredEntry)
          .filter((entry): entry is WatchHistoryEntry => Boolean(entry));
      }
    }

    const legacyRaw = window.localStorage.getItem(getLegacyContinueKey(email, profileId));
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      if (Array.isArray(parsed)) {
        const migrated = parsed
          .map(normalizeStoredEntry)
          .filter((entry): entry is WatchHistoryEntry => Boolean(entry));
        if (migrated.length > 0) {
          writeStoredWatchHistory(email, profileId, migrated);
        }
        return migrated;
      }
    }

    return [];
  } catch {
    return [];
  }
}

export function writeStoredWatchHistory(
  email: string | null,
  profileId: string,
  entries: WatchHistoryEntry[],
): void {
  if (typeof window === 'undefined' || !email) return;
  try {
    window.localStorage.setItem(getWatchHistoryKey(email, profileId), JSON.stringify(entries));
    const active = getActiveContinueWatching(entries);
    window.localStorage.setItem(getLegacyContinueKey(email, profileId), JSON.stringify(active));
  } catch {
    // Ignore storage quota errors
  }
}
