'use client';

import { useEffect, useRef } from 'react';
import { createRibbon } from '@/lib/hero-ribbon';

export default function Waveform({ symbol }: { symbol: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createRibbon>>(undefined);

  useEffect(() => {
    scene.current = createRibbon(canvas.current!);
    return () => scene.current?.stop();
  }, []);

  useEffect(() => {
    scene.current?.select(symbol);
  }, [symbol]);

  return <canvas ref={canvas} className="hero-ribbon" aria-hidden />;
}
