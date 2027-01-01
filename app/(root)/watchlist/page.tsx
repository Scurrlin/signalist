import Link from 'next/link';
import { LayoutGrid, List } from 'lucide-react';
import Watchlist from '@/components/Watchlist';
import Waveform from '@/components/Waveform';
import MarketFooter from '@/components/MarketFooter';
import StockCard from '@/components/StockCard';
import SearchCommand from '@/components/SearchCommand';
import { getServerSession } from '@/lib/better-auth/session';
import { getCurrentWatchlistWithData, getMarketFund, getSavedStocks } from '@/lib/actions/watchlist.actions';
import { getNews } from '@/lib/actions/finnhub.actions';
import { getSnapshot } from '@/lib/finnhub';
import { SUGGESTED_STOCKS } from '@/lib/constants';

async function DetailedList({ userId }: { userId: string }) {
  const [stocks, marketFund] = await Promise.all([getCurrentWatchlistWithData(), getMarketFund()]);
  const symbols = stocks.filter(stock => stock.newsEnabled !== false).map(stock => stock.symbol);
  const news = stocks.length && !symbols.length ? []
    : await getNews(symbols, 12).catch(() => getNews([], 12)).catch(() => []);
  return <Watchlist initialStocks={stocks} marketFund={marketFund} news={news} userId={userId} />;
}

export default async function WatchlistPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const [session, params] = await Promise.all([getServerSession(), searchParams]);
  const userId = session?.user?.id;
  const detailed = !!userId && params.view === 'list';
  const saved = detailed ? [] : await getSavedStocks();
  const items = saved.length ? saved : SUGGESTED_STOCKS.slice(0, 6).map(({ symbol, name }) => ({ symbol, company: name }));
  const stocks = detailed ? [] : await Promise.all(items.map(({ symbol, company }) => getSnapshot(symbol, company)));

  return (
    <>
      <div className="page-heading">
        <Waveform />
        <div>
          <h1>Watchlist</h1>
          <p>{detailed ? 'Charts and statistics' : !userId ? <Link className="footer-link" href="/sign-up">Sign up to save stocks</Link>
            : `${saved.length} saved ${saved.length === 1 ? 'stock' : 'stocks'}`}</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          {userId && <Link className="icon-btn view-toggle" href={detailed ? '/watchlist' : '/watchlist?view=list'}
            aria-label={detailed ? 'Show stock cards' : 'Show detailed list'} title={detailed ? 'Stock cards' : 'Detailed list'}>
            {detailed ? <LayoutGrid size={19} /> : <List size={21} />}
          </Link>}
          <SearchCommand userId={userId} label={userId ? 'Add stock' : 'Find stock'} />
        </div>
      </div>
      {detailed ? <DetailedList userId={userId} /> : <>
        {!saved.length && <h2 className="panel-heading mb-3">Popular stocks</h2>}
        <div className="stock-grid">
          {stocks.map(stock => <StockCard key={stock.symbol} stock={stock} saved={!!saved.length} guest={!userId} />)}
        </div>
        <MarketFooter />
      </>}
    </>
  );
}
