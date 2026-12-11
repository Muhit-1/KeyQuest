/**
 * Scores are only comparable between runs played under the same conditions, so
 * every mode and run length (and the daily challenge) keeps its own best and
 * board. Quest ('classic') asks a riddle after each passage; Flow never stops.
 */
import { GAME_CONFIG } from '../constants/texts';

export const DAILY = 'daily';
export const QUEST = 'classic';
export const FLOW = 'flow';
const FLOW_PREFIX = 'flow-';

export const lengthLabel = (seconds) => `${seconds / 60} min`;

export const categoryOf = ({ mode, duration }) => {
  if (mode === DAILY) return DAILY;
  return mode === FLOW ? `${FLOW_PREFIX}${duration}` : String(duration);
};

export const CATEGORY_IDS = [
  ...GAME_CONFIG.TIME_PRESETS.map((duration) => categoryOf({ mode: QUEST, duration })),
  ...GAME_CONFIG.TIME_PRESETS.map((duration) => categoryOf({ mode: FLOW, duration })),
  DAILY
];

export const isCategory = (id) => CATEGORY_IDS.includes(id);

export const modeOfCategory = (id) => {
  if (id === DAILY) return DAILY;
  return String(id).startsWith(FLOW_PREFIX) ? FLOW : QUEST;
};

export const lengthOfCategory = (id) => Number(String(id).replace(FLOW_PREFIX, ''));

export const categoryLabel = (id) => {
  if (id === DAILY) return 'Daily';
  if (!isCategory(id)) return 'Older';
  const length = lengthLabel(lengthOfCategory(id));
  return modeOfCategory(id) === FLOW ? `Flow ${length}` : length;
};
