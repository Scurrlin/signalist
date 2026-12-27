"use client";
import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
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
      className={cn("watchlist-btn", !isJustAdded && "group")}
      onClick={handleClick}
      onPointerLeave={() => setIsJustAdded(false)}
      disabled={isLoading}
      title={isInWatchlist ? "Remove from watchlist" : undefined}
    >
      <span className={`watchlist-star ${isInWatchlist ? "text-blue-600" : "text-gray-500"}`} aria-hidden="true" />
      {isInWatchlist ? (
        <span className="grid">
          <span className="col-start-1 row-start-1 group-hover:invisible">In watchlist</span>
          <span className="invisible col-start-1 row-start-1 group-hover:visible" aria-hidden="true">Remove</span>
        </span>
      ) : (
        <span>Add to watchlist</span>
      )}
    </button>
  );
};

export default WatchlistButton;
