'use client';

import { Suspense, use, useEffect, useRef, useState } from 'react';
import Waveform from './Waveform';
import { Change, price } from './Quote';
import { toCurvePath } from '@/lib/price-curve';

const MORPH_MS = 700;

/** Interpolation baseline when no prices load. No price line is drawn with it. */
const RESTING_CURVE = Array.from({ length: 121 }, (_, i) => 0.5 + 0.4 * Math.sin(i / 19 - 0.7));

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/** Start the artwork with the form, even while the quotes are in flight. */
export default function HeroWave({ funds }: { funds: Promise<MarketFund[]> }) {
  const [symbol, setSymbol] = useState<string>();
  return (
    <>
      <Waveform symbol={symbol ?? 'QQQ'} />
      <Suspense fallback={<div className="hero-quote text-gray-500">Loading markets…</div>}>
        <MarketPreview pending={funds} symbol={symbol} onSelect={setSymbol} />
      </Suspense>
    </>
  );
}

type PreviewProps = {
  pending: Promise<MarketFund[]>;
  symbol?: string;
  onSelect: (symbol: string) => void;
};

function MarketPreview({ pending, symbol, onSelect }: PreviewProps) {
  const funds = use(pending);
  const selected = funds.find(f => f.symbol === symbol) ?? funds.find(f => f.symbol === 'QQQ' && f.price)
    ?? funds.find(f => f.price) ?? funds[0];
  const curve = selected?.curve ?? RESTING_CURVE;

  const lineRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  /** The curve on screen, which is partway between two while it changes. */
  const shownRef = useRef(curve);

  useEffect(() => {
    const from = shownRef.current;
    if (from === curve) return;

    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : MORPH_MS;
    let start: number | undefined;
    let frame = 0;

    const step = (time: number) => {
      start ??= time;
      const progress = duration ? Math.min(1, (time - start) / duration) : 1;
      const eased = easeInOut(progress);
      const shown = progress === 1 ? curve : curve.map((height, i) => from[i] + (height - from[i]) * eased);

      shownRef.current = shown;
      lineRef.current?.setAttribute('d', toCurvePath(shown));
      if (dotRef.current) dotRef.current.style.top = `${(1 - shown[shown.length - 1]) * 100}%`;
      if (progress < 1) frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [curve]);

  // The first render's shape. From then on, the effect above moves it.
  const [initialCurve] = useState(curve);

  return (
    <>
      <div className="hero-curve">
        {selected?.curve && (
          <>
            <svg
              viewBox="0 0 1000 100"
              preserveAspectRatio="none"
              role="img"
              aria-label={`Estimated one-year price trend for ${selected.symbol}, a fund that follows the ${selected.label}`}
            >
              <defs>
                <linearGradient id="hero-line" gradientUnits="userSpaceOnUse" x1="0" x2="1000" y1="0" y2="0">
                  <stop stopColor="#7DD3FC" />
                  <stop offset="0.5" stopColor="#A5B4FC" />
                  <stop offset="1" stopColor="#E9D5FF" />
                </linearGradient>
              </defs>
              <path id="fund-trend" ref={lineRef} d={toCurvePath(initialCurve)} pathLength={1}
                fill="none" stroke="url(#hero-line)" vectorEffect="non-scaling-stroke" />
              <use key={selected.symbol} href="#fund-trend" fill="none" strokeWidth={4} className="hero-trace" />
            </svg>
            <span
              ref={dotRef}
              className="hero-dot"
              style={{ top: `${(1 - initialCurve[initialCurve.length - 1]) * 100}%` }}
              aria-hidden="true"
            />
          </>
        )}
      </div>

      {selected && (
        <>
          <div className="hero-quote" aria-live="polite">
            <p className="hero-index">{selected.label} <span>· {selected.symbol} ETF</span></p>
            {selected.price ? <>
              <p className="hero-value">${price(selected.price)}</p>
              <p className="hero-change">
                <Change percent={selected.changePercent} amount={selected.change} />
                <span className="hero-date">{selected.date}</span>
              </p>
            </> : <p className="mt-2 text-lg">Quote unavailable</p>}
          </div>

          <div className="hero-funds" role="group" aria-label="Market">
            {funds.map(({ symbol, label }) => (
              <button
                key={symbol}
                type="button"
                onClick={() => onSelect(symbol)}
                aria-pressed={symbol === selected.symbol}
                className="hero-fund-button"
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
