'use client';

import { useOptimistic, useState, useTransition } from 'react';
import { Plus, Star, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { addToWatchlist, removeFromWatchlist } from '@/lib/actions/watchlist.actions';
import { cn } from '@/lib/utils';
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
  // Keep the success state neutral until the pointer leaves the new Remove button.
  const [justAdded, setJustAdded] = useState(false);
  const label = selected ? `Remove ${symbol} from watchlist` : `Add ${symbol} to watchlist`;

  const toggle = () => {
    if (guest) {
      toast.info('Watchlists require a free account', {
        action: { label: 'Sign up', onClick: () => router.push('/sign-up') },
      });
      return;
    }
    setJustAdded(!selected);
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
    <button type="button"
      className={compact ? 'icon-btn card-star' : cn('btn', !selected && 'btn-primary', selected && !justAdded && 'btn-danger')}
      onPointerLeave={() => setJustAdded(false)}
      onClick={toggle} aria-pressed={selected} title={label} aria-label={label} disabled={pending}>
      {compact ? <Star size={19} fill={selected ? 'currentColor' : 'none'} aria-hidden /> : <>
        {selected ? <Trash2 size={16} aria-hidden /> : <Plus size={16} aria-hidden />}
        <span>{selected ? 'Remove' : 'Add'}<span className="max-sm:hidden">{selected ? ' from' : ' to'} watchlist</span></span>
      </>}
    </button>
  );
}
