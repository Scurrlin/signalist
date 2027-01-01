import { ArrowUpRight } from 'lucide-react';

export default function MarketFooter({ symbol, charts = false }: { symbol?: string; charts?: boolean }) {
  return (
    <footer className="market-footer">
      <span>{charts ? 'Market data by TradingView' : 'Finnhub · Estimated 1Y trends'}</span>
      <a href={symbol ? `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(symbol)}` : 'https://www.tradingview.com/markets/stocks-usa/'}
        target="_blank" rel="noopener noreferrer">
        View on TradingView <ArrowUpRight size={14} aria-hidden />
      </a>
    </footer>
  );
}
