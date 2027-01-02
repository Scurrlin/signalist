const widths = ['w-2/3', 'w-1/2', 'w-4/5', 'w-1/3', 'w-3/5'];

function MetricRows() {
  return widths.map((width, i) => (
    <div key={i} className="flex items-center justify-between gap-6">
      <span className={`h-3 ${width}`} />
      <span className="h-3 w-14 shrink-0" />
    </div>
  ));
}

export function ChartSkeleton({ variant = 'mini' }: { variant?: 'mini' | 'advanced' | 'watchlist' }) {
  return (
    <div className="skeleton flex h-full flex-col gap-4 p-3" role="group" aria-label="Loading stock chart">
      {variant === 'mini' && (
        <div className="grid grid-cols-[auto_1fr] items-center gap-2">
          <span className="size-6 rounded-full" />
          <span className="h-4 w-20" />
          <span className="col-span-2 h-4 w-36" />
        </div>
      )}
      {variant === 'advanced' && (
        <div className="flex items-center gap-3">
          <span className="h-4 w-20" />
          <span className="h-4 w-1/3" />
          <span className="h-4 w-16" />
        </div>
      )}
      <div className="flex min-h-0 grow gap-5">
        <div className="flex grow flex-col gap-4">
          <div className="grow rounded-lg bg-gray-700" />
          <div className="flex justify-between">
            {Array.from({ length: 5 }, (_, i) => <span key={i} className="h-3 w-7" />)}
          </div>
        </div>
        {variant === 'advanced' && (
          <div className="hidden w-52 space-y-4 lg:block">
            <span className="h-5 w-24" />
            <span className="h-8 w-32" />
            <div className="my-8 h-20 rounded-lg bg-gray-700" />
            <MetricRows />
          </div>
        )}
      </div>
      <span className="mx-auto h-2.5 w-36" />
    </div>
  );
}

export function TechnicalSkeleton() {
  return (
    <div className="skeleton flex flex-col items-center gap-6 p-5" role="group" aria-label="Loading technical analysis">
      <span className="h-5 w-48" />
      <div className="flex w-full justify-around gap-3">
        {Array.from({ length: 5 }, (_, i) => <span key={i} className="h-4 w-14" />)}
      </div>
      <div className="mt-auto aspect-[2/1] w-full max-w-80 rounded-t-full border-12 border-b-0 border-gray-600" />
      <span className="h-6 w-20" />
      <div className="mb-auto h-14 w-48 rounded-lg bg-gray-700" />
    </div>
  );
}

export function FinancialsSkeleton({ isFund }: { isFund: boolean }) {
  return (
    <div className="skeleton p-5" role="group" aria-label="Loading financials">
      <span className="mb-6 h-6 w-44" />
      <div className={isFund ? 'grid gap-8' : 'grid gap-8 @3xl:grid-cols-2'}>
        {Array.from({ length: isFund ? 2 : 8 }, (_, i) => (
          <div key={i} className="space-y-3.5">
            <span className="h-4 w-28" />
            <MetricRows />
          </div>
        ))}
      </div>
    </div>
  );
}
