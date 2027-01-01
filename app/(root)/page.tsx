import type { Metadata } from 'next';
import MarketHeatmap from '@/components/MarketHeatmap';
import TradingViewWidget from '@/components/TradingViewWidget';
import Waveform from '@/components/Waveform';
import { MARKET_DATA_OPTIONS, MARKET_OVERVIEW_OPTIONS, TOP_STORIES_OPTIONS } from '@/lib/constants';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = { alternates: { canonical: SITE_URL } };

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col gap-4 md:gap-10">
      <section className="home-section">
        <div>
          <h1 className="dashboard-title">Market Overview<Waveform /></h1>
          <TradingViewWidget widget="tv-market-overview" options={MARKET_OVERVIEW_OPTIONS}
            className="market-overview-widget h-[600px]" />
        </div>
        <MarketHeatmap />
      </section>
      <section className="home-section">
        <TradingViewWidget widget="tv-news-feed" options={TOP_STORIES_OPTIONS} className="h-[840px] lg:h-[896px]" />
        <div className="xl:col-span-2">
          <TradingViewWidget widget="tv-market-data" options={MARKET_DATA_OPTIONS} className="h-[896px]" />
        </div>
      </section>
    </div>
  );
}
