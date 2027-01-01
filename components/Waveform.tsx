'use client';

import { useEffect, useRef } from 'react';
import { drawRibbon } from '@/lib/hero-ribbon';

export default function Waveform({ hero = false }: { hero?: boolean }) {
  const wave = useRef<HTMLCanvasElement>(null);
  const veil = useRef<HTMLCanvasElement>(null);
  const light = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const canvas = wave.current!;
    const observer = new ResizeObserver(() => {
      drawRibbon(canvas, hero ? 'hero' : 'banner');
      if (veil.current) drawRibbon(veil.current, 'veil');
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [hero]);

  useEffect(() => {
    if (!hero) return;
    const panel = wave.current!.parentElement!;
    const glow = light.current!;
    const follow = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const box = panel.getBoundingClientRect();
      glow.style.transform = `translate(${event.clientX - box.left}px, ${event.clientY - box.top}px)`;
    };
    panel.addEventListener('pointermove', follow);
    return () => panel.removeEventListener('pointermove', follow);
  }, [hero]);

  return (
    <>
      <canvas ref={wave} className={hero ? 'hero-ribbon' : 'page-ribbon'} aria-hidden />
      {hero && <>
        <canvas ref={veil} className="hero-ribbon hero-veil" aria-hidden />
        <span ref={light} className="hero-glow" aria-hidden />
      </>}
    </>
  );
}
