'use client';

import { useSyncExternalStore } from 'react';
import TradingViewWidget from './TradingViewWidget';
import { ChartSkeleton } from './StockSkeleton';
import { CANDLE_CHART_OPTIONS } from '@/lib/constants';

const desktop = '(min-width: 1024px)';
const subscribe = (update: () => void) => {
  const media = window.matchMedia(desktop);
  media.addEventListener('change', update);
  return () => media.removeEventListener('change', update);
};

export default function StockDetailsClient({ tradingViewSymbol }: { tradingViewSymbol: string }) {
  const wide = useSyncExternalStore(subscribe, () => window.matchMedia(desktop).matches, () => false);
  return (
    <TradingViewWidget widget="tv-advanced-chart" skeleton={<ChartSkeleton variant="advanced" />}
      options={{ ...CANDLE_CHART_OPTIONS(tradingViewSymbol), 'show-details': wide }} className="h-[600px]" />
  );
}
