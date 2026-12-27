'use client';

import { useState } from 'react';
import TickerTag from './TickerTag';
import WatchlistButton from './WatchlistButton';
import { addToWatchlist, removeFromWatchlist } from '@/lib/actions/watchlist.actions';
import { showRemovedToast, toFailedResult } from '@/lib/watchlist-toasts';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

interface StockDetailsClientProps {
  symbol: string;
  tradingViewSymbol: string;
  company: string;
  isInWatchlist: boolean;
  isGuest: boolean;
  userId?: string;
}

export default function StockDetailsClient({
  symbol,
  tradingViewSymbol,
  company,
  isInWatchlist,
  isGuest,
  userId,
}: StockDetailsClientProps) {
  const [inWatchlist, setInWatchlist] = useState(isInWatchlist);
  const router = useRouter();
  // TradingView files several exchanges under AMEX, so that name would often be wrong.
  const exchange = tradingViewSymbol.match(/^(?!AMEX)(.+):/)?.[1];

  const handleWatchlistChange = async (sym: string, isAdded: boolean) => {
    if (!userId) return;

    // Optimistic update
    setInWatchlist(isAdded);

    const result = await (isAdded ? addToWatchlist(sym, company) : removeFromWatchlist(sym)).catch(toFailedResult);

    if (!result.success) {
      // Revert on error
      setInWatchlist(!isAdded);
      toast.error(result.error || 'Failed to update watchlist');
    } else if (result.removed) {
      showRemovedToast(result.removed, () => {
        setInWatchlist(true);
        // The watchlist may be the open page by the time Undo is clicked.
        router.refresh();
      });
    } else {
      toast.success(`Added ${sym}`);
    }
  };

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold text-gray-100 md:text-2xl">{company}</h1>
        <div className="mt-1 flex items-center gap-0.5 text-sm text-gray-500">
          <TickerTag symbol={symbol} tradingViewSymbol={tradingViewSymbol} size="small" />
          {exchange && <span>· {exchange}</span>}
        </div>
      </div>
      <WatchlistButton
        symbol={symbol.toUpperCase()}
        isInWatchlist={inWatchlist}
        isGuest={isGuest}
        onWatchlistChange={handleWatchlistChange}
      />
    </div>
  );
}
