/** Share text and a downloadable result card. Everything is generated in the browser. */
import { LINKS } from '../constants/texts';
import { lengthLabel } from '../game/categories';

const label = (result, dateKey) => {
  if (result.mode === 'daily') return `KeyQuest Daily ${dateKey}`;
  return `KeyQuest ${result.mode === 'flow' ? 'Flow ' : ''}${lengthLabel(result.duration)} run`;
};

/** Flow has no riddles; it counts passages instead. */
const fourthStat = (result) =>
  result.mode === 'flow'
    ? ['Passages', String(result.passagesCleared)]
    : ['Riddles', `${result.riddlesSolved}/${result.riddlesSolved + result.riddlesMissed}`];

export const buildShareText = (result, dateKey, streak = 0) => {
  const lines = [
    label(result, dateKey),
    `${result.score.toLocaleString()} pts · ${result.wpm} WPM · ${result.accuracy}% accuracy`,
    `Best combo ${result.bestStreak} · ${fourthStat(result).join(' ')}`
  ];
  if (result.mode === 'daily' && streak > 1) lines.push(`Daily streak: ${streak} days`);
  lines.push(LINKS.SITE_URL);
  return lines.join('\n');
};

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

/** Draws a 1200x630 PNG result card. Resolves to a Blob, or null if canvas is unavailable. */
export const renderShareCard = async (result, dateKey, streak = 0) => {
  if (typeof document === 'undefined') return null;
  try {
    if (document.fonts?.ready) await document.fonts.ready;
  } catch {
    /* fall back to system fonts */
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const display = "'Archivo', 'Segoe UI', system-ui, sans-serif";
  const mono = "'Martian Mono', ui-monospace, Menlo, monospace";

  const bg = ctx.createLinearGradient(0, 0, 1200, 630);
  bg.addColorStop(0, '#0a2a36');
  bg.addColorStop(1, '#0e5f7d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 630);

  const glow = ctx.createRadialGradient(950, 80, 20, 950, 80, 520);
  glow.addColorStop(0, 'rgba(43,179,209,.45)');
  glow.addColorStop(1, 'rgba(43,179,209,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1200, 630);

  ctx.fillStyle = '#ffffff';
  ctx.font = `800 54px ${display}`;
  ctx.fillText('Key', 72, 112);
  const keyWidth = ctx.measureText('Key').width;
  ctx.fillStyle = '#2bb3d1';
  ctx.fillText('Quest', 72 + keyWidth, 112);

  ctx.fillStyle = 'rgba(255,255,255,.7)';
  ctx.font = `600 22px ${mono}`;
  ctx.fillText(label(result, dateKey).toUpperCase(), 72, 168);

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 190px ${mono}`;
  ctx.fillText(result.score.toLocaleString(), 64, 360);
  ctx.fillStyle = 'rgba(255,255,255,.7)';
  ctx.font = `600 26px ${mono}`;
  ctx.fillText('POINTS', 72, 408);

  const [fourthName, fourthValue] = fourthStat(result);
  const stats = [
    ['WPM', String(result.wpm)],
    ['ACCURACY', `${result.accuracy}%`],
    ['BEST COMBO', String(result.bestStreak)],
    [fourthName.toUpperCase(), fourthValue]
  ];
  stats.forEach(([name, value], i) => {
    const x = 72 + i * 270;
    ctx.fillStyle = 'rgba(255,255,255,.1)';
    roundRect(ctx, x, 452, 246, 112, 18);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.65)';
    ctx.font = `600 16px ${mono}`;
    ctx.fillText(name, x + 22, 490);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 44px ${mono}`;
    ctx.fillText(value, x + 22, 540);
  });

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,.6)';
  ctx.font = `600 18px ${mono}`;
  ctx.fillText(LINKS.SITE_URL.replace('https://', ''), 1128, 592 + 0);
  if (result.mode === 'daily' && streak > 1) {
    ctx.fillStyle = '#2bb3d1';
    ctx.font = `700 24px ${mono}`;
    ctx.fillText(`${streak} DAY STREAK`, 1128, 112);
  }
  ctx.textAlign = 'left';

  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    } catch {
      resolve(null);
    }
  });
};

export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};

/** Native share sheet when available, otherwise the clipboard. Returns 'shared' | 'copied' | 'failed'. */
export const shareResult = async (text, card = null) => {
  try {
    if (navigator.share) {
      const data = { text, title: 'KeyQuest' };
      if (card && navigator.canShare?.({ files: [new File([card], 'keyquest.png', { type: 'image/png' })] })) {
        data.files = [new File([card], 'keyquest.png', { type: 'image/png' })];
      }
      await navigator.share(data);
      return 'shared';
    }
  } catch (error) {
    if (error?.name === 'AbortError') return 'failed';
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
};
