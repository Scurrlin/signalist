import StockDetailsClient from '@/components/StockDetailsClient';
import MarketFooter from '@/components/MarketFooter';
import Waveform from '@/components/Waveform';
import { Change, price } from '@/components/Quote';
import WatchlistButton from '@/components/WatchlistButton';
import SearchCommand from '@/components/SearchCommand';
import { getServerSession } from '@/lib/better-auth/session';
import { getCurrentWatchlistSymbols } from '@/lib/actions/watchlist.actions';
import { getStockDetails } from '@/lib/stock-details';

export default async function StockDetails({ params }: StockDetailsPageProps) {
  const symbol = (await params).symbol.toUpperCase();
  const [details, session, saved] = await Promise.all([
    getStockDetails(symbol), getServerSession(), getCurrentWatchlistSymbols(),
  ]);
  const { stock, profile, exchange, tradingViewSymbol, isUnavailable, isFund } = details;
  const userId = session?.user?.id;

  return (
    <>
      <div className="page-heading">
        <Waveform />
        <div className="min-w-0">
          <h1 className="research-title">
            <SearchCommand renderAs="research" label={symbol} userId={userId} />
            <span className="truncate" title={stock.company}>{stock.company}</span>
          </h1>
          <div className="research-price">
            {stock.currentPrice && <>
              <strong>{price(stock.currentPrice)}</strong>
              <Change percent={stock.changePercent} amount={stock.change} />
            </>}
            <span className={stock.currentPrice ? 'max-sm:hidden' : undefined}>
              {[exchange, profile?.currency ?? 'USD'].filter(Boolean).join(' · ')}
            </span>
          </div>
        </div>
        {(!isUnavailable || saved.includes(symbol)) && <WatchlistButton symbol={symbol} company={stock.company}
          saved={saved.includes(symbol)} guest={!userId} />}
      </div>
      {isUnavailable ? (
        <section className="panel grid min-h-[400px] place-content-center gap-2 p-6 text-center">
          <h2 className="text-xl font-semibold">{symbol} isn&apos;t available</h2>
          <p className="text-gray-400">Charts and data cover stocks and ETFs listed in the US.</p>
        </section>
      ) : (
        <StockDetailsClient key={symbol} symbol={symbol} company={stock.company} exchange={exchange} profile={profile}
          tradingViewSymbol={tradingViewSymbol} isFund={isFund} />
      )}
      <MarketFooter symbol={tradingViewSymbol} charts />
    </>
  );
}
