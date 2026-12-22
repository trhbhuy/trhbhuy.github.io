'use client';

import { useEffect, useRef } from 'react';
import { buildEnergyScene, STILL_TIME, type EnergyScene } from '@/lib/energyScene';

const FRAME_MS = 1000 / 30;
const RESIZE_PAUSE_MS = 150;

/**
 * Decorative page background behind all content. `moving` turns the animation on; visitors whose
 * system asks for reduced motion always get the still picture.
 */
export default function PageBackground({ moving }: { moving: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const root = document.documentElement;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let scene: EnergyScene | null = null;
    let built = '';
    let time = STILL_TIME;
    let last = 0;
    let frame = 0;
    let resizeTimer = 0;

    const paint = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      scene?.draw(ctx, time);
    };

    // The scene belongs to one size and one theme. Between two builds the browser stretches the old one.
    const build = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const theme = root.classList.contains('dark') ? 'dark' : 'light';
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const key = [width, height, theme, ratio].join();
      if (key === built) return;
      built = key;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      scene = buildEnergyScene(width, height, theme, ratio);
      paint();
    };

    // The browser itself pauses requestAnimationFrame while the tab is hidden.
    const tick = (now: number) => {
      const elapsed = now - last;
      if (elapsed >= FRAME_MS - 2) {
        time += Math.min(elapsed, 100) / 1000;
        last = now;
        paint();
      }
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      cancelAnimationFrame(frame);
      if (moving && !reducedMotion.matches) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      } else {
        time = STILL_TIME;
        paint();
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(build, built ? RESIZE_PAUSE_MS : 0);
    });
    const themeObserver = new MutationObserver(build);
    resizeObserver.observe(canvas);
    themeObserver.observe(root, { attributes: true, attributeFilter: ['class'] });
    reducedMotion.addEventListener('change', start);
    build();
    start();

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(resizeTimer);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      reducedMotion.removeEventListener('change', start);
    };
  }, [moving]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 -z-10 h-lvh w-full print:hidden"
    />
  );
}
