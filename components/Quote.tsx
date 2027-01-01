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
