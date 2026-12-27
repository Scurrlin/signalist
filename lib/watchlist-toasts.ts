import { toast } from 'sonner';
import { addToWatchlist } from '@/lib/actions/watchlist.actions';

/** Server actions throw when the connection drops. This turns that into a failed result. */
export const toFailedResult = (): WatchlistResult => ({ success: false });

export const showRemovedToast = (stock: RemovedStock, onRestored: () => void) => {
  const { symbol, company, addedAt, newsEnabled } = stock;

  const handleUndo = async () => {
    const result = await addToWatchlist(symbol, company, { addedAt, newsEnabled }).catch(toFailedResult);

    if (!result.success) {
      toast.error(result.error || `Failed to restore ${symbol}`);
      return;
    }

    onRestored();
    toast.success(`Restored ${symbol}`);
  };

  toast.success(`Removed ${symbol}`, {
    action: { label: 'Undo', onClick: () => void handleUndo() },
  });
};
