import { Fragment, Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import MarketHeatmap from '@/components/MarketHeatmap';
import { Change, price, Sparkline } from '@/components/Quote';
import SearchCommand from '@/components/SearchCommand';
import TopStories from '@/components/TopStories';
import Waveform from '@/components/Waveform';
import MarketExplorer from '@/components/MarketExplorer';
import { SUGGESTED_STOCKS } from '@/lib/constants';
import { getNews } from '@/lib/actions/finnhub.actions';
import { getSavedStocks } from '@/lib/actions/watchlist.actions';
import { getServerSession } from '@/lib/better-auth/session';
import { getMarketFunds, getSnapshot } from '@/lib/finnhub';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = { alternates: { canonical: SITE_URL } };

async function MarketFunds() {
  const funds = await getMarketFunds();
  return (
    <section className="markets-strip" aria-label="US index ETFs">
      {funds.map(({ label, symbol, price: amount, changePercent, curve }) =>
        <Link key={symbol} className="panel fund-card" href={`/stocks/${symbol}`}>
          <div>
            <h2><span className="max-[360px]:sr-only">{label} </span><span className="fund-symbol">{symbol}</span></h2>
            <strong>{price(amount)}</strong>
            <Change percent={changePercent} />
          </div>
          <div className="fund-graph">
            <Waveform />
            <Sparkline curve={curve} change={changePercent} market />
          </div>
        </Link>
      )}
    </section>
  );
}

async function WatchlistPreview() {
  const [session, saved] = await Promise.all([getServerSession(), getSavedStocks()]);
  const popular = SUGGESTED_STOCKS.filter(item => !saved.some(stock => stock.symbol === item.symbol))
    .map(({ symbol, name }) => ({ symbol, company: name }));
  const picks = saved.length < 5 ? [...saved, ...popular] : saved;
  const rows = await Promise.all(picks.slice(0, 6).map(({ symbol, company }) => getSnapshot(symbol, company)));

  return (
    <section className="panel market-watch">
      <div className="panel-bar">
        <h2 className="panel-heading"><Link href="/watchlist">{saved.length ? 'Watchlist' : 'Popular stocks'}</Link></h2>
        <SearchCommand renderAs="icon" userId={session?.user?.id} />
      </div>
      {rows.map((stock, index) => (
        <Fragment key={stock.symbol}>
          {index > 0 && index === saved.length && <h3 className="pt-2 text-xs text-gray-500">Popular stocks</h3>}
          <Link className="market-row" href={`/stocks/${encodeURIComponent(stock.symbol)}`}>
            <div><strong>{stock.symbol}</strong><span className="block truncate text-gray-500">{stock.company}</span></div>
            <Sparkline curve={stock.curve} change={stock.changePercent} />
            <div className="text-right"><strong>{price(stock.currentPrice)}</strong><Change percent={stock.changePercent} /></div>
          </Link>
        </Fragment>
      ))}
    </section>
  );
}

async function Headlines() {
  return <TopStories stories={await getNews().catch(() => [])} />;
}

export default function Home() {
  return (
    <div className="markets">
      <h1 className="sr-only">Markets</h1>
      <Suspense fallback={<div className="markets-strip panel animate-pulse" />}><MarketFunds /></Suspense>
      <div className="market-grid">
        <MarketHeatmap />
        <Suspense fallback={<div className="panel animate-pulse" />}><WatchlistPreview /></Suspense>
      </div>
      <Suspense fallback={<div className="panel h-15 animate-pulse" />}><Headlines /></Suspense>
      <MarketExplorer />
    </div>
  );
}
