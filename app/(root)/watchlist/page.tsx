import Watchlist from '@/components/Watchlist';
import { getServerSession } from '@/lib/better-auth/session';
import { getCurrentWatchlistWithData, getMarketFund } from '@/lib/actions/watchlist.actions';
import { getNews } from '@/lib/actions/finnhub.actions';

export default async function WatchlistPage() {
  const [session, stocks, marketFund] = await Promise.all([
    getServerSession(), getCurrentWatchlistWithData(), getMarketFund(),
  ]);
  const symbols = stocks.filter(stock => stock.newsEnabled !== false).map(stock => stock.symbol);
  const news = stocks.length && !symbols.length ? []
    : await getNews(symbols, 12).catch(() => getNews([], 12)).catch(() => []);

  return <Watchlist initialStocks={stocks} marketFund={marketFund} news={news} userId={session?.user?.id} />;
}
