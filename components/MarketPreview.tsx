'use client';

import { Suspense, use, useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { createMarketGlobe } from '@/lib/market-globe';
import { Change, price } from './Quote';

/** The canvas and form are independent of the quote request. */
export default function MarketPreview({ funds }: { funds: Promise<MarketFund[]> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createMarketGlobe>>(undefined);
  const [paused, setPaused] = useState(false);
  const [symbol, setSymbol] = useState('QQQ');

  useEffect(() => {
    scene.current = createMarketGlobe(canvas.current!);
    return () => scene.current?.stop();
  }, []);

  useEffect(() => { scene.current?.select(symbol); }, [symbol]);
  useEffect(() => { scene.current?.pause(paused); }, [paused]);

  return (
    <>
      <canvas ref={canvas} className="hero-surface" aria-hidden="true" />
      <button
        type="button"
        className="hero-playback"
        aria-label={paused ? 'Play animation' : 'Pause animation'}
        onClick={() => setPaused(value => !value)}
      >
        {paused ? <Play size={15} /> : <Pause size={15} />}
      </button>
      <Suspense fallback={<div className="hero-quote text-gray-500">Loading markets…</div>}>
        <MarketQuotes pending={funds} onSelect={setSymbol} />
      </Suspense>
    </>
  );
}

function MarketQuotes({ pending, onSelect }: { pending: Promise<MarketFund[]>; onSelect: (symbol: string) => void }) {
  const funds = use(pending);
  const [symbol, setSymbol] = useState<string>();
  const selected = funds.find(f => f.symbol === symbol) ?? funds.find(f => f.symbol === 'QQQ' && f.price)
    ?? funds.find(f => f.price) ?? funds[0];

  useEffect(() => {
    if (selected) onSelect(selected.symbol);
  }, [selected, onSelect]);

  if (!selected) return null;
  return (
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
            onClick={() => setSymbol(symbol)}
            aria-pressed={symbol === selected.symbol}
            className="hero-fund-button"
          >
            {label}
          </button>
        ))}
      </div>
    </>
  );
}
