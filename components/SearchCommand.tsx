"use client"

import { type KeyboardEvent, type MouseEvent, useEffect, useState } from "react"
import { CommandDialog, CommandEmpty, CommandInput, CommandList } from "@/components/ui/command"
import {CornerDownLeft, Loader2, Plus, TrendingUp} from "lucide-react";
import Link from "next/link";
import {searchStocksWithStatus} from "@/lib/actions/finnhub.actions";
import { addToWatchlist, getSearchDefaults, removeFromWatchlist } from "@/lib/actions/watchlist.actions";
import { showRemovedToast, toFailedResult } from "@/lib/watchlist-toasts";
import { toast } from "sonner";
import { usePathname, useRouter } from "next/navigation";

const toSymbolSet = (symbols: string[]) => new Set(symbols.map(symbol => symbol.toUpperCase()));

export default function SearchCommand({
  renderAs = 'button',
  label = 'Add stock',
  onSearchOpen,
  externalOpen,
  onExternalOpenChange,
  userId,
  isGuest = false,
  watchlistSymbols,
  onWatchlistToggle,
}: SearchCommandProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  
  // Use external state if provided, otherwise use internal state
  const open = externalOpen ?? internalOpen;
  const setOpen = onExternalOpenChange ?? setInternalOpen;
  const [searchTerm, setSearchTerm] = useState("")
  const [submittedQuery, setSubmittedQuery] = useState("")
  const [loading, setLoading] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [popularStocks, setPopularStocks] = useState<StockWithWatchlistStatus[] | null>(null);
  const [stocks, setStocks] = useState<StockWithWatchlistStatus[]>([]);
  const [updatingSymbol, setUpdatingSymbol] = useState<string | null>(null);
  const [trackedSymbols, setTrackedSymbols] = useState<Set<string>>(() => toSymbolSet(watchlistSymbols ?? []));
  const router = useRouter();
  const pathname = usePathname();

  const trimmedSearchTerm = searchTerm.trim();
  const isSearchMode = !!submittedQuery;
  const hasPendingSearch = !!trimmedSearchTerm && trimmedSearchTerm !== submittedQuery && !loading;
  const displayStocks = isSearchMode ? stocks : (popularStocks ?? []).slice(0, 10);
  const isLoadingList = loading || (!isSearchMode && popularStocks === null);
  const resultCount = displayStocks.length;
  const resultCountLabel = resultCount >= 11 ? '10+' : resultCount;
  // The watchlist page passes its live symbols; everywhere else they come from getSearchDefaults.
  const hasExternalSymbols = watchlistSymbols !== undefined;

  const [prevWatchlistSymbols, setPrevWatchlistSymbols] = useState(watchlistSymbols);
  if (watchlistSymbols !== prevWatchlistSymbols) {
    setPrevWatchlistSymbols(watchlistSymbols);
    if (watchlistSymbols) setTrackedSymbols(toSymbolSet(watchlistSymbols));
  }

  // Load popular stocks and the user's watchlist each time the dialog opens, so no page render waits on them.
  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    getSearchDefaults()
      .then((defaults) => {
        if (cancelled) return;
        setPopularStocks(defaults.stocks);
        if (!hasExternalSymbols) setTrackedSymbols(toSymbolSet(defaults.watchlistSymbols));
      })
      .catch(() => {
        if (!cancelled) setPopularStocks(prev => prev ?? []);
      });

    return () => {
      cancelled = true;
    };
  }, [open, hasExternalSymbols]);

  // An iPhone's keyboard covers the page without resizing it, and can slide it up. This keeps the dialog in the part still showing.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!open || !viewport) return;

    const updateVisibleArea = () => {
      if (viewport.scale > 1.01) return; // Pinch zoom, not a keyboard
      const { style } = document.documentElement;
      style.setProperty('--visible-top', `${viewport.offsetTop}px`);
      style.setProperty('--visible-height', `${viewport.height}px`);
    };

    updateVisibleArea();
    viewport.addEventListener('resize', updateVisibleArea);
    viewport.addEventListener('scroll', updateVisibleArea);

    return () => {
      viewport.removeEventListener('resize', updateVisibleArea);
      viewport.removeEventListener('scroll', updateVisibleArea);
    };
  }, [open]);

  const performSearch = async () => {
    const trimmed = searchTerm.trim();

    if (!trimmed) {
      setSubmittedQuery("");
      setSearchError(null);
      return;
    }

    if (trimmed === submittedQuery) return;

    setSubmittedQuery(trimmed);
    setSearchError(null);
    setLoading(true);
    try {
      const result = await searchStocksWithStatus(trimmed);
      setStocks(result.stocks);
      if (result.success) {
        setSearchError(null);
      } else {
        setSearchError(result.error ?? 'Search failed. Please try again.');
      }
    } catch {
      setStocks([]);
      setSearchError('Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const handleSearchTermChange = (value: string) => {
    setSearchTerm(value);
    if (!value.trim() && submittedQuery) {
      setSubmittedQuery("");
      setSearchError(null);
    }
  }

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      void performSearch();
    }
  }

  const handleSelectStock = () => {
    setOpen(false);
    setSearchTerm("");
    setSubmittedQuery("");
  }

  const handleToggleWatchlist = async (event: MouseEvent<HTMLButtonElement>, stock: StockWithWatchlistStatus) => {
    event.preventDefault();
    event.stopPropagation();

    if (isGuest || !userId) {
      toast.info(<>Watchlists require <br className="toast-break" />a free account</>, {
        action: {
          label: 'Sign Up',
          onClick: () => {
            setOpen(false);
            router.push('/sign-up');
          },
        },
      });
      return;
    }

    const symbol = stock.symbol.toUpperCase();
    const wasAdded = trackedSymbols.has(symbol);
    const nextSymbols = new Set(trackedSymbols);

    if (wasAdded) {
      nextSymbols.delete(symbol);
    } else {
      nextSymbols.add(symbol);
    }

    setTrackedSymbols(nextSymbols);
    setUpdatingSymbol(symbol);

    const result = await (wasAdded
      ? removeFromWatchlist(symbol)
      : addToWatchlist(symbol, stock.name || symbol)
    ).catch(toFailedResult);

    if (result.success || (!wasAdded && result.error === 'Stock already in watchlist')) {
      onWatchlistToggle?.(stock, !wasAdded);
      if (result.removed) {
        showRemovedToast(result.removed, () => {
          setTrackedSymbols(prev => new Set(prev).add(symbol));
          onWatchlistToggle?.(stock, true);
          router.refresh();
        });
      } else {
        toast.success(`Added ${symbol}`);
      }
      if (pathname?.startsWith('/watchlist')) {
        router.refresh();
      }
    } else {
      const revertedSymbols = new Set(nextSymbols);
      if (wasAdded) {
        revertedSymbols.add(symbol);
      } else {
        revertedSymbols.delete(symbol);
      }
      setTrackedSymbols(revertedSymbols);
      toast.error(result.error || 'Failed to update watchlist');
    }

    setUpdatingSymbol(null);
  }

  return (
    <>
      {renderAs === 'text' ? (
          <button type="button" onClick={() => { setOpen(true); onSearchOpen?.(); }} className="search-text w-full block">
            <span>{label}</span>
          </button>
      ) : renderAs === 'hidden' ? null : (
          <button type="button" onClick={() => { setOpen(true); onSearchOpen?.(); }} className="btn btn-primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {label}
          </button>
      )}
      <CommandDialog open={open} onOpenChange={setOpen} className="search-dialog" overlayClassName="search-dialog-overlay">
        <div className="search-field">
          <CommandInput
            value={searchTerm}
            onValueChange={handleSearchTermChange}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search stocks..."
            className="search-input"
          />
          {loading ? (
            <Loader2 className="search-loader" />
          ) : hasPendingSearch ? (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => void performSearch()}
              className="search-enter-btn btn h-7 px-2.5 text-xs"
              title="Press Enter to search"
              aria-label="Press Enter to search"
            >
              <span>Enter</span>
              <CornerDownLeft className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
        <CommandList className="search-list">
          {isLoadingList ? (
              <CommandEmpty className="search-list-empty">Loading stocks...</CommandEmpty>
          ) : searchError ? (
              <div className="search-list-indicator">
                {searchError}
              </div>
          ) : displayStocks.length === 0 ? (
              <div className="search-list-indicator">
                {isSearchMode ? 'No US listings found. Try the ticker symbol.' : 'No stocks available'}
              </div>
            ) : (
            <ul>
              <div className="search-count">
                {isSearchMode ? 'Search results' : 'Popular stocks'}
                {` `}({resultCountLabel})
              </div>
              {displayStocks.map((stock) => (
                  <li key={stock.symbol} className="search-item">
                    <div className="search-item-row">
                    <Link
                        href={`/stocks/${encodeURIComponent(stock.symbol)}`}
                        onClick={handleSelectStock}
                        className="search-item-link"
                    >
                      <TrendingUp className="h-4 w-4 text-gray-500" />
                      <div className="min-w-0 flex-1">
                        <div className="search-item-name">
                          {stock.name}
                        </div>
                        <div className="text-sm text-gray-500">
                          {stock.symbol} | {stock.type}
                        </div>
                      </div>
                    </Link>
                    <button
                      type="button"
                      onClick={(event) => handleToggleWatchlist(event, stock)}
                      disabled={updatingSymbol === stock.symbol.toUpperCase()}
                      className={`search-watchlist-btn ${trackedSymbols.has(stock.symbol.toUpperCase()) ? 'search-watchlist-btn-added' : ''}`}
                      title={trackedSymbols.has(stock.symbol.toUpperCase()) ? `Remove ${stock.symbol} from watchlist` : `Add ${stock.symbol} to watchlist`}
                      aria-label={trackedSymbols.has(stock.symbol.toUpperCase()) ? `Remove ${stock.symbol} from watchlist` : `Add ${stock.symbol} to watchlist`}
                    >
                      <span className="search-watchlist-star" aria-hidden="true" />
                    </button>
                    </div>
                  </li>
              ))}
            </ul>
          )
          }
        </CommandList>
      </CommandDialog>
    </>
  )
}
