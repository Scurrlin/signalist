'use client';

// Keep the placeholders stable across renders while allowing for different company names.
const nameWidths = ['w-4/5', 'w-11/12', 'w-2/3', 'w-3/4', 'w-1/2'];

export function OverviewSkeleton() {
  return (
    <div className="skeleton p-2" role="group" aria-label="Loading market overview">
      <div className="flex h-10 items-center gap-4 px-2">
        <span className="h-4 w-16" />
        <span className="h-4 w-20" />
        <span className="h-4 w-12" />
        <span className="h-4 w-16 @max-[460px]:pointer-fine:hidden" />
      </div>
      <div className="my-2 h-[162px] rounded-lg bg-gray-700" />
      <div className="mb-2 flex h-9 items-center justify-around">
        {Array.from({ length: 7 }, (_, i) => <span key={i} className="h-3 w-5" />)}
      </div>
      {nameWidths.map((width, i) => (
        <div key={i} className="flex h-[61px] items-center gap-2 px-2">
          <span className="size-9 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <span className="h-3.5 w-12" />
            <span className={`h-3 ${width}`} />
          </div>
          <div className="w-22 space-y-2">
            <span className="ml-auto h-3.5 w-16" />
            <span className="h-3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function HeatmapSkeleton() {
  return (
    <div className="skeleton grid grid-cols-[1.3fr_1fr_0.8fr] grid-rows-[1.4fr_1fr] gap-x-2 px-2 pb-16"
      role="group" aria-label="Loading stock heatmap">
      {[3, 9, 6, 6, 3, 9].map((count, group) => (
        <div key={group} className="relative grid grid-cols-3 auto-rows-fr gap-0.5 pt-5">
          <span className="absolute top-1.5 left-1 h-2 w-1/2 max-w-24" />
          {Array.from({ length: count }, (_, i) => (
            <span key={i} className={i === 0 ? 'col-span-2 row-span-2 rounded-xs' : 'rounded-xs'} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function StoriesSkeleton({ compact = false }: { compact?: boolean }) {
  const widths = ['w-4/5', 'w-1/2', 'w-2/3', 'w-3/4', 'w-1/3', 'w-5/6', 'w-3/5', 'w-2/5', 'w-3/4'];
  return (
    <div className="skeleton flex flex-col px-4 pt-4 pb-5" role="group" aria-label={compact ? 'Loading stock news' : 'Loading top stories'}>
      <span className="mb-3 h-6 w-36" />
      {widths.slice(0, compact ? 5 : widths.length).map((width, i) => (
        <div key={i} className="flex flex-1 flex-col justify-center gap-2.5 border-b border-gray-700 last:border-0">
          <div className="flex items-center gap-2">
            <span className="size-4 rounded-full" />
            <span className="h-3 w-24" />
          </div>
          <span className="h-3.5" />
          <span className={`h-3.5 ${width}`} />
        </div>
      ))}
    </div>
  );
}

export function MarketDataSkeleton() {
  return (
    <div className="skeleton" role="group" aria-label="Loading market data">
      <div className="flex h-9 items-center justify-end px-3">
        <span className="skeleton-prices" />
      </div>
      {Array.from({ length: 4 }, (_, group) => (
        <div key={group}>
          <div className="flex h-[34px] items-center bg-gray-700 px-3"><span className="h-3 w-20" /></div>
          {nameWidths.map((width, row) => (
            <div key={row} className="flex h-[34px] items-center gap-2 border-b border-gray-700 px-3">
              <span className="size-5 rounded-full" />
              <div className="flex-1"><span className={`h-3 ${width}`} /></div>
              <span className="skeleton-prices" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
