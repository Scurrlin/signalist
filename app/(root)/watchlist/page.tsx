import Watchlist from "@/components/Watchlist";
import { getServerSession } from "@/lib/better-auth/session";
import { cookies } from "next/headers";
import { getCurrentWatchlistWithData, getMarketFund } from "@/lib/actions/watchlist.actions";
import { getNews } from "@/lib/actions/finnhub.actions";
import { redirect } from "next/navigation";

export default async function WatchlistPage() {
  // Get user session
  const session = await getServerSession();
  const cookieStore = await cookies();
  const guestMode = cookieStore.get('guest_mode');
  const isGuest = !session?.user && !!guestMode;

  // Redirect guests to sign up
  if (isGuest) {
    redirect('/sign-up');
  }

  // Get watchlist data
  let watchlistStocks: StockWithData[] = [];
  let userId: string | undefined;
  const marketFundPromise = getMarketFund();

  if (session?.user?.email) {
    userId = session.user.id;
    watchlistStocks = await getCurrentWatchlistWithData();
  }

  const newsSymbols = watchlistStocks
    .filter((stock) => stock.newsEnabled !== false)
    .map((stock) => stock.symbol);

  const loadNews = async () => {
    if (watchlistStocks.length === 0) return getNews([], 12);
    if (newsSymbols.length === 0) return [];
    // If the stocks' own news can't load, show general market news.
    return getNews(newsSymbols, 12).catch(() => getNews([], 12));
  };
  const watchlistNews = await loadNews().catch(() => []);

  return (
    <div className="w-full">
      <Watchlist
        initialStocks={watchlistStocks}
        marketFund={await marketFundPromise}
        news={watchlistNews}
        userId={userId!}
      />
    </div>
  );
}
