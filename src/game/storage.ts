import { OutfitId, SaveData } from './types';

const STORAGE_KEY = 'sheru_bhai_doomsday_save_v1';

export const DEFAULT_SAVE: SaveData = {
  totalDollars: 0,
  highScore: 0,
  bestTimeSec: null,
  unlockedOutfits: ['white_gold', 'beige_royal'],
  selectedOutfit: 'white_gold',
  hasCrown: false,
  hasGlasses: true,
  freeRoamUnlocked: false,
  muted: false,
  voiceEnabled: true,
  touchMode: 'auto',
};

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const validOutfits: OutfitId[] = ['white_gold', 'beige_royal', 'obsidian_vip'];
    const unlocked = Array.isArray(parsed.unlockedOutfits)
      ? parsed.unlockedOutfits.filter((id): id is OutfitId => validOutfits.includes(id))
      : [...DEFAULT_SAVE.unlockedOutfits];
    if (!unlocked.includes('white_gold')) unlocked.push('white_gold');
    if (!unlocked.includes('beige_royal')) unlocked.push('beige_royal');

    const selected: OutfitId =
      parsed.selectedOutfit && unlocked.includes(parsed.selectedOutfit)
        ? parsed.selectedOutfit
        : 'white_gold';

    return {
      totalDollars: typeof parsed.totalDollars === 'number' && parsed.totalDollars >= 0 ? Math.floor(parsed.totalDollars) : 0,
      highScore: typeof parsed.highScore === 'number' && parsed.highScore >= 0 ? Math.floor(parsed.highScore) : 0,
      bestTimeSec: typeof parsed.bestTimeSec === 'number' && parsed.bestTimeSec > 0 ? Math.round(parsed.bestTimeSec) : null,
      unlockedOutfits: unlocked,
      selectedOutfit: selected,
      hasCrown: Boolean(parsed.hasCrown),
      hasGlasses: parsed.hasGlasses !== undefined ? Boolean(parsed.hasGlasses) : true,
      freeRoamUnlocked: Boolean(parsed.freeRoamUnlocked),
      muted: Boolean(parsed.muted),
      voiceEnabled: parsed.voiceEnabled !== undefined ? Boolean(parsed.voiceEnabled) : true,
      touchMode: parsed.touchMode === 'on' || parsed.touchMode === 'off' ? parsed.touchMode : 'auto',
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private mode failures
  }
}
