"use client";
import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

const WatchlistButton = ({
  symbol,
  isInWatchlist,
  onWatchlistChange,
  isGuest = false,
}: WatchlistButtonProps) => {
  const [isLoading, setIsLoading] = useState(false);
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

    try {
      await onWatchlistChange(symbol, next);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      type="button"
      className="watchlist-btn"
      onClick={handleClick}
      disabled={isLoading}
      title={isInWatchlist ? "Remove from watchlist" : undefined}
    >
      <span className={`watchlist-star ${isInWatchlist ? "text-blue-600" : "text-gray-500"}`} aria-hidden="true" />
      <span>{isInWatchlist ? "In watchlist" : "Add to watchlist"}</span>
    </button>
  );
};

export default WatchlistButton;
