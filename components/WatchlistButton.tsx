"use client";
import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

const WatchlistButton = ({
  symbol,
  isInWatchlist,
  onWatchlistChange,
  isGuest = false,
}: WatchlistButtonProps) => {
  const [isLoading, setIsLoading] = useState(false);
  // Until the pointer leaves, a stock just added doesn't turn the button red.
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
      className={cn("btn", !isInWatchlist && "btn-primary", isInWatchlist && !isJustAdded && "btn-danger")}
      onClick={handleClick}
      onPointerLeave={() => setIsJustAdded(false)}
      disabled={isLoading}
    >
      {isInWatchlist ? <Trash2 className="size-4" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
      {/* Phones show just "Add" or "Remove", which leaves room for the company's name. */}
      <span>
        {isInWatchlist ? "Remove" : "Add"}
        <span className="max-sm:sr-only">{isInWatchlist ? " from watchlist" : " to watchlist"}</span>
      </span>
    </button>
  );
};

export default WatchlistButton;
