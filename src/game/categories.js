/**
 * Scores are only comparable between runs played under the same conditions, so
 * every run length (and the daily challenge) keeps its own best and board.
 */
import { GAME_CONFIG } from '../constants/texts';

export const DAILY = 'daily';

export const lengthLabel = (seconds) => `${seconds / 60} min`;

export const CATEGORY_IDS = [...GAME_CONFIG.TIME_PRESETS.map(String), DAILY];

export const isCategory = (id) => CATEGORY_IDS.includes(id);

export const categoryOf = ({ mode, duration }) => (mode === DAILY ? DAILY : String(duration));

export const categoryLabel = (id) => {
  if (id === DAILY) return 'Daily';
  return isCategory(id) ? lengthLabel(Number(id)) : 'Older';
};
