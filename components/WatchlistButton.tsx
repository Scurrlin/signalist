"use client";
import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

const WatchlistButton = ({
  symbol,
  isInWatchlist,
  onWatchlistChange,
  isGuest = false,
}: WatchlistButtonProps) => {
  const [isLoading, setIsLoading] = useState(false);
  // Until the pointer leaves, a stock just added says "In watchlist" instead of "Remove".
  const [isJustAdded, setIsJustAdded] = useState(false);
  const router = useRouter();

  const handleClick = async () => {
    if (isGuest) {
      toast.info(<>Watchlists require <br className="toast-break" />a free account</>, {
        action: {
          label: 'Sign Up',
          onClick: () => router.push('/sign-up'),
        },
      });
      return;
    }

    if (isLoading) return;
    if (!onWatchlistChange) return;

    const next = !isInWatchlist;
    setIsLoading(true);
    setIsJustAdded(next);

    try {
      await onWatchlistChange(symbol, next);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      type="button"
      className={cn("watchlist-btn", isInWatchlist && !isJustAdded && "watchlist-btn-added group")}
      onClick={handleClick}
      onPointerLeave={() => setIsJustAdded(false)}
      disabled={isLoading}
      title={isInWatchlist ? "Remove from watchlist" : undefined}
    >
      {isInWatchlist ? (
        <span className="grid">
          <span className="col-start-1 row-start-1 flex items-center gap-2 group-hover:invisible">
            <span className="watchlist-star text-blue-600" aria-hidden="true" />
            In watchlist
          </span>
          <span className="invisible col-start-1 row-start-1 flex items-center justify-center gap-2 group-hover:visible" aria-hidden="true">
            <Trash2 className="size-4" />
            Remove
          </span>
        </span>
      ) : (
        <>
          <span className="watchlist-star text-gray-500" aria-hidden="true" />
          Add to watchlist
        </>
      )}
    </button>
  );
};

export default WatchlistButton;
