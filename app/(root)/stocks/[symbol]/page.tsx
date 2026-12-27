import TradingViewWidget from "@/components/TradingViewWidget";
import ResponsiveStockChart from "@/components/ResponsiveStockChart";
import StockDetailsClient from "@/components/StockDetailsClient";
import {
  CANDLE_CHART_OPTIONS,
  FINANCIALS_OPTIONS,
  MINI_CHART_OPTIONS,
  TECHNICAL_ANALYSIS_OPTIONS,
} from "@/lib/constants";
import { cookies } from "next/headers";
import { getServerSession } from "@/lib/better-auth/session";
import { getCurrentWatchlistSymbols } from "@/lib/actions/watchlist.actions";
import { getStockNews, getStockProfile } from "@/lib/actions/finnhub.actions";
import StockNewsList from "@/components/StockNewsList";

const getTradingViewSymbol = (symbol: string, exchange?: string) => {
  const upperSymbol = symbol.toUpperCase();
  const upperExchange = exchange?.toUpperCase() || '';

  if (upperExchange.includes('NASDAQ')) {
    return `NASDAQ:${upperSymbol}`;
  }

  // Checked before NYSE because Finnhub names it "NYSE MKT LLC".
  if (['AMEX', 'NYSE AMERICAN', 'NYSE MKT'].some((name) => upperExchange.includes(name))) {
    return `AMEX:${upperSymbol}`;
  }

  // Finnhub spells NYSE out as "NEW YORK STOCK EXCHANGE, INC."
  if (upperExchange.includes('NYSE') || upperExchange.includes('NEW YORK STOCK EXCHANGE')) {
    return `NYSE:${upperSymbol}`;
  }

  return upperSymbol;
};

export default async function StockDetails({ params }: StockDetailsPageProps) {
  const { symbol } = await params;
  const upperSymbol = symbol.toUpperCase();
  const profilePromise = getStockProfile(upperSymbol);
  const stockNewsPromise = getStockNews(upperSymbol, 5);
  
  // Check if user is a guest
  const cookieStore = await cookies();
  const guestMode = cookieStore.get('guest_mode');
  const session = await getServerSession();
  const isGuest = !session?.user && !!guestMode;

  // Get user's watchlist to check if this stock is in it
  let isInWatchlist = false;
  let userId: string | undefined;
  
  if (session?.user?.email) {
    userId = session.user.id;
    const watchlistSymbols = await getCurrentWatchlistSymbols();
    isInWatchlist = watchlistSymbols.includes(upperSymbol);
  }

  const [profile, stockNews] = await Promise.all([profilePromise, stockNewsPromise]);
  const company = profile?.name || upperSymbol;
  const tradingViewSymbol = getTradingViewSymbol(upperSymbol, profile?.exchange);

  return (
    <div className="flex min-h-screen px-2 pb-4 md:px-3 md:pb-5 lg:px-4 lg:pb-6">
      <section className="flex w-full flex-col gap-8">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col items-center">
            <StockDetailsClient
              symbol={upperSymbol}
              company={company}
              isInWatchlist={isInWatchlist}
              isGuest={isGuest}
              userId={userId}
            />
          </div>

          <TradingViewWidget
            widget="tv-mini-chart"
            options={MINI_CHART_OPTIONS(tradingViewSymbol)}
            className="h-[220px]"
          />

          <ResponsiveStockChart
            options={CANDLE_CHART_OPTIONS(tradingViewSymbol)}
            className="h-[600px]"
          />
        </div>

        <div className="mx-auto grid w-full max-w-[992px] min-w-0 grid-cols-1 gap-6 min-[1025px]:max-w-none min-[1025px]:grid-cols-2 min-[1025px]:items-start">
          <div className="flex min-w-0 flex-col gap-6 min-[1025px]:order-2">
            <TradingViewWidget
              widget="tv-technical-analysis"
              options={TECHNICAL_ANALYSIS_OPTIONS(tradingViewSymbol)}
              className="h-[440px]"
            />

            <StockNewsList symbol={upperSymbol} articles={stockNews} />
          </div>

          <div className="min-w-0 min-[1025px]:order-1">
            {/* One column of sections until the widget itself is 600px wide, then two. */}
            <TradingViewWidget
              widget="tv-fundamental-data"
              options={FINANCIALS_OPTIONS(tradingViewSymbol)}
              className="h-[1760px] @min-[600px]:h-[960px]"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
