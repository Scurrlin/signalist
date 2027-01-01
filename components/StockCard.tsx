import Link from 'next/link';
import { ChartCandlestick } from 'lucide-react';
import WatchlistButton from './WatchlistButton';
import { Change, price, Sparkline } from './Quote';

type Props = {
  stock: StockSnapshot;
  saved: boolean;
  guest: boolean;
};

export default function StockCard({ stock, saved, guest }: Props) {
  const { symbol, company, currentPrice, changePercent, curve } = stock;
  return (
    <article className="panel stock-card">
      <Link href={`/stocks/${encodeURIComponent(symbol)}`} className="card-link">
        <div className="card-name">
          <h2>{symbol}</h2>
          <span className="truncate" title={company}>{company}</span>
        </div>
        <div className="card-price">
          {currentPrice ? <><strong>{price(currentPrice)}</strong><Change percent={changePercent} /></>
            : <span className="text-gray-500">Price unavailable</span>}
        </div>
        <Sparkline curve={curve} change={changePercent} />
        <span className="view-research"><ChartCandlestick size={16} aria-hidden />View research</span>
      </Link>
      <WatchlistButton compact symbol={symbol} company={company} saved={saved} guest={guest} />
    </article>
  );
}
