'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ReactNode, type TransitionEvent, useRef, useState, useTransition } from 'react';
import { ChevronRight, Plus, Trash2 } from 'lucide-react';
import { addToWatchlist, removeFromWatchlist, resetWatchlistNews, updateWatchlistNewsPreference } from '@/lib/actions/watchlist.actions';
import { MINI_CHART_OPTIONS, SUGGESTED_STOCKS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { showRemovedToast, toFailedResult } from '@/lib/watchlist-toasts';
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
  if (millions >= 1_000_000) return `$${(millions / 1_000_000).toFixed(2)}T`;
  if (millions >= 1_000) return `$${(millions / 1_000).toFixed(1)}B`;
  return `$${millions.toFixed(0)}M`;
};

const renderNumber = (value: number | undefined, format: (value: number) => ReactNode) =>
  value === undefined ? <span className="text-gray-500">–</span> : format(value);

const formatDollars = (value: number, decimals: number) =>
  value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

/** Stocks under $1 move by fractions of a cent, so they show four decimals. */
const formatPrice = (value: number) => formatDollars(value, value < 1 ? 4 : 2);

const formatVolume = (millions: number) =>
  (millions * 1_000_000).toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 1 });

const formatEarningsDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

const withSign = (value: number, text: string) => (value > 0 ? `+${text}` : text);

/** Figures of 1,000 or more drop their decimals, so the stats' columns fit. */
const getDecimals = (value: number, decimals: number) => (Math.abs(value) >= 1000 ? 0 : decimals);

const formatPercent = (value: number, decimals: number) => `${value.toFixed(getDecimals(value, decimals))}%`;

const renderPercent = (percent: number | undefined, decimals: number) => renderNumber(percent, (value) => (
  <span className={cn(value > 0 && 'watchlist-up', value < 0 && 'watchlist-down')}>
    {withSign(value, formatPercent(value, decimals))}
  </span>
));

const RETURNS = [
  { label: '1 week', key: 'weekReturn' },
  { label: '3 months', key: 'threeMonthReturn' },
  { label: '1 year', key: 'yearReturn' },
] as const;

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

const STATS: { label: string; className?: string; render: (stock: StockWithData) => ReactNode }[] = [
  { label: 'Market cap', render: (stock) => renderNumber(stock.marketCap, formatMarketCap) },
  { label: 'P/E', render: (stock) => renderNumber(stock.peRatio, (value) => value.toFixed(1)) },
  { label: 'EPS', render: (stock) => renderNumber(stock.eps, (value) => formatDollars(value, getDecimals(value, 2))) },
  { label: 'Avg volume', render: (stock) => renderNumber(stock.averageVolume, formatVolume) },
  { label: 'Beta', render: (stock) => renderNumber(stock.beta, (value) => value.toFixed(2)) },
  { label: 'Dividend', render: (stock) => renderNumber(stock.dividendYield, (value) => `${value.toFixed(2)}%`) },
  { label: 'Sales growth', render: (stock) => renderNumber(stock.salesGrowth, (value) => formatPercent(value, 1)) },
  { label: 'Profit margin', render: (stock) => renderNumber(stock.profitMargin, (value) => formatPercent(value, 1)) },
  { label: 'P/S', render: (stock) => renderNumber(stock.priceToSales, (value) => value.toFixed(1)) },
  { label: '52-week range', className: 'col-span-full', render: renderRange },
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

/** Shorter lists are filled to this many rows with popular stocks. */
const MIN_ROWS = 5;

const isWideScreen = () => window.matchMedia('(min-width: 1024px)').matches;

const scrollIntoView = (element: HTMLElement | null) => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  element?.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
};

