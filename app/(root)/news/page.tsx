import Link from 'next/link';
import { ChartCandlestick, ChevronRight } from 'lucide-react';
import Waveform from '@/components/Waveform';
import StockCard from '@/components/StockCard';
import SearchCommand from '@/components/SearchCommand';
import MarketFooter from '@/components/MarketFooter';
import { DEFAULT_SYMBOL, SUGGESTED_STOCKS } from '@/lib/constants';
import { getNews } from '@/lib/actions/finnhub.actions';
import { getSavedStocks } from '@/lib/actions/watchlist.actions';
import { getServerSession } from '@/lib/better-auth/session';
import { getSnapshot } from '@/lib/finnhub';
import { getStockDetails } from '@/lib/stock-details';

function age(timestamp: number) {
  const minutes = Math.floor((Date.now() / 1000 - timestamp) / 60);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} hr ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}

type NewsParams = { symbol?: string; feed?: string };

export default async function News({ searchParams }: { searchParams: Promise<NewsParams> }) {
  const params = await searchParams;
  const symbol = typeof params.symbol === 'string' && params.symbol.trim()
    ? params.symbol.trim().toUpperCase() : DEFAULT_SYMBOL;
  const all = params.feed === 'all';
  const [session, saved, details, snapshot, stories] = await Promise.all([
    getServerSession(), getSavedStocks(), getStockDetails(symbol), getSnapshot(symbol, symbol),
    getNews(all ? [] : [symbol], 12, false).catch(() => null),
  ]);
  const { company, tradingViewSymbol, exchange } = details;
  const stock = { ...snapshot, company };
  const userId = session?.user?.id;
  const href = `/news?symbol=${encodeURIComponent(symbol)}`;
  const choices = saved.length ? saved : SUGGESTED_STOCKS.slice(0, 6);

  return (
    <>
      <div className="page-heading">
        <Waveform />
        <div className="min-w-0">
          <h1>Market news</h1>
          <p className="truncate">{all ? 'All markets' : [stock.company, exchange].filter(Boolean).join(' · ')}</p>
        </div>
        <SearchCommand renderAs="news" label={symbol} userId={userId} />
      </div>
      <div className="research-grid">
        <section className="panel stories-panel">
          <div className="panel-bar">
            <nav className="panel-tabs" aria-label="News feed">
              <Link className="tab-link" aria-current={!all ? 'page' : undefined} href={href}>{symbol} news</Link>
              <Link className="tab-link" aria-current={all ? 'page' : undefined} href={href + '&feed=all'}>All markets</Link>
            </nav>
            <Link className="icon-btn" aria-label={`Research ${symbol}`} href={`/stocks/${encodeURIComponent(symbol)}`}>
              <ChartCandlestick size={19} aria-hidden />
            </Link>
          </div>
          <div className="stories scrollbar-hide-default" key={href + all}>
            {stories?.length ? stories.map(story => (
              <a key={story.url} href={story.url} className="story" target="_blank" rel="noopener noreferrer">
                <div>
                  <div className="story-meta">
                    <strong>{story.related || story.source}</strong>
                    <time dateTime={new Date(story.datetime * 1000).toISOString()}>{age(story.datetime)}</time>
                  </div>
                  <h2>{story.headline}</h2>
                </div>
                <ChevronRight size={18} aria-hidden />
              </a>
            )) : (
              <div className="grid min-h-72 place-content-center justify-items-center gap-4 p-5 text-center text-gray-500">
                {stories ? `No recent stories for ${all ? 'the market' : symbol}.` : 'News is temporarily unavailable.'}
                {!all && <Link className="footer-link" href={href + '&feed=all'}>Browse all markets</Link>}
              </div>
            )}
          </div>
        </section>
        <aside className="news-sidebar">
          <StockCard stock={stock} saved={saved.some(item => item.symbol === symbol)} guest={!userId} />
          <section className="panel">
            <div className="panel-bar">
              <h2 className="panel-heading">{saved.length ? 'From your watchlist' : 'Popular stocks'}</h2>
              <SearchCommand renderAs="icon" userId={userId} />
            </div>
            <div className="news-stocks scrollbar-hide-default">
              {choices.map(item =>
                <Link key={item.symbol} href={`/news?symbol=${encodeURIComponent(item.symbol)}`}
                  aria-current={!all && symbol === item.symbol ? 'page' : undefined}>{item.symbol}</Link>)}
            </div>
          </section>
        </aside>
      </div>
      <MarketFooter symbol={tradingViewSymbol} />
    </>
  );
}
