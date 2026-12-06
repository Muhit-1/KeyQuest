import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Pure-logic specs run in the node environment and have no window or storage
const hasDom = typeof window !== 'undefined';
if (hasDom) window.scrollTo = () => {};

afterEach(() => {
  if (!hasDom) return;
  cleanup();
  localStorage.clear();
});
