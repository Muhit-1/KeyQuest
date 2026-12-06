import React, { useEffect, useState } from 'react';
import { TEXTS } from '../constants/texts';
import { prefersReducedMotion } from '../hooks/useCountUp';

const TYPE_SPEED_MS = 58;

/** The start-screen headline that types itself out. */
const Hero = () => {
  const [line1, setLine1] = useState(() => (prefersReducedMotion() ? TEXTS.HERO_LINE_1 : ''));
  const [line2, setLine2] = useState(() => (prefersReducedMotion() ? TEXTS.HERO_LINE_2 : ''));

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const t1 = TEXTS.HERO_LINE_1;
    const t2 = TEXTS.HERO_LINE_2;
    let i = 0;
    let timer = null;

    const step = () => {
      if (i < t1.length) {
        i += 1;
        setLine1(t1.slice(0, i));
        timer = setTimeout(step, TYPE_SPEED_MS);
      } else if (i < t1.length + t2.length) {
        i += 1;
        setLine2(t2.slice(0, i - t1.length));
        timer = setTimeout(step, TYPE_SPEED_MS);
      }
    };

    timer = setTimeout(step, 420);
    return () => clearTimeout(timer);
  }, []);

  return (
    <h1 className="hero" aria-label={`${TEXTS.HERO_LINE_1} ${TEXTS.HERO_LINE_2}`}>
      <span aria-hidden="true">{line1}</span>
      <span className="lit" aria-hidden="true">
        {line2}
        <i className="caret" />
      </span>
    </h1>
  );
};

export default Hero;
