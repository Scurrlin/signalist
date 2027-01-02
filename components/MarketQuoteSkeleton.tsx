import { MARKET_FUNDS } from '@/lib/constants';

export default function MarketQuoteSkeleton() {
  return (
    <>
      <div className="hero-quote skeleton flex flex-col items-center" role="status" aria-label="Loading markets">
        <span className="my-1.5 h-4 w-48" />
        <div className="hero-value flex h-[1.14em] items-center">
          <span className="h-[0.82em] w-[3.4em]" />
        </div>
        <span className="my-1.5 h-4 w-44" />
      </div>
      <div className="hero-funds skeleton" aria-hidden="true">
        {MARKET_FUNDS.map(({ symbol, label }) => (
          <div key={symbol} className="hero-fund-button flex items-center">
            <span className="h-4 text-transparent">{label}</span>
          </div>
        ))}
      </div>
    </>
  );
}
