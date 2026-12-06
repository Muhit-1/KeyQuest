import { GAME_CONFIG } from '../constants/texts';

/** Combo multiplier from the number of flawless words in a row: x1, x2, x3, x4. */
export const multiplierFor = (streak) =>
  1 + Math.min(Math.floor(streak / GAME_CONFIG.COMBO_STEP), GAME_CONFIG.COMBO_MAX_BONUS);

export const MAX_MULTIPLIER = 1 + GAME_CONFIG.COMBO_MAX_BONUS;

/** Words per minute using the standard five-characters-per-word convention. */
export const calcWpm = (chars, activeMs) => {
  if (!chars || !activeMs) return 0;
  const minutes = Math.max(activeMs, 1000) / 60000;
  return Math.round(chars / 5 / minutes);
};

/** Accuracy as a whole percentage. A run with no keystrokes counts as 100. */
export const calcAccuracy = (correct, wrong) => {
  const total = correct + wrong;
  return total === 0 ? 100 : Math.round((correct / total) * 100);
};
