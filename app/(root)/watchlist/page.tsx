import { redirect } from 'next/navigation';
import Watchlist from '@/components/Watchlist';
import { getServerSession } from '@/lib/better-auth/session';
import { getCurrentWatchlistWithData, getMarketFund } from '@/lib/actions/watchlist.actions';
import { getNews } from '@/lib/actions/finnhub.actions';

export default async function WatchlistPage() {
  const userId = (await getServerSession())?.user?.id;
  if (!userId) redirect('/sign-in');

  const [stocks, marketFund] = await Promise.all([getCurrentWatchlistWithData(), getMarketFund()]);
  const symbols = stocks.filter(stock => stock.newsEnabled !== false).map(stock => stock.symbol);
  // Stream the feed separately so it never holds up the list and chart.
  const news = stocks.length && !symbols.length ? Promise.resolve([])
    : getNews(symbols, 12).catch(() => getNews([], 12)).catch(() => []);

  return <Watchlist initialStocks={stocks} marketFund={marketFund} news={news} userId={userId} />;
}
