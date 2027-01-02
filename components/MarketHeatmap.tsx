'use client';

import { useState } from 'react';
import TradingViewWidget from './TradingViewWidget';
import { HeatmapSkeleton } from './DashboardSkeleton';
import { HEATMAP_OPTIONS } from '@/lib/constants';

const periods = { '1D': 'change', '1W': 'Perf.W', '1M': 'Perf.1M' };

export default function MarketHeatmap() {
  const [period, setPeriod] = useState('1D');
  return (
    <section className="heatmap xl:col-span-2">
      <header className="dashboard-title">
        <h2>Stock Heatmap</h2>
        <div role="group" aria-label="Heatmap period">
          {Object.keys(periods).map(label =>
            <button key={label} type="button" aria-pressed={label === period} onClick={() => setPeriod(label)}>
              {label}
            </button>)}
        </div>
      </header>
      <TradingViewWidget widget="tv-heatmap" options={{ ...HEATMAP_OPTIONS, 'block-color': periods[period] }}
        className="h-[600px]" skeleton={<HeatmapSkeleton />} />
    </section>
  );
}
