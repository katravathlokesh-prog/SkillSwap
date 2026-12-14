import { STATIC_ROLL_NUMBER, createInitialState } from '../data/seedData';
import type { SkillSwapState } from '../types/skillswap';

export const STORAGE_KEY = 'skillswap_state_v1';
export const THEME_STORAGE_KEY = 'skillswap_theme_v2';

export function loadPersistedState(): SkillSwapState {
  if (typeof window === 'undefined') {
    return createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<SkillSwapState>;
    if (
      !parsed ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.offers) ||
      !Array.isArray(parsed.sessions) ||
      !Array.isArray(parsed.ledger) ||
      typeof parsed.activeMemberId !== 'string'
    ) {
      const fallback = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback));
      return fallback;
    }
    return {
      members: parsed.members,
      offers: parsed.offers,
      sessions: parsed.sessions,
      ledger: parsed.ledger,
      activeMemberId: parsed.activeMemberId,
      rollNumber: STATIC_ROLL_NUMBER,
      nextBookingSeq:
        typeof parsed.nextBookingSeq === 'number' ? parsed.nextBookingSeq : 1012,
    };
  } catch {
    const fallback = createInitialState();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback));
    } catch {
      // ignore storage quota errors
    }
    return fallback;
  }
}

export function savePersistedState(state: SkillSwapState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function resetPersistedState(): SkillSwapState {
  const fresh = createInitialState();
  savePersistedState(fresh);
  return fresh;
}
