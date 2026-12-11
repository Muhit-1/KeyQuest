import { useCallback, useEffect, useState } from 'react';
import { readString, writeString } from '../utils/storage';

export const THEME_KEY = 'keyquest_theme';
const BAR_COLORS = { light: '#0e5f7d', dark: '#10242f' };

const deviceQuery = () => window.matchMedia?.('(prefers-color-scheme: dark)') ?? null;

/** The player's own choice, otherwise whatever the device uses. Same rule as public/theme.js. */
const preferred = () => {
  const stored = readString(THEME_KEY, '');
  if (stored === 'light' || stored === 'dark') return stored;
  return deviceQuery()?.matches ? 'dark' : 'light';
};

export const useTheme = () => {
  const [theme, setTheme] = useState(preferred);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLORS[theme]);
  }, [theme]);

  // Follow the device while the player has not chosen
  useEffect(() => {
    const media = deviceQuery();
    if (!media?.addEventListener) return undefined;
    const follow = () => setTheme(preferred());
    media.addEventListener('change', follow);
    return () => media.removeEventListener('change', follow);
  }, []);

  const toggle = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    writeString(THEME_KEY, next);
    setTheme(next);
  }, [theme]);

  return [theme, toggle];
};
