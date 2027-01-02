'use client';

import { type CSSProperties, Suspense, use, useEffect, useRef, useState } from 'react';
import { Clock3 } from 'lucide-react';
import { createMarketGlobe, type MarketPin } from '@/lib/market-globe';
import { Change, price } from './Quote';
import MarketQuoteSkeleton from './MarketQuoteSkeleton';

/** The canvas and form are independent of the quote request. */
export default function MarketPreview({ funds }: { funds: Promise<MarketFund[]> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createMarketGlobe>>(undefined);
  const [pin, setPin] = useState<MarketPin | null>(null);
  const [paused, setPaused] = useState(false);
  const [symbol, setSymbol] = useState('QQQ');

  useEffect(() => {
    scene.current = createMarketGlobe(canvas.current!, setPin);
    return () => scene.current?.stop();
  }, []);

  useEffect(() => { scene.current?.select(symbol); }, [symbol]);
  useEffect(() => { scene.current?.pause(paused); }, [paused]);

  useEffect(() => {
    if (!pin) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') scene.current?.clear();
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [pin]);

  return (
    <>
      <canvas ref={canvas} className="hero-surface" aria-hidden="true" />
      <div
        className="hero-inspector"
        role="group"
        tabIndex={0}
        aria-label="Globe markets. Use the left and right arrow keys to explore visible exchanges."
        aria-describedby={pin ? 'market-info' : undefined}
        onPointerMove={event => {
          if (event.pointerType === 'touch') return;
          const rect = event.currentTarget.getBoundingClientRect();
          scene.current?.hover(event.clientX - rect.left, event.clientY - rect.top);
        }}
        onPointerLeave={() => scene.current?.clear()}
        onFocus={event => {
          if (event.target === event.currentTarget && event.currentTarget.matches(':focus-visible')) scene.current?.step(1);
        }}
        onBlur={() => scene.current?.clear()}
        onKeyDown={event => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          scene.current?.step(event.key === 'ArrowLeft' ? -1 : 1);
        }}
      >
        <button
          type="button"
          className="hero-playback"
          aria-label={paused ? 'Resume globe animation' : 'Pause globe animation'}
          onClick={() => {
            if (paused) scene.current?.clear();
            setPaused(value => !value);
          }}
        />
        {pin && <MarketInfo key={pin.city} pin={pin} />}
      </div>
      <Suspense fallback={<MarketQuoteSkeleton />}>
        <MarketQuotes pending={funds} onSelect={setSymbol} />
      </Suspense>
    </>
  );
}

function MarketInfo({ pin }: { pin: MarketPin }) {
  const { city, market, x, y, above, hue } = pin;
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setTimeout(() => setNow(new Date()), 60000 - Date.now() % 60000);
    return () => window.clearTimeout(timer);
  }, [now]);

  const timeParts = new Intl.DateTimeFormat('en-US', {
    timeZone: market.timeZone, hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  }).formatToParts(now);

  return (
    <div
      id="market-info"
      role="tooltip"
      className="market-info"
      onPointerMove={event => event.stopPropagation()}
      data-above={above}
      style={{ '--pin-x': `${x}px`, '--pin-hue': hue, top: y } as CSSProperties}
    >
      <div className="flex items-center justify-between gap-3">
        <strong className="text-base font-semibold tracking-tight">{city}</strong>
        <span className="text-xs font-semibold tracking-wider text-[hsl(var(--pin-hue)_100%_81%)]">{market.code}</span>
      </div>
      <p className="mt-1 text-[13px] text-gray-400">{market.exchange}</p>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs">
        <span className="flex items-center gap-1.5 text-gray-500"><Clock3 size={14} aria-hidden />Local time</span>
        <time dateTime={now.toISOString()} className="whitespace-nowrap">
          {timeParts.map(({ type, value }) => type === 'timeZoneName' ? (
            <span key={type} className="text-gray-400">
              <span aria-hidden className="mx-0.5 text-gray-500">•</span> {value}
            </span>
          ) : value)}
        </time>
      </div>
    </div>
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
