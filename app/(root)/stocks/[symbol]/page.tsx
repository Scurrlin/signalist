import TradingViewWidget from "@/components/TradingViewWidget";
import ResponsiveStockChart from "@/components/ResponsiveStockChart";
import StockDetailsClient from "@/components/StockDetailsClient";
import {
  CANDLE_CHART_OPTIONS,
  FINANCIALS_OPTIONS,
  MINI_CHART_OPTIONS,
  STOCK_NEWS_OPTIONS,
  TECHNICAL_ANALYSIS_OPTIONS,
} from "@/lib/constants";
import { cookies } from "next/headers";
import { getServerSession } from "@/lib/better-auth/session";
import { getCurrentWatchlistSymbols } from "@/lib/actions/watchlist.actions";
import { getStockProfile } from "@/lib/actions/finnhub.actions";
import { getUsListing } from "@/lib/us-listings";

/** TradingView's name for the US exchange in a Finnhub profile, if there is one. */
const getTradingViewExchange = (exchange?: string) => {
  const upperExchange = exchange?.toUpperCase() || '';

  if (upperExchange.includes('NASDAQ')) return 'NASDAQ';

  // Checked before NYSE because Finnhub names it "NYSE MKT LLC".
  if (['AMEX', 'NYSE AMERICAN', 'NYSE MKT'].some((name) => upperExchange.includes(name))) return 'AMEX';

  // Finnhub spells NYSE out as "NEW YORK STOCK EXCHANGE, INC."
  if (upperExchange.includes('NYSE') || upperExchange.includes('NEW YORK STOCK EXCHANGE')) return 'NYSE';

  if (upperExchange.includes('BATS')) return 'CBOE';
  if (upperExchange.includes('OTC MARKETS')) return 'OTC';
};

export default async function StockDetails({ params }: StockDetailsPageProps) {
  const { symbol } = await params;
  const upperSymbol = symbol.toUpperCase();
  const profilePromise = getStockProfile(upperSymbol);
  const listingPromise = getUsListing(upperSymbol);
  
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

  const profile = await profilePromise;
  const company = profile?.name || upperSymbol;
  const listing = await listingPromise;
  // The daily exchange lists come first, since a profile can still name the exchange a stock has left.
  // US stocks missing from both trade over the counter.
  const exchange =
    listing?.exchange ?? getTradingViewExchange(profile?.exchange) ?? (listing === null ? 'OTC' : undefined);
  // Without an exchange, technical analysis says "Permission denied" for ETFs and over-the-counter stocks.
  const tradingViewSymbol = exchange ? `${exchange}:${upperSymbol}` : upperSymbol;
  const isFund = listing?.type === 'ETP';
  // Foreign listings end in a market code, like 7203.T. TradingView's widgets can't show them.
  const isUnavailable = listing === null && !profile?.name && upperSymbol.includes('.');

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

          {isUnavailable ? (
            <div className="flex min-h-[440px] flex-col items-center justify-center gap-2 rounded-xl border border-gray-600 bg-gray-800 px-5 text-center">
              <h1 className="text-xl font-bold text-gray-100">{upperSymbol} isn&apos;t available</h1>
              <p className="text-gray-400">Charts and data cover stocks and ETFs listed in the US.</p>
            </div>
          ) : (
            <>
              <TradingViewWidget
                widget="tv-mini-chart"
                options={MINI_CHART_OPTIONS(tradingViewSymbol)}
                className="h-[220px]"
              />

              <ResponsiveStockChart
                options={CANDLE_CHART_OPTIONS(tradingViewSymbol)}
                className="h-[600px]"
              />
            </>
          )}
        </div>

        {!isUnavailable && (
          <div className="mx-auto grid w-full max-w-[992px] min-w-0 grid-cols-1 gap-6 min-[1025px]:max-w-none min-[1025px]:grid-cols-[minmax(600px,1fr)_minmax(0,1fr)] min-[1025px]:items-start">
            <div className="flex min-w-0 flex-col gap-6 min-[1025px]:order-2">
              <TradingViewWidget
                widget="tv-technical-analysis"
                options={TECHNICAL_ANALYSIS_OPTIONS(tradingViewSymbol)}
                className="h-[440px]"
              />

              {/* ETFs have no news here and only two sections of financials, so one short row holds everything. */}
              {!isFund && (
                <TradingViewWidget
                  widget="tv-news-feed"
                  options={STOCK_NEWS_OPTIONS(tradingViewSymbol)}
                  className="h-[496px]"
                />
              )}
            </div>

            <div className="min-w-0 min-[1025px]:order-1">
              {/* One column of sections until the widget itself is 600px wide, then two. The grid keeps it that wide on desktop. */}
              <TradingViewWidget
                widget="tv-fundamental-data"
                options={FINANCIALS_OPTIONS(tradingViewSymbol)}
                className={isFund ? 'h-[440px]' : 'h-[1760px] @min-[600px]:h-[960px]'}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