const Watchlist = ({ initialStocks, news, userId }: WatchlistProps) => {
  const [stocks, setStocks] = useState(initialStocks);
  const [removingSymbol, setRemovingSymbol] = useState<string | null>(null);
  const [updatingNewsSymbol, setUpdatingNewsSymbol] = useState<string | null>(null);
  const [selectedSymbol, setSelectedSymbol] = useState<string>();
  const [timeFrame, setTimeFrame] = useState('12M');
  const [addingSymbol, setAddingSymbol] = useState<string | null>(null);
  const [isRefreshing, startRefresh] = useTransition();
  const chartRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const [prevInitialStocks, setPrevInitialStocks] = useState(initialStocks);
  if (initialStocks !== prevInitialStocks) {
    setPrevInitialStocks(initialStocks);
    setStocks(initialStocks);
  }

  const selectedStock: StockWithData | undefined =
    stocks.find((stock) => stock.symbol === selectedSymbol) ?? stocks[0];
  const suggestions = SUGGESTED_STOCKS
    .filter(({ symbol }) => !stocks.some((stock) => stock.symbol === symbol))
    .slice(0, Math.max(0, MIN_ROWS - stocks.length));

  const handleSelect = (symbol: string) => {
    setSelectedSymbol(symbol);
    // On smaller screens the chart sits above the list, so a tap far down would change it out of sight.
    if (!isWideScreen()) scrollIntoView(chartRef.current);
  };

  /** Beside the chart, the list scrolls, so stats near its bottom edge could open out of sight. */
  const handleStatsTransitionEnd = ({ target, currentTarget }: TransitionEvent<HTMLDivElement>) => {
    if (target === currentTarget && !currentTarget.inert && isWideScreen()) scrollIntoView(currentTarget);
  };

  const setNewsEnabled = (symbol: string, newsEnabled: boolean) => {
    setStocks((prev) => prev.map((stock) => (stock.symbol === symbol ? { ...stock, newsEnabled } : stock)));
  };

  const handleNewsToggle = async ({ symbol, newsEnabled }: StockWithData) => {
    const nextEnabled = newsEnabled === false;

    setUpdatingNewsSymbol(symbol);
    setNewsEnabled(symbol, nextEnabled);

    const result = await updateWatchlistNewsPreference(symbol, nextEnabled).catch(toFailedResult);

    if (!result.success) {
      setNewsEnabled(symbol, !nextEnabled);
      toast.error(result.error || 'Failed to update news preference');
    }

    setUpdatingNewsSymbol(null);
  };

  const handleNewsReset = async () => {
    const offSymbols = stocks.filter((stock) => stock.newsEnabled === false).map((stock) => stock.symbol);

    setStocks((prev) => prev.map((stock) => ({ ...stock, newsEnabled: true })));

    const result = await resetWatchlistNews().catch(toFailedResult);

    if (!result.success) {
      offSymbols.forEach((symbol) => setNewsEnabled(symbol, false));
      toast.error(result.error || 'Failed to reset news');
    }
  };

  /** Puts a stock back where it was in the list, and shows it again. */
  const restoreStock = (stock: StockWithData, index: number) => {
    setSelectedSymbol(stock.symbol);
    setStocks((prev) =>
      prev.some((item) => item.symbol === stock.symbol) ? prev : prev.toSpliced(index, 0, stock)
    );
  };

  const handleRemove = async (stock: StockWithData) => {
    if (removingSymbol) return;

    const { symbol } = stock;
    const index = stocks.findIndex((item) => item.symbol === symbol);

    setRemovingSymbol(symbol);
    setSelectedSymbol((stocks[index + 1] ?? stocks[index - 1])?.symbol);
    setStocks((prev) => prev.filter((item) => item.symbol !== symbol));

    const result = await removeFromWatchlist(symbol).catch(toFailedResult);

    if (result.success) {
      showRemovedToast(stock, () => restoreStock(stock, index));
    } else {
      restoreStock(stock, index);
      toast.error(result.error || 'Failed to remove from watchlist');
    }

    setRemovingSymbol(null);
  };

  const addStock = (symbol: string, company: string, tradingViewSymbol?: string) => {
    setStocks((prev) =>
      prev.some((item) => item.symbol === symbol)
        ? prev
        : [{ userId, symbol, tradingViewSymbol, company, addedAt: new Date(), newsEnabled: true }, ...prev]
    );
  };

  const handleSearchWatchlistToggle = (stock: StockWithWatchlistStatus, isAdded: boolean) => {
    const symbol = stock.symbol.toUpperCase();

    if (isAdded) addStock(symbol, stock.name || symbol);
    else setStocks((prev) => prev.filter((item) => item.symbol !== symbol));
  };

  const handleAddSuggested = async ({ symbol, name, tradingViewSymbol }: (typeof SUGGESTED_STOCKS)[number]) => {
    setAddingSymbol(symbol);

    const result = await addToWatchlist(symbol, name).catch(toFailedResult);

    if (result.success) {
      addStock(symbol, name, tradingViewSymbol);
      toast.success(`Added ${symbol}`);
      // Loads the new stock's price
      startRefresh(() => router.refresh());
    } else {
      toast.error(result.error || 'Failed to add to watchlist');
    }

    setAddingSymbol(null);
  };

  const renderSuggestions = () => suggestions.length > 0 && (
    <>
      <h3 className="px-2 pt-4 pb-1 text-[13px] text-gray-500">Popular</h3>
      <ul>
        {suggestions.map((stock) => (
          <li key={stock.symbol}>
            <button
              type="button"
              onClick={() => void handleAddSuggested(stock)}
              disabled={addingSymbol !== null || isRefreshing}
              className="watchlist-item items-center text-gray-500 hover:text-gray-100"
              aria-label={`Add ${stock.name} to watchlist`}
            >
              <span className="min-w-0">
                <TickerTag symbol={stock.symbol} tradingViewSymbol={stock.tradingViewSymbol} />
                <span className="watchlist-item-company">{stock.name}</span>
              </span>
              <Plus className="-mr-1 h-5 w-5" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </>
  );

  return (
    <div className="flex w-full flex-col gap-10">
      <section>
        <div className="watchlist-header">
          <h1 className="watchlist-title">Watchlist</h1>
          <SearchCommand
            userId={userId}
            watchlistSymbols={stocks.map((stock) => stock.symbol)}
            onWatchlistToggle={handleSearchWatchlistToggle}
          />
        </div>

        {selectedStock ? (
          <div className="watchlist-panel">
            <div className="watchlist-list scrollbar-hide-default">
              <ul className="watchlist-stocks">
                {stocks.map((stock) => (
                  <li key={stock.symbol} className="watchlist-stock">
                    <button
                      type="button"
                      onClick={() => handleSelect(stock.symbol)}
                      aria-current={stock.symbol === selectedStock.symbol}
                      className="watchlist-item"
                    >
                      <span className="min-w-0">
                        <TickerTag symbol={stock.symbol} tradingViewSymbol={stock.tradingViewSymbol} />
                        <span className="watchlist-item-company">{stock.company}</span>
                      </span>
                      <span className="text-right">
                        <span className="block font-medium">{renderNumber(stock.currentPrice, formatPrice)}</span>
                        <span className="block text-[13px] leading-5">{renderPercent(stock.changePercent, 2)}</span>
                      </span>
                    </button>
                    {/* Always here, so one stock's stats can close as the next one's open. */}
                    <div
                      className="watchlist-stats"
                      inert={stock.symbol !== selectedStock.symbol}
                      onTransitionEnd={handleStatsTransitionEnd}
                    >
                      <div className="watchlist-stats-grid">
                        <dl className="watchlist-returns">
                          {RETURNS.map(({ label, key }) => (
                            <div key={key}>
                              <dt className="text-[13px] leading-5 text-gray-500">{label}</dt>
                              <dd>{renderPercent(stock[key], 1)}</dd>
                            </div>
                          ))}
                        </dl>
                        <dl className="contents">
                          {STATS.map(({ label, className, render }) => (
                            <div key={label} className={className}>
                              <dt className="text-[13px] leading-5 text-gray-500">{label}</dt>
                              <dd>{render(stock)}</dd>
                            </div>
                          ))}
                          <div className="col-span-2 flex items-center gap-2">
                            <dt className="text-[13px] text-gray-500">Next earnings</dt>
                            <dd>{stock.nextEarnings ? formatEarningsDate(stock.nextEarnings) : renderNumber(undefined, String)}</dd>
                          </div>
                        </dl>
                        <button
                          type="button"
                          onClick={() => void handleRemove(stock)}
                          disabled={removingSymbol !== null || isRefreshing}
                          className="watchlist-remove-btn btn btn-danger"
                          aria-label={`Remove ${stock.symbol} from watchlist`}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              {renderSuggestions()}
            </div>

            <div ref={chartRef} className="watchlist-details">
              <div className="flex items-center justify-between gap-4 text-lg font-semibold md:text-xl">
                <h2 className="min-w-0">
                  <Link
                    href={`/stocks/${encodeURIComponent(selectedStock.symbol)}`}
                    className="watchlist-company"
                    title={selectedStock.company}
                  >
                    <span className="truncate">{selectedStock.company}</span>
                    <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
                  </Link>
                </h2>
                <p>{renderNumber(selectedStock.currentPrice, formatPrice)}</p>
              </div>

              <div className="watchlist-chart">
                <TradingViewWidget
                  widget="tv-mini-chart"
                  options={{
                    ...MINI_CHART_OPTIONS(selectedStock.tradingViewSymbol ?? selectedStock.symbol),
                    'time-frame': timeFrame,
                    'chart-only': true, // The company and price are above it
                  }}
                  className="market-overview-widget h-full"
                />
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
            </div>
          </div>
        ) : (
          <div className="watchlist-empty">
            <h2 className="text-xl font-semibold text-gray-100">Your watchlist is empty</h2>
            <p className="mt-1 text-gray-500">Add a stock to follow its price and news.</p>
            <div className="mx-auto mt-4 max-w-sm text-left">{renderSuggestions()}</div>
          </div>
        )}
      </section>

      {/* Stays mounted while the list is empty, so it loads news for the first stock added. */}
      <div hidden={stocks.length === 0}>
        <WatchlistNews
          stocks={stocks}
          initialNews={news}
          updatingSymbol={updatingNewsSymbol}
          onToggle={(stock) => void handleNewsToggle(stock)}
          onReset={() => void handleNewsReset()}
        />
      </div>
    </div>
  );
};

export default Watchlist;
