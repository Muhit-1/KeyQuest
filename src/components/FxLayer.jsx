import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '../hooks/GameContext';
import { prefersReducedMotion } from '../hooks/useCountUp';

let seq = 0;
const CONFETTI_COLORS = ['#2bb3d1', '#0e5f7d', '#12855f', '#f2b134', '#e2483d', '#ffffff'];

const anchor = () => {
  // The character being typed: score pop-ups rise from right where your eyes are
  const el = document.querySelector('.passage .c.now') || document.querySelector('.passage');
  if (!el) return { x: window.innerWidth / 2, y: window.innerHeight * 0.35 };
  const r = el.getBoundingClientRect();
  const left = Math.min(Math.max(r.left + r.width / 2, 80), window.innerWidth - 80);
  return { x: left, y: Math.max(r.top, 70) };
};

const burst = (x, y, count) =>
  Array.from({ length: count }, (_, i) => {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
    const speed = 80 + Math.random() * 170;
    return {
      id: ++seq,
      kind: 'bit',
      x,
      y,
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed - 90,
      rot: Math.round(Math.random() * 720 - 360),
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      life: 1300
    };
  });

/**
 * Score pop-ups, combo callouts, round banners and confetti. It listens to game
 * events instead of props, so it never slows typing down. All of it is skipped
 * under prefers-reduced-motion.
 */
const FxLayer = () => {
  const store = useStore();
  const [items, setItems] = useState([]);

  useEffect(() => {
    const timers = new Set();
    const add = (list) => {
      if (list.length === 0) return;
      setItems((prev) => [...prev.slice(-60), ...list]);
      list.forEach((item) => {
        const timer = setTimeout(() => {
          timers.delete(timer);
          setItems((prev) => prev.filter((p) => p.id !== item.id));
        }, item.life);
        timers.add(timer);
      });
    };
    const float = (text, tone, x, y, life = 1000) => ({ id: ++seq, kind: 'float', text, tone, x, y, life });

    const unsubscribe = store.onEvent((event, state) => {
      if (prefersReducedMotion()) return;
      if (event.type === 'word') {
        const { x, y } = anchor();
        const list = [float(`+${event.points}${event.mult > 1 ? ` ×${event.mult}` : ''}`, event.flawless ? 'good' : 'plain', x, y - 6)];
        if (event.levelUp) list.push(float(`Combo ×${event.mult + 1}!`, 'hot', x, y - 52, 1300));
        // Flow names the bonus in its result dialog
        if (event.perfect && state.mode !== 'flow') list.push(float(`Perfect passage +${event.bonus}`, 'hot', x, y - 90, 1500));
        add(list);
      } else if (event.type === 'miss' && event.hadCombo) {
        const { x, y } = anchor();
        add([float('Combo lost', 'bad', x, y - 6, 900)]);
      } else if (event.type === 'riddle_result' && event.correct) {
        add(burst(window.innerWidth / 2, window.innerHeight * 0.4, event.quick ? 40 : 26));
      } else if (event.type === 'round' && event.roundNo > 1 && state.mode !== 'flow') {
        add([{ id: ++seq, kind: 'banner', text: `Round ${event.roundNo}`, life: 1500 }]);
      } else if (event.type === 'over' && state.records?.isNewBest) {
        add(burst(window.innerWidth / 2, window.innerHeight * 0.32, 56));
      }
    });
    return () => {
      unsubscribe();
      timers.forEach(clearTimeout);
    };
  }, [store]);

  return createPortal(
    <div className="fx" aria-hidden="true">
      {items.map((item) => {
        if (item.kind === 'banner') return <div key={item.id} className="fx__banner">{item.text}</div>;
        if (item.kind === 'float') {
          return (
            <span key={item.id} className={`fx__float fx__float--${item.tone}`} style={{ left: item.x, top: item.y }}>
              {item.text}
            </span>
          );
        }
        return (
          <i
            key={item.id}
            className="fx__bit"
            style={{ left: item.x, top: item.y, background: item.color, '--dx': `${item.dx}px`, '--dy': `${item.dy}px`, '--rot': `${item.rot}deg` }}
          />
        );
      })}
    </div>,
    document.body
  );
};

export default FxLayer;
