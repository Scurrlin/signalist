import { useId } from 'react';
import { toCurvePath } from '@/lib/price-curve';
import { cn } from '@/lib/utils';

export const price = (value?: number) => {
  if (value == null) return '—';
  const digits = value < 1 ? 4 : 2;
  return value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
};

const signed = (value: number) => (value > 0 ? '+' : value < 0 ? '−' : '') + Math.abs(value).toFixed(2);

export function Change({ percent, amount }: { percent?: number; amount?: number }) {
  if (percent == null) return <span className="text-gray-500">—</span>;
  const text = `${signed(percent)}%`;
  return (
    <span className={cn('whitespace-nowrap', percent > 0 && 'quote-up', percent < 0 && 'quote-down')}>
      {amount == null ? text : `${signed(amount)} (${text})`}
    </span>
  );
}

export function Sparkline({ curve, change }: {
  curve: number[] | null; change?: number;
}) {
  const id = useId();
  if (!curve) return <span className="sparkline" />;
  const line = toCurvePath(curve);
  return (
    <svg className={cn('sparkline', change < 0 ? 'quote-down' : 'quote-up')}
      aria-label="Estimated one-year price trend" role="img" viewBox="0 0 1000 100" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x2="0%" y2="100%">
          <stop stopColor="currentColor" stopOpacity=".23" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={line + 'L1000 105H0Z'} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="currentColor"
        strokeWidth={1.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
