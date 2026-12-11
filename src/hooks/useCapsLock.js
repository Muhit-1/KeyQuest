import { useEffect, useState } from 'react';

const EVENTS = ['keydown', 'keyup', 'mousedown'];

/** Whether the physical Caps Lock is on. Browsers only reveal it on a key press or a click. */
export const useCapsLock = () => {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const read = (event) => {
      if (typeof event.getModifierState === 'function') setOn(Boolean(event.getModifierState('CapsLock')));
    };
    EVENTS.forEach((type) => window.addEventListener(type, read, true));
    return () => EVENTS.forEach((type) => window.removeEventListener(type, read, true));
  }, []);

  return on;
};
