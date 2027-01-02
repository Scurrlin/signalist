import TradingViewWidget from '@/components/TradingViewWidget';
import StockDetailsClient from '@/components/StockDetailsClient';
import { StoriesSkeleton } from '@/components/DashboardSkeleton';
import { ChartSkeleton, FinancialsSkeleton, TechnicalSkeleton } from '@/components/StockSkeleton';
import WatchlistButton from '@/components/WatchlistButton';
import { getServerSession } from '@/lib/better-auth/session';
import { getCurrentWatchlistSymbols } from '@/lib/actions/watchlist.actions';
import { getStockDetails } from '@/lib/stock-details';
import { FINANCIALS_OPTIONS, MINI_CHART_OPTIONS, STOCK_NEWS_OPTIONS, TECHNICAL_ANALYSIS_OPTIONS } from '@/lib/constants';

export default async function StockDetails({ params }: StockDetailsPageProps) {
  const symbol = (await params).symbol.toUpperCase();
  const [details, session, saved] = await Promise.all([
    getStockDetails(symbol), getServerSession(), getCurrentWatchlistSymbols(),
  ]);
  const { company, tradingViewSymbol, isUnavailable, isFund } = details;
  const isSaved = saved.includes(symbol);

  return (
    <div className="flex min-h-screen px-2 pb-4 md:px-3 md:pb-5 lg:px-4 lg:pb-6">
      <section className="flex w-full flex-col gap-8">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <h1 className="min-w-0 text-xl font-semibold tracking-tight text-gray-100 md:text-2xl">{company}</h1>
            {(!isUnavailable || isSaved) && (
              <WatchlistButton symbol={symbol} company={company} saved={isSaved} guest={!session?.user?.id} />
            )}
          </div>

          {isUnavailable ? (
            <div className="panel grid min-h-[440px] place-content-center gap-2 px-5 text-center">
              <h2 className="text-xl font-semibold">{symbol} isn&apos;t available</h2>
              <p className="text-gray-400">Charts and data cover stocks and ETFs listed in the US.</p>
            </div>
          ) : (
            <>
              <TradingViewWidget widget="tv-mini-chart" options={MINI_CHART_OPTIONS(tradingViewSymbol)}
                className="h-[280px]" skeleton={<ChartSkeleton />} />
              <StockDetailsClient tradingViewSymbol={tradingViewSymbol} />
            </>
          )}
        </div>

        {!isUnavailable && (
          <div className="grid w-full grid-cols-1 gap-6 min-[1025px]:grid-cols-2">
            {/* ETFs have no news here and only two sections of financials. */}
            {!isFund && (
              <TradingViewWidget widget="tv-news-feed" options={STOCK_NEWS_OPTIONS(tradingViewSymbol)}
                className="h-[496px] min-[1025px]:h-[460px]" skeleton={<StoriesSkeleton compact />} />
            )}
            <div className="max-[1025px]:order-first">
              <TradingViewWidget widget="tv-technical-analysis" options={TECHNICAL_ANALYSIS_OPTIONS(tradingViewSymbol)}
                className="h-[460px]" skeleton={<TechnicalSkeleton />} />
            </div>
            <div className={isFund ? undefined : 'min-[1025px]:col-span-2'}>
              <TradingViewWidget widget="tv-fundamental-data" options={FINANCIALS_OPTIONS(tradingViewSymbol, isFund)}
                className={isFund ? 'h-[460px]' : 'min-h-24 aria-busy:min-h-[1740px] @3xl:aria-busy:min-h-[930px]'}
                skeleton={<FinancialsSkeleton isFund={isFund} />} />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
