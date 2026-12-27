'use client';

import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { ArrowDown, ArrowUp, Newspaper } from 'lucide-react';
import { addToWatchlist, removeFromWatchlist, updateWatchlistNewsPreference } from '@/lib/actions/watchlist.actions';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import SearchCommand from './SearchCommand';
import StockLogo from './StockLogo';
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

const renderPrice = (stock: StockWithData) => renderNumber(stock.currentPrice, (value) => value.toFixed(2));

const renderPercent = (value?: number) => (
  <span className={value ? (value > 0 ? 'watchlist-up' : 'watchlist-down') : undefined}>
    {renderNumber(value, (number) => `${number > 0 ? '+' : ''}${number.toFixed(2)}%`)}
  </span>
);

/** Where the price sits between its lowest and highest of the past year, from 0 to 1. */
const getRangePosition = ({ currentPrice, yearLow, yearHigh }: StockWithData) => {
  if (!currentPrice || !yearLow || !yearHigh || yearHigh <= yearLow) return undefined;
  return Math.min(1, Math.max(0, (currentPrice - yearLow) / (yearHigh - yearLow)));
};

const renderRange = (stock: StockWithData) => {
  const position = getRangePosition(stock);
  if (position === undefined) return renderNumber(undefined, String);

  return (
    <div className="watchlist-range">
      <div className="watchlist-range-track">
        <span className="watchlist-range-dot" style={{ left: `${position * 100}%` }} />
      </div>
      <div className="mt-[7px] flex justify-between text-xs text-gray-500">
        <span>{stock.yearLow?.toFixed(2)}</span>
        <span>{stock.yearHigh?.toFixed(2)}</span>
      </div>
    </div>
  );
};

type Column = {
  key: string;
  label: string;
  /** Hides the column on screens too narrow for it. */
  className?: string;
  getValue: (stock: StockWithData) => number | undefined;
  render: (stock: StockWithData) => ReactNode;
};

const TODAY: Column = {
  key: 'today',
  label: 'Today',
  className: 'hidden md:table-cell',
  getValue: (stock) => stock.changePercent,
  render: (stock) => renderPercent(stock.changePercent),
};

const PRICE: Column = {
  key: 'price',
  label: 'Price',
  getValue: (stock) => stock.currentPrice,
  render: (stock) => (
    <>
      {renderPrice(stock)}
      <span className="mt-0.5 block text-[13px] md:hidden">{renderPercent(stock.changePercent)}</span>
    </>
  ),
};

const COLUMNS: Column[] = [
  PRICE,
  TODAY,
  {
    key: 'fiveDay',
    label: '5D',
    className: 'hidden lg:table-cell',
    getValue: (stock) => stock.fiveDayReturn,
    render: (stock) => renderPercent(stock.fiveDayReturn),
  },
  {
    key: 'yearToDate',
    label: 'YTD',
    className: 'hidden lg:table-cell',
    getValue: (stock) => stock.yearToDateReturn,
    render: (stock) => renderPercent(stock.yearToDateReturn),
  },
  {
    key: 'oneYear',
    label: '1Y',
    className: 'hidden md:table-cell',
    getValue: (stock) => stock.oneYearReturn,
    render: (stock) => renderPercent(stock.oneYearReturn),
  },
  {
    key: 'range',
    label: '52-week range',
    className: 'hidden lg:table-cell',
    getValue: getRangePosition,
    render: renderRange,
  },
  {
    key: 'marketCap',
    label: 'Market cap',
    className: 'hidden xl:table-cell',
    getValue: (stock) => stock.marketCap,
    render: (stock) => renderNumber(stock.marketCap, formatMarketCap),
  },
  {
    key: 'peRatio',
    label: 'P/E',
    className: 'hidden xl:table-cell',
    getValue: (stock) => stock.peRatio,
    render: (stock) => renderNumber(stock.peRatio, (value) => value.toFixed(1)),
  },
];

const COMPANY_KEY = 'company';

type SortState = { key: string; direction: 'asc' | 'desc' };

const sortStocks = (stocks: StockWithData[], { key, direction }: SortState) => {
  const multiplier = direction === 'asc' ? 1 : -1;
  const getValue = COLUMNS.find((column) => column.key === key)?.getValue;

  return [...stocks].sort((a, b) => {
    if (!getValue) return a.company.localeCompare(b.company) * multiplier;

    const aValue = getValue(a);
    const bValue = getValue(b);
    // Stocks without a value go last in both directions.
    if (aValue === undefined || bValue === undefined) {
      return Number(aValue === undefined) - Number(bValue === undefined);
    }
    return (aValue - bValue) * multiplier;
  });
};

/** "5 stocks · 4 up, 1 down · Prices from Dec 24" */
const getSummary = (stocks: StockWithData[]) => {
  const up = stocks.filter((stock) => (stock.changePercent ?? 0) > 0).length;
  const down = stocks.filter((stock) => (stock.changePercent ?? 0) < 0).length;
  const priceTime = Math.max(0, ...stocks.map((stock) => stock.priceTime ?? 0));
  const parts = [`${stocks.length} ${stocks.length === 1 ? 'stock' : 'stocks'}`, `${up} up, ${down} down`];

  if (priceTime) {
    const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' });
    parts.push(`Prices from ${date.format(new Date(priceTime * 1000))}`);
  }

  return parts.join(' · ');
};

