'use client';

import Link from 'next/link';
import { type ReactNode, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronRight, Trash2 } from 'lucide-react';
import { addToWatchlist, removeFromWatchlist, updateWatchlistNewsPreference } from '@/lib/actions/watchlist.actions';
import { MINI_CHART_OPTIONS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import SearchCommand from './SearchCommand';
import TickerTag from './TickerTag';
import TradingViewWidget from './TradingViewWidget';
import WatchlistNews from './WatchlistNews';

interface WatchlistProps {
  initialStocks: StockWithData[];
  news: MarketNewsArticle[];
  userId: string;
}

const formatMarketCap = (millions: number) => {
  if (millions >= 1_000_000) return `${(millions / 1_000_000).toFixed(2)}T`;
  if (millions >= 1_000) return `${(millions / 1_000).toFixed(1)}B`;
  return `${millions.toFixed(0)}M`;
};

const renderNumber = (value: number | undefined, format: (value: number) => string) =>
  value === undefined ? <span className="text-gray-500">–</span> : format(value);

/** Stocks under $1 move by fractions of a cent, so they show four decimals. */
const formatPrice = (value: number, price = value) =>
  value.toLocaleString('en-US', {
    minimumFractionDigits: price < 1 ? 4 : 2,
    maximumFractionDigits: price < 1 ? 4 : 2,
  });

const withSign = (value: number, text: string) => (value > 0 ? `+${text}` : text);

const renderChange = ({ change, changePercent, currentPrice }: StockWithData) => {
  if (change === undefined || changePercent === undefined) return renderNumber(undefined, String);

  return (
    <span className={cn('flex justify-end gap-2', change > 0 && 'watchlist-up', change < 0 && 'watchlist-down')}>
      <span>{withSign(change, formatPrice(change, currentPrice))}</span>
      <span>{withSign(changePercent, `${changePercent.toFixed(2)}%`)}</span>
    </span>
  );
};

/** Where the price sits between its lowest and highest of the past year, from 0 to 1. */
const getRangePosition = ({ currentPrice, yearLow, yearHigh }: StockWithData) => {
  if (!currentPrice || !yearLow || !yearHigh || yearHigh <= yearLow) return undefined;
  return Math.min(1, Math.max(0, (currentPrice - yearLow) / (yearHigh - yearLow)));
};

const renderRange = (stock: StockWithData) => {
  const position = getRangePosition(stock);
  if (position === undefined) return renderNumber(undefined, String);

  return (
    <span className="flex items-center gap-2.5">
      {renderNumber(stock.yearLow, formatPrice)}
      <span className="watchlist-range-track">
        <span className="watchlist-range-dot" style={{ left: `${position * 100}%` }} />
      </span>
      {renderNumber(stock.yearHigh, formatPrice)}
    </span>
  );
};

const STATS: { label: string; render: (stock: StockWithData) => ReactNode }[] = [
  { label: 'Market cap', render: (stock) => renderNumber(stock.marketCap, formatMarketCap) },
  { label: 'P/E', render: (stock) => renderNumber(stock.peRatio, (value) => value.toFixed(1)) },
  { label: '52-week range', render: renderRange },
];

// TradingView's names for the chart's time ranges, and the labels its own widgets use
const TIME_FRAMES = [
  ['1D', '1D'],
  ['1M', '1M'],
  ['3M', '3M'],
  ['YTD', 'YTD'],
  ['12M', '1Y'],
  ['60M', '5Y'],
  ['ALL', 'All'],
];

const SORT_VALUES = {
  symbol: (stock: StockWithData) => stock.symbol,
  price: (stock: StockWithData) => stock.currentPrice,
  change: (stock: StockWithData) => stock.changePercent,
};

type SortKey = keyof typeof SORT_VALUES;
type SortState = { key: SortKey; direction: 'asc' | 'desc' };

const sortStocks = (stocks: StockWithData[], { key, direction }: SortState) => {
  const multiplier = direction === 'asc' ? 1 : -1;
  const getValue = SORT_VALUES[key];

  return [...stocks].sort((a, b) => {
    const aValue = getValue(a);
    const bValue = getValue(b);
    // Stocks without a value go last in both directions.
    if (aValue === undefined || bValue === undefined) {
      return Number(aValue === undefined) - Number(bValue === undefined);
    }
    if (typeof aValue === 'string' || typeof bValue === 'string') {
      return String(aValue).localeCompare(String(bValue)) * multiplier;
    }
    return (aValue - bValue) * multiplier;
  });
};

const Watchlist = ({ initialStocks, news, userId }: WatchlistProps) => {
  const [stocks, setStocks] = useState(initialStocks);
  const [removingSymbol, setRemovingSymbol] = useState<string | null>(null);
  const [updatingNewsSymbol, setUpdatingNewsSymbol] = useState<string | null>(null);
  const [sortState, setSortState] = useState<SortState | null>(null);
  const [selectedSymbol, setSelectedSymbol] = useState<string>();
  const [timeFrame, setTimeFrame] = useState('12M');
  const chartRef = useRef<HTMLDivElement>(null);

  const [prevInitialStocks, setPrevInitialStocks] = useState(initialStocks);
  if (initialStocks !== prevInitialStocks) {
    setPrevInitialStocks(initialStocks);
    setStocks(initialStocks);
  }

  const sortedStocks = sortState ? sortStocks(stocks, sortState) : stocks;
  const selectedStock = stocks.find((stock) => stock.symbol === selectedSymbol) ?? sortedStocks[0];

  const handleSelect = (symbol: string) => {
    setSelectedSymbol(symbol);
    // On smaller screens the chart sits above the list, so a tap far down would change it out of sight.
    if (!window.matchMedia('(min-width: 1024px)').matches) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      chartRef.current?.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  };

  const handleSort = (key: SortKey) => {
    setSortState((prev) => {
      if (prev?.key === key) return { key, direction: prev.direction === 'desc' ? 'asc' : 'desc' };
      // Symbols start at A, numbers at the highest.
      return { key, direction: key === 'symbol' ? 'asc' : 'desc' };
    });
  };

  const renderSortButton = (key: SortKey, label: string) => {
    const direction = sortState?.key === key ? sortState.direction : undefined;
    const SortIcon = direction === 'asc' ? ArrowUp : ArrowDown;

    return (
      <button
        type="button"
        onClick={() => handleSort(key)}
        className={cn('watchlist-sort-btn', direction && 'text-gray-100')}
      >
        {label}
        {direction && (
          <>
            <SortIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">{direction === 'asc' ? 'ascending' : 'descending'}</span>
          </>
        )}
      </button>
    );
  };

  const setNewsEnabled = (symbol: string, newsEnabled: boolean) => {
    setStocks((prev) => prev.map((stock) => (stock.symbol === symbol ? { ...stock, newsEnabled } : stock)));
  };

  const handleNewsToggle = async ({ symbol, newsEnabled }: StockWithData) => {
    const nextEnabled = newsEnabled === false;

    setUpdatingNewsSymbol(symbol);
    setNewsEnabled(symbol, nextEnabled);

    const result = await updateWatchlistNewsPreference(symbol, nextEnabled);

    if (!result.success) {
      setNewsEnabled(symbol, !nextEnabled);
      toast.error(result.error || 'Failed to update news preference');
    }

    setUpdatingNewsSymbol(null);
  };

  /** Puts a stock back where it was in the list, and shows it again. */
  const restoreStock = (stock: StockWithData, index: number) => {
    setSelectedSymbol(stock.symbol);
    setStocks((prev) =>
      prev.some((item) => item.symbol === stock.symbol) ? prev : prev.toSpliced(index, 0, stock)
    );
  };

  const handleUndoRemove = async (stock: StockWithData, index: number) => {
    const result = await addToWatchlist(stock.symbol, stock.company);

    if (!result.success) {
      toast.error(result.error || 'Failed to add to watchlist');
      return;
    }

    restoreStock(stock, index);
    // Stocks are added with news on.
    if (stock.newsEnabled === false) await updateWatchlistNewsPreference(stock.symbol, false);
  };

  const handleRemove = async (stock: StockWithData) => {
    if (removingSymbol) return;

    const { symbol } = stock;
    const index = stocks.findIndex((item) => item.symbol === symbol);

    const sortedIndex = sortedStocks.indexOf(stock);

    setRemovingSymbol(symbol);
    setSelectedSymbol((sortedStocks[sortedIndex + 1] ?? sortedStocks[sortedIndex - 1])?.symbol);
    setStocks((prev) => prev.filter((item) => item.symbol !== symbol));

    const result = await removeFromWatchlist(symbol);

    if (result.success) {
      toast.success(`Removed ${symbol}`, {
        action: { label: 'Undo', onClick: () => void handleUndoRemove(stock, index) },
      });
    } else {
      restoreStock(stock, index);
      toast.error(result.error || 'Failed to remove from watchlist');
    }

    setRemovingSymbol(null);
  };

  const handleSearchWatchlistToggle = (stock: StockWithWatchlistStatus, isAdded: boolean) => {
    const symbol = stock.symbol.toUpperCase();

    setStocks((prev) => {
      if (!isAdded) return prev.filter((item) => item.symbol !== symbol);
      if (prev.some((item) => item.symbol === symbol)) return prev;

      return [{ userId, symbol, company: stock.name || symbol, addedAt: new Date(), newsEnabled: true }, ...prev];
    });
  };

  if (stocks.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="mb-4">
          <h3 className="text-xl font-semibold text-white mb-2">
            Your watchlist is empty
          </h3>
          <p className="text-gray-400">
            Search for stocks and add them to your watchlist to track their performance
          </p>
        </div>
      </div>
    );
  }

  const { symbol, company, newsEnabled } = selectedStock;

  return (
    <div className="flex w-full flex-col gap-10">
      <section>
        <div className="watchlist-header">
          <h1 className="watchlist-title">Watchlist</h1>
          <div className="flex shrink-0 items-center gap-2">
            <SearchCommand
              label="Add Stock"
              userId={userId}
              watchlistSymbols={stocks.map((stock) => stock.symbol)}
              onWatchlistToggle={handleSearchWatchlistToggle}
            />
            <button
              type="button"
              onClick={() => setSortState(null)}
              disabled={!sortState}
              className="search-btn watchlist-reset-btn"
              title="Reset order"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="watchlist-panel">
          <div className="watchlist-list scrollbar-hide-default">
            <div className="watchlist-list-header">
              {renderSortButton('symbol', 'Symbol')}
              <div className="flex gap-3.5">
                {renderSortButton('price', 'Price')}
                {renderSortButton('change', 'Change')}
              </div>
            </div>
            <ul>
              {sortedStocks.map((stock) => (
                <li key={stock.symbol}>
                  <button
                    type="button"
                    onClick={() => handleSelect(stock.symbol)}
                    aria-current={stock.symbol === symbol}
                    className="watchlist-item"
                  >
                    <span className="min-w-0">
                      <TickerTag symbol={stock.symbol} tradingViewSymbol={stock.tradingViewSymbol} />
                      <span className="watchlist-item-company">{stock.company}</span>
                    </span>
                    <span className="text-right">
                      <span className="block font-medium">{renderNumber(stock.currentPrice, formatPrice)}</span>
                      <span className="block text-[13px] leading-5">{renderChange(stock)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="watchlist-details">
            <div ref={chartRef} className="flex min-h-0 scroll-mt-[86px] flex-col lg:flex-1">
              <div className="flex items-center justify-between gap-4">
                <h2 className="min-w-0 text-lg font-semibold md:text-xl">
                  <Link href={`/stocks/${encodeURIComponent(symbol)}`} className="watchlist-company" title={company}>
                    <span className="truncate">{company}</span>
                    <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
                  </Link>
                </h2>
                <div className="flex shrink-0 items-center">
                  <label className="flex cursor-pointer items-center gap-2.5 p-2 text-sm">
                    <input
                      type="checkbox"
                      checked={newsEnabled !== false}
                      onChange={() => void handleNewsToggle(selectedStock)}
                      disabled={updatingNewsSymbol === symbol}
                      className="watchlist-news-checkbox"
                    />
                    <span><span className="max-md:sr-only">Show in </span><span className="max-md:capitalize">news</span></span>
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleRemove(selectedStock)}
                    disabled={removingSymbol !== null}
                    className="watchlist-remove-btn"
                    title="Remove from watchlist"
                    aria-label={`Remove ${symbol} from watchlist`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="watchlist-chart">
                <TradingViewWidget
                  widget="tv-mini-chart"
                  options={{
                    ...MINI_CHART_OPTIONS(selectedStock.tradingViewSymbol ?? symbol),
                    'time-frame': timeFrame,
                  }}
                  className="market-overview-widget h-full"
                />
              </div>
            </div>

            <div className="watchlist-time-frames" role="group" aria-label="Chart time range">
              {TIME_FRAMES.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setTimeFrame(value)}
                  aria-pressed={value === timeFrame}
                  className="watchlist-time-frame"
                >
                  {label}
                </button>
              ))}
            </div>

            <dl className="watchlist-stats">
              {STATS.map(({ label, render }) => (
                <div key={label}>
                  <dt className="text-[13px] text-gray-500">{label}</dt>
                  <dd className="font-medium">{render(selectedStock)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <WatchlistNews stocks={stocks.filter((stock) => stock.newsEnabled !== false)} initialNews={news} />
    </div>
  );
};

export default Watchlist;
