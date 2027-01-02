import { StoriesSkeleton } from '@/components/DashboardSkeleton';
import { ChartSkeleton, FinancialsSkeleton, TechnicalSkeleton } from '@/components/StockSkeleton';

export default function LoadingStock() {
  return (
    <div className="flex flex-col gap-8 px-2 pb-4 md:px-3 md:pb-5 lg:px-4 lg:pb-6">
      <div className="flex flex-col gap-4">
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

      {/* Use the stock layout until the listing identifies an ETF. */}
      <div className="grid grid-cols-1 gap-6 min-[1025px]:grid-cols-2">
        <div className="tradingview-widget-container widget-overlay-frame h-[496px] min-[1025px]:h-[460px]">
          <StoriesSkeleton compact />
        </div>
        <div className="tradingview-widget-container widget-overlay-frame h-[460px] max-[1025px]:order-first">
          <TechnicalSkeleton />
        </div>
        <div className="@container min-[1025px]:col-span-2">
          <div className="tradingview-widget-container widget-overlay-frame h-[1740px] @3xl:h-[930px]">
            <FinancialsSkeleton isFund={false} />
          </div>
        </div>
      </div>
    </div>
  );
}