const Watchlist = ({ initialStocks, news, userId }: WatchlistProps) => {
  const [stocks, setStocks] = useState(initialStocks);
  const [removingSymbol, setRemovingSymbol] = useState<string | null>(null);
  const [updatingNewsSymbol, setUpdatingNewsSymbol] = useState<string | null>(null);
  const [sortState, setSortState] = useState<SortState | null>(null);

  const [prevInitialStocks, setPrevInitialStocks] = useState(initialStocks);
  if (initialStocks !== prevInitialStocks) {
    setPrevInitialStocks(initialStocks);
    setStocks(initialStocks);
  }

  const sortedStocks = sortState ? sortStocks(stocks, sortState) : stocks;

  const handleSort = (key: string) => {
    setSortState((prev) => {
      if (prev?.key === key) return { key, direction: prev.direction === 'desc' ? 'asc' : 'desc' };
      // Names start at A, numbers at the highest.
      return { key, direction: key === COMPANY_KEY ? 'asc' : 'desc' };
    });
  };

  const renderSortButton = (key: string, label: string) => {
    const isActive = sortState?.key === key;
    const SortIcon = sortState?.direction === 'asc' ? ArrowUp : ArrowDown;

    return (
      <button
        type="button"
        onClick={() => handleSort(key)}
        className={cn('watchlist-sort-btn', isActive && 'text-gray-100')}
      >
        {label}
        {isActive && <SortIcon className="h-3.5 w-3.5" aria-hidden="true" />}
      </button>
    );
  };

  const getAriaSort = (key: string) => {
    if (sortState?.key !== key) return undefined;
    return sortState.direction === 'asc' ? 'ascending' : 'descending';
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

  /** Puts a stock back where it was in the list. */
  const restoreStock = (stock: StockWithData, index: number) => {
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

    setRemovingSymbol(symbol);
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

  return (
    <div className="flex w-full flex-col gap-10">
      <section>
        <div className="watchlist-header">
          <div>
            <h1 className="watchlist-title">Watchlist</h1>
            <p className="mt-1 text-sm text-gray-500">{getSummary(stocks)}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {sortState && (
              <button type="button" onClick={() => setSortState(null)} className="watchlist-reset-btn">
                Reset
              </button>
            )}
            <SearchCommand
              label="Add Stock"
              userId={userId}
              watchlistSymbols={stocks.map((stock) => stock.symbol)}
              onWatchlistToggle={handleSearchWatchlistToggle}
            />
          </div>
        </div>

        <div className="watchlist-panel">
          <table className="watchlist-table">
            <thead>
              <tr>
                <th aria-sort={getAriaSort(COMPANY_KEY)}>{renderSortButton(COMPANY_KEY, 'Company')}</th>
                {COLUMNS.map((column) => (
                  <th key={column.key} className={column.className} aria-sort={getAriaSort(column.key)}>
                    {renderSortButton(column.key, column.label)}
                    {/* On phones, today's change sits under the price, so its sort button joins the price's. */}
                    {column === PRICE && (
                      <span className="ml-2 md:hidden">{renderSortButton(TODAY.key, TODAY.label)}</span>
                    )}
                  </th>
                ))}
                <th>
                  <span className="sr-only">News and remove</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedStocks.map((stock) => {
                const { symbol, company, logo } = stock;
                const isNewsOn = stock.newsEnabled !== false;

                return (
                  <tr key={symbol}>
                    <td>
                      <Link href={`/stocks/${encodeURIComponent(symbol)}`} className="watchlist-company">
                        <StockLogo symbol={symbol} logo={logo} size={32} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium" title={company}>{company}</span>
                          <span className="block text-[13px] text-gray-500">{symbol}</span>
                        </span>
                      </Link>
                    </td>
                    {COLUMNS.map((column) => (
                      <td key={column.key} className={column.className}>{column.render(stock)}</td>
                    ))}
                    <td>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => void handleNewsToggle(stock)}
                          disabled={updatingNewsSymbol === symbol}
                          aria-pressed={isNewsOn}
                          className={cn('watchlist-icon-btn', isNewsOn && 'watchlist-icon-btn-active')}
                          title={isNewsOn ? 'Hide from news' : 'Show in news'}
                          aria-label={`Show ${symbol} in news`}
                        >
                          <Newspaper className="h-[18px] w-[18px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRemove(stock)}
                          disabled={removingSymbol === symbol}
                          className="watchlist-icon-btn watchlist-icon-btn-active"
                          title="Remove from watchlist"
                          aria-label={`Remove ${symbol} from watchlist`}
                        >
                          <span className="watchlist-star" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <WatchlistNews stocks={stocks.filter((stock) => stock.newsEnabled !== false)} initialNews={news} />
    </div>
  );
};

export default Watchlist;
