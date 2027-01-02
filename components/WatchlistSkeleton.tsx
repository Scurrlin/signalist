import { ChartSkeleton } from './StockSkeleton';

export function NewsSkeleton() {
  return (
    <div className="watchlist-news skeleton" role="status" aria-label="Loading news">
      <div className="watchlist-news-header px-4">
        <span className="my-1 h-5 w-40" />
      </div>
      <div className="watchlist-news-stories">
        <div className="news-item news-lead">
          <div className="news-photo" />
          <span className="h-3 w-1/3" />
          <span className="h-6 w-5/6" />
          <span className="h-4 w-2/3" />
        </div>
        {['w-4/5', 'w-2/3', 'w-5/6', 'w-3/4', 'w-1/2'].map(width => (
          <div key={width} className="news-item">
            <div className="w-full space-y-3">
              <span className="h-3 w-28" />
              <span className={`h-4 ${width}`} />
              <span className="h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function WatchlistSkeleton() {
  return (
    <div className="flex flex-col gap-10">
      <section>
        <div className="watchlist-header">
          <h1 className="watchlist-title">Watchlist</h1>
          <div className="skeleton"><span className="h-9 w-28" /></div>
        </div>
        <div className="watchlist-panel" role="status" aria-label="Loading watchlist">
          <div className="watchlist-list skeleton">
            {Array.from({ length: 9 }, (_, i) => (
              <div key={i} className={`flex h-15 shrink-0 items-center gap-2 px-2 ${i >= 5 ? 'max-lg:hidden' : ''}`}>
                <span className="size-5 rounded-full" />
                <div className="grow space-y-2">
                  <span className="h-3.5 w-14" />
                  <span className={`h-3 ${i % 2 ? 'w-1/2' : 'w-2/3'}`} />
                </div>
                <span className="h-4 w-16" />
              </div>
            ))}
          </div>
          <div className="watchlist-details">
            <div className="skeleton flex h-7 items-center justify-between">
              <span className="h-5 w-1/2" />
              <span className="h-5 w-20" />
            </div>
            <div className="watchlist-chart"><ChartSkeleton variant="watchlist" /></div>
            <div className="skeleton flex h-9 max-w-80 items-center justify-between">
              {Array.from({ length: 7 }, (_, i) => <span key={i} className="h-3 w-6" />)}
            </div>
          </div>
        </div>
      </section>
      <NewsSkeleton />
    </div>
  );
}
