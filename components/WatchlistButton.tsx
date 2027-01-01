'use client';

import { useOptimistic, useTransition } from 'react';
import { Star } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { addToWatchlist, removeFromWatchlist } from '@/lib/actions/watchlist.actions';
import { showRemovedToast, toFailedResult } from '@/lib/watchlist-toasts';

type Props = {
  symbol: string;
  company: string;
  saved: boolean;
  guest: boolean;
  compact?: boolean;
};

export default function WatchlistButton({ symbol, company, saved, guest, compact }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useOptimistic(saved);
  const label = selected ? `Remove ${symbol} from watchlist` : `Add ${symbol} to watchlist`;

  const toggle = () => {
    if (guest) {
      toast.info('Watchlists require a free account', {
        action: { label: 'Sign up', onClick: () => router.push('/sign-up') },
      });
      return;
    }
    startTransition(async () => {
      setSelected(!selected);
      const result = await (selected ? removeFromWatchlist(symbol) : addToWatchlist(symbol, company)).catch(toFailedResult);
      if (!result.success) {
        toast.error(result.error || 'Failed to update watchlist');
        return;
      }
      if (result.removed) showRemovedToast(result.removed, () => router.refresh());
      else toast.success(`Added ${symbol}`);
      router.refresh();
    });
  };

  return (
    <button type="button" className={compact ? 'icon-btn card-star' : 'btn save-btn'}
      onClick={toggle} aria-pressed={selected} title={label} aria-label={label} disabled={pending}>
      <Star size={19} fill={selected ? 'currentColor' : 'none'} aria-hidden />
      {!compact && <span className="max-sm:sr-only">{selected ? 'Saved' : 'Save'}</span>}
    </button>
  );
}
