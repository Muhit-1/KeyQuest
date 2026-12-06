import { describe, it, expect, vi } from 'vitest';
import { sounds, isMuted, setMuted, onMuteChange, unlockAudio } from './audio';

describe('audio engine without Web Audio support', () => {
  it('every sound is a safe no-op when AudioContext is missing', () => {
    unlockAudio();
    Object.values(sounds).forEach((play) => expect(() => play(1, 1)).not.toThrow());
  });
});

describe('mute', () => {
  it('persists and notifies listeners', () => {
    const listener = vi.fn();
    const off = onMuteChange(listener);
    setMuted(true);
    expect(isMuted()).toBe(true);
    expect(localStorage.getItem('keyquest_muted')).toBe('1');
    setMuted(false);
    expect(isMuted()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    off();
  });

  it('a muted engine never builds an AudioContext', () => {
    const ctor = vi.fn();
    vi.stubGlobal('AudioContext', ctor);
    setMuted(true);
    sounds.key(1, 0);
    sounds.over(true);
    expect(ctor).not.toHaveBeenCalled();
    setMuted(false);
    vi.unstubAllGlobals();
  });
});
