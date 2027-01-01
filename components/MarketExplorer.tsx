'use client';

import { useState } from 'react';
import TradingViewWidget from './TradingViewWidget';
import { MARKET_DATA_OPTIONS, MARKET_OVERVIEW_OPTIONS, TOP_STORIES_OPTIONS } from '@/lib/constants';

const views = [
  { name: 'Overview', widget: 'tv-market-overview', options: MARKET_OVERVIEW_OPTIONS },
  { name: 'Quotes', widget: 'tv-market-data', options: MARKET_DATA_OPTIONS },
  { name: 'Headlines', widget: 'tv-news-feed', options: TOP_STORIES_OPTIONS },
] as const;

// Load the larger market tables and feeds only when requested.
export default function MarketExplorer() {
  const [active, setActive] = useState<(typeof views)[number]>();
  return (
    <section className="market-explorer">
      <div className="flex items-center justify-between gap-1">
        <h2 className="panel-heading">Explore</h2>
        <div className="flex" role="group" aria-label="TradingView market views">
          {views.map(view => <button key={view.name} type="button" className="tab-link"
            aria-expanded={view === active} onClick={() => setActive(view === active ? undefined : view)}>
            {view.name}
          </button>)}
        </div>
      </div>
      {active && <TradingViewWidget widget={active.widget} options={active.options} className="h-[660px]" />}
    </section>
  );
}
