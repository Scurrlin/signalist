import { MARKET_FUNDS } from '@/lib/constants';
import { getPricePoints, sampleCurve } from '@/lib/price-curve';

export async function fetchJSON<T>(url: string, revalidateSeconds?: number): Promise<T> {
  const options: RequestInit & { next?: { revalidate?: number } } = revalidateSeconds
    ? { cache: 'force-cache', next: { revalidate: revalidateSeconds } }
    : { cache: 'no-store' };

  // Sent here, the key stays out of the URL, which Next.js and network errors can print to the logs.
  const res = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(8000),
    headers: { 'X-Finnhub-Token': process.env.FINNHUB_API_KEY ?? '' },
  });
  if (!res.ok) throw new Error(`Fetch failed ${res.status}`);
  return (await res.json()) as T;
}

const remembered = new Map<string, { expires: number; value: Promise<unknown> }>();

/**
 * Loads something once and shares it until it's `seconds` old. Next's own cache has no age limit: after a quiet week, it
 * gives the next visitor the week-old price and only then loads a new one.
 */
const remember = <T>(key: string, seconds: number, load: () => Promise<T>): Promise<T> => {
  const saved = remembered.get(key);
  if (saved && saved.expires > Date.now()) return saved.value as Promise<T>;

  // Drop expired entries, including tickers visitors requested just once.
  for (const [key, entry] of remembered) {
    if (entry.expires <= Date.now()) remembered.delete(key);
  }
  const value = load();
  remembered.set(key, { expires: Date.now() + seconds * 1000, value });
  // A failed load is tried again next time.
  value.catch(() => {
    if (remembered.get(key)?.value === value) remembered.delete(key);
  });
  return value;
};

const getUrl = (path: string, symbol: string) =>
  `${process.env.FINNHUB_BASE_URL}${path}?symbol=${encodeURIComponent(symbol)}`;

export const getQuote = (symbol: string) =>
  remember(`quote:${symbol}`, 60, () => fetchJSON<QuoteData>(getUrl('/quote', symbol)));

/** A stock's returns, ratios, and yearly high and low, which change once a day. */
export const getMetrics = (symbol: string) =>
  remember(`metrics:${symbol}`, 3600, async () =>
    (await fetchJSON<FinancialsData>(`${getUrl('/stock/metric', symbol)}&metric=all`)).metric
  );

/** The line is a smoothed estimate from return milestones, never invented daily candles. */
export async function getSnapshot(symbol: string, company: string): Promise<StockSnapshot> {
  const [quote, metrics] = await Promise.all([
    getQuote(symbol).catch(() => null),
    getMetrics(symbol).catch(() => undefined),
  ]);
  if (!quote?.c || quote.c <= 0) return { symbol, company, curve: null };
  return {
    symbol, company, currentPrice: quote.c, quotedAt: quote.t,
    change: quote.d ?? undefined,
    changePercent: quote.dp ?? undefined,
    curve: sampleCurve(getPricePoints(quote, metrics)),
  };
}

export function getMarketFunds(): Promise<MarketFund[]> {
  return Promise.all(MARKET_FUNDS.map(async ({ symbol, label }) => {
    const stock = await getSnapshot(symbol, label);
    return {
      symbol, label, price: stock.currentPrice, change: stock.change, changePercent: stock.changePercent,
      date: stock.quotedAt ? new Date(stock.quotedAt * 1000).toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', timeZone: 'America/New_York',
      }) : undefined,
      curve: stock.curve,
    };
  }));
}
