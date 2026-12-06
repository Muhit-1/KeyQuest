import React, { useCallback, useEffect, useRef } from 'react';
import { TEXTS } from '../constants/texts';
import { useStore } from '../hooks/GameContext';
import { unlockAudio } from '../utils/audio';

const KEYBOARD_LAYOUT = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M']
];

const DOWN_MS = 120;
const MISS_MS = 260;

/**
 * The keycap deck. Pure input + visuals: it never decides whether a key was
 * right. It sends keys to the store and flashes whatever the store reports.
 * The physical-keyboard listener is bound once and always reads fresh props
 * through refs, so typing at speed never re-subscribes it.
 */
const Keyboard = ({ disabled = false, hintKey = '' }) => {
  const store = useStore();
  const buttons = useRef({});
  const timers = useRef({});
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const flash = useCallback((key, cls, ms) => {
    const el = buttons.current[key];
    if (!el) return;
    el.classList.remove(cls);
    // restart the animation when the same key is hit twice quickly
    void el.offsetWidth;
    el.classList.add(cls);
    const id = `${key}-${cls}`;
    clearTimeout(timers.current[id]);
    timers.current[id] = setTimeout(() => el.classList.remove(cls), ms);
  }, []);

  // Visual feedback comes from the store, so it matches the game exactly
  useEffect(() => {
    const off = store.onEvent((event) => {
      if (event.type === 'hit' || event.type === 'word' || event.type === 'back') flash(event.key, 'down', DOWN_MS);
      else if (event.type === 'miss') flash(event.key, 'miss', MISS_MS);
    });
    const pending = timers.current;
    return () => {
      off();
      Object.values(pending).forEach(clearTimeout);
    };
  }, [store, flash]);

  // Physical keyboard, bound once
  useEffect(() => {
    const onKeyDown = (event) => {
      if (disabledRef.current || !event.key) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (event.key === 'Backspace') {
        event.preventDefault();
        unlockAudio();
        store.key('BACKSPACE');
        return;
      }
      if (/^[A-Za-z]$/.test(event.key)) {
        event.preventDefault();
        if (event.repeat) return; // a held key must not spray wrong-key penalties
        unlockAudio();
        store.key(event.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store]);

  const press = (key) => (event) => {
    if (disabled) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault(); // no focus, no text selection, no ghost click
    unlockAudio();
    store.key(key);
  };

  const capClass = (key) => (hintKey && hintKey.toUpperCase() === key ? 'key hintable' : 'key');
  const register = (key) => (el) => { buttons.current[key] = el; };

  return (
    <section className="deck no-select" aria-label="On-screen keyboard">
      {KEYBOARD_LAYOUT.map((row, rowIndex) => (
        <div className="deck__row" key={`row-${rowIndex}`}>
          {row.map((key, keyIndex) => (
            <button
              key={key}
              ref={register(key)}
              type="button"
              tabIndex={-1}
              className={capClass(key)}
              style={{ animationDelay: `${rowIndex * 90 + keyIndex * 22}ms` }}
              onPointerDown={press(key)}
              disabled={disabled}
              aria-label={`Key ${key}`}
            >
              {key}
            </button>
          ))}

          {rowIndex === 2 && (
            <button
              type="button"
              ref={register('BACKSPACE')}
              tabIndex={-1}
              className="key key--del"
              style={{ animationDelay: '300ms' }}
              onPointerDown={press('BACKSPACE')}
              disabled={disabled}
              aria-label="Backspace"
            >
              ⌫ {TEXTS.DELETE_KEY}
            </button>
          )}
        </div>
      ))}
    </section>
  );
};

export default Keyboard;
