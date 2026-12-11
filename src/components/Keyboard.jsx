import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '../hooks/GameContext';
import { unlockAudio } from '../utils/audio';
import { isTypeable, keyId } from '../game/charset';

const KEYBOARD_LAYOUT = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', "'"],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '?'],
  ['CAPS', 'SHIFT', ':', '-', 'SPACE', '!']
];

const KEY_NAMES = {
  CAPS: 'Caps Lock',
  SHIFT: 'Shift',
  SPACE: 'Space',
  "'": 'Apostrophe',
  ',': 'Comma',
  '.': 'Period',
  '?': 'Question mark',
  '!': 'Exclamation mark',
  ':': 'Colon',
  '-': 'Hyphen'
};

const DOWN_MS = 120;
const MISS_MS = 260;
const isLetter = (id) => /^[A-Z]$/.test(id);

/**
 * The keycap deck. Pure input + visuals: it never decides whether a key was
 * right. It sends keys to the store and flashes whatever the store reports.
 * Case matters, so there are Shift (one capital) and Caps (stays on) keys. The
 * physical keyboard sends exactly what you type; `capsLock` mirrors its state.
 * The physical-keyboard listener is bound once and always reads fresh props
 * through refs, so typing at speed never re-subscribes it.
 */
const Keyboard = ({ disabled = false, hintChar = '', capsLock = false }) => {
  const store = useStore();
  const buttons = useRef({});
  const timers = useRef({});
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const [shift, setShift] = useState(false); // sticky, from the on-screen Shift key
  const [held, setHeld] = useState(false); // the physical Shift key is down
  const shiftRef = useRef(false);
  const heldRef = useRef(false);
  const [locked, setLocked] = useState(false); // from the on-screen Caps key
  const capsOn = capsLock || locked;
  const capsRef = useRef(false);
  shiftRef.current = shift;
  heldRef.current = held;
  capsRef.current = capsOn;
  const upper = shift || held || capsOn;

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
      if (event.type === 'hit' || event.type === 'word') flash(event.key, 'down', DOWN_MS);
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
      if (event.key === 'Shift') {
        setHeld(true);
        return;
      }
      if (disabledRef.current || !event.key) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (isTypeable(event.key)) {
        event.preventDefault(); // Space must not scroll the page
        if (event.repeat) return; // a held key must not spray wrong-key penalties
        unlockAudio();
        setShift(false);
        store.key(event.key);
      }
    };
    const onKeyUp = (event) => { if (event.key === 'Shift') setHeld(false); };
    const onBlur = () => setHeld(false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [store]);

  // A new passage, a pause or a finished run never inherits a stray Shift
  useEffect(() => { if (disabled) setShift(false); }, [disabled]);

  const press = (id) => (event) => {
    if (disabled) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault(); // no focus, no text selection, no ghost click
    unlockAudio();
    if (id === 'SHIFT') {
      setShift((value) => !value);
      return;
    }
    if (id === 'CAPS') {
      setLocked((value) => !value);
      return;
    }
    if (id === 'SPACE') store.key(' ');
    else if (isLetter(id)) store.key(shiftRef.current || heldRef.current || capsRef.current ? id : id.toLowerCase());
    else store.key(id);
    setShift(false);
  };

  const register = (id) => (el) => { buttons.current[id] = el; };

  // Which keycaps to light up for the next character
  const hintId = hintChar ? keyId(hintChar) : '';
  const needsShift = /^[A-Z]$/.test(hintChar);
  const hinted = (id) =>
    id === hintId ||
    (id === 'SHIFT' && needsShift && !upper) ||
    (id === 'CAPS' && locked && /^[a-z]$/.test(hintChar)); // turn it off again

  const WIDE = { SPACE: ' key--space', SHIFT: ' key--shift', CAPS: ' key--caps' };
  const WORDS = { SPACE: 'space', SHIFT: 'shift', CAPS: 'caps' };
  const PRESSED = { SHIFT: shift || held, CAPS: capsOn };

  return (
    <section className="deck no-select" aria-label="On-screen keyboard">
      {KEYBOARD_LAYOUT.map((row, rowIndex) => (
        <div className="deck__row" key={`row-${rowIndex}`}>
          {row.map((id, keyIndex) => {
            return (
              <button
                key={id}
                ref={register(keyId(id))}
                type="button"
                tabIndex={-1}
                className={`key${WIDE[id] ?? ''}${hinted(id) ? ' hintable' : ''}`}
                style={{ animationDelay: `${rowIndex * 70 + keyIndex * 18}ms` }}
                onPointerDown={press(id)}
                disabled={disabled}
                aria-label={KEY_NAMES[id] ?? `Key ${id}`}
                aria-pressed={PRESSED[id]}
              >
                {WORDS[id] ?? (isLetter(id) && !upper ? id.toLowerCase() : id)}
              </button>
            );
          })}
        </div>
      ))}
    </section>
  );
};

export default Keyboard;
