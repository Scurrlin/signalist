'use client';

import { useState } from 'react';
import WatchlistButton from './WatchlistButton';
import { addToWatchlist, removeFromWatchlist } from '@/lib/actions/watchlist.actions';
import { showRemovedToast, toFailedResult } from '@/lib/watchlist-toasts';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

interface StockDetailsClientProps {
  symbol: string;
  company: string;
  isInWatchlist: boolean;
  isGuest: boolean;
  /** There's no data for this stock, so it can't be added. */
  isUnavailable: boolean;
  userId?: string;
}

export default function StockDetailsClient({
  symbol,
  company,
  isInWatchlist,
  isGuest,
  isUnavailable,
  userId,
}: StockDetailsClientProps) {
  const [inWatchlist, setInWatchlist] = useState(isInWatchlist);
  const router = useRouter();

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
      <h1 className="min-w-0 text-xl font-semibold text-gray-100 md:text-2xl">{company}</h1>
      {/* One saved earlier can still be removed. */}
      {(!isUnavailable || inWatchlist) && (
        <WatchlistButton
          symbol={symbol.toUpperCase()}
          isInWatchlist={inWatchlist}
          isGuest={isGuest}
          onWatchlistChange={handleWatchlistChange}
        />
      )}
    </div>
  );
}
