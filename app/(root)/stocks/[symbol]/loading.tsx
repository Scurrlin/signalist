import { ChartSkeleton } from '@/components/StockSkeleton';

export default function LoadingStock() {
  return (
    <div className="flex flex-col gap-4 px-2 md:px-3 lg:px-4">
      <div className="skeleton flex items-center justify-between gap-4" role="status" aria-label="Loading stock details">
        <span className="h-6 w-1/3 max-w-60" />
        <span className="h-9 w-20 sm:w-44" />
      </div>
      <div className="tradingview-widget-container widget-overlay-frame h-[280px]">
        <ChartSkeleton />
      </div>
      <div className="tradingview-widget-container widget-overlay-frame h-[600px]">
        <ChartSkeleton variant="advanced" />
      </div>
    </div>
  );
}
