'use client';

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { MARKET_FUNDS } from '@/lib/constants';
import MarketQuoteSkeleton from './MarketQuoteSkeleton';

const MarketPreview = lazy(() => import('./MarketPreview'));

async function loadFunds(): Promise<MarketFund[]> {
  try {
    const response = await fetch('/api/market-funds');
    if (response.ok) return await response.json();
  } catch {
    // Keep the index buttons and show "Quote unavailable" if the request fails.
  }
  return MARKET_FUNDS;
}

export default function MarketHero() {
  const panel = useRef<HTMLElement>(null);
  const [funds, setFunds] = useState<Promise<MarketFund[]> | null>(null);

  useEffect(() => {
    // CSS hides the panel on small screens. The globe handles later visibility changes itself.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setFunds(loadFunds());
    });
    observer.observe(panel.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={panel} className="auth-hero" aria-label="Market today">
      {funds ? (
        <Suspense fallback={<MarketQuoteSkeleton />}><MarketPreview funds={funds} /></Suspense>
      ) : <MarketQuoteSkeleton />}
    </section>
  );
}
