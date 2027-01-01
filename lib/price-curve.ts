/*
 * The past year's prices, worked out from Finnhub's return figures. Its free plan has no price history,
 * but a price that is up 25% over 26 weeks was the price then / 1.25. Those points, plus the dated highest and
 * lowest prices of the year, are joined with a smooth curve that never goes above or below a real price.
 */

export type PricePoint = { time: number; price: number };

const DAY_MS = 24 * 60 * 60 * 1000;
/**
 * Points closer together than this would put a kink in the curve. It also drops the "to date" points in the first days
 * of a month or year, when Finnhub's figures, a few days old, still count from the start of the one before.
 */
const MIN_GAP_DAYS = 7;
const MIN_POINTS = 3;
/** How many samples on each side are averaged in. Each is about three days. */
const SMOOTHING = 4;

const RETURN_PERIODS = [
  ['52WeekPriceReturnDaily', 364],
  ['26WeekPriceReturnDaily', 182],
  ['13WeekPriceReturnDaily', 91],
  ['5DayPriceReturnDaily', 7], // Five trading days
] as const;

const isPrice = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

/**
 * The price Finnhub measured its returns from, which is a day or two old. A company's market cap over its share
 * count gives it exactly. Funds have neither, so they use the last close, which can shift their past by a day's move.
 */
const getReturnBase = (previousClose: number, profile?: ProfileData | null) => {
  const { marketCapitalization, shareOutstanding } = profile ?? {};
  if (!marketCapitalization || !shareOutstanding) return previousClose;

  const base = marketCapitalization / shareOutstanding;
  // Further apart than this, the shares counted aren't the ones quoted (two share classes, for one).
  return Math.abs(base / previousClose - 1) < 0.15 ? base : previousClose;
};

/** Oldest first. Empty when there are too few points, or when the figures are for shares in another currency. */
export function getPricePoints(
  quote: QuoteData,
  metric?: FinancialsData['metric'],
  profile?: ProfileData | null
): PricePoint[] {
  if (!metric || !isPrice(quote.c) || !isPrice(quote.pc) || !quote.t) return [];

  const low = metric['52WeekLow'];
  const high = metric['52WeekHigh'];
  if ((isPrice(low) && quote.c < low / 2) || (isPrice(high) && quote.c > high * 2)) return [];

  const now = quote.t * 1000;
  const year = new Date(now).getUTCFullYear();
  const month = new Date(now).getUTCMonth();
  const base = getReturnBase(quote.pc, profile);

  const fromReturn = (key: string, time: number): PricePoint => ({
    time,
    // A missing return is not a zero-percent change.
    price: metric[key] == null ? NaN : base / (1 + metric[key] / 100),
  });

  // Ordered by which to keep when two are close together
  const candidates: PricePoint[] = [
    { time: now, price: quote.c },
    { time: Date.parse(String(metric['52WeekHighDate'])), price: high },
    { time: Date.parse(String(metric['52WeekLowDate'])), price: low },
    ...RETURN_PERIODS.map(([key, days]) => fromReturn(key, now - days * DAY_MS)),
    // Both are measured from the last day of the period before.
    fromReturn('yearToDatePriceReturnDaily', Date.UTC(year, 0, 0)),
    fromReturn('monthToDatePriceReturnDaily', Date.UTC(year, month, 0)),
  ];

  const points: PricePoint[] = [];
  for (const point of candidates) {
    if (!isPrice(point.price) || !Number.isFinite(point.time) || point.time > now) continue;
    if (points.every(({ time }) => Math.abs(time - point.time) >= MIN_GAP_DAYS * DAY_MS)) points.push(point);
  }

  return points.length < MIN_POINTS ? [] : points.sort((a, b) => a.time - b.time);
}

/**
 * Heights along the curve at even steps, from 0 (the lowest price) to 1 (the highest). Null without points.
 * Monotone cubic interpolation (Fritsch and Carlson): smooth, and flat at every high and low.
 */
export function sampleCurve(points: PricePoint[], count = 121): number[] | null {
  if (points.length < MIN_POINTS) return null;

  const prices = points.map(({ price }) => price);
  const min = Math.min(...prices);
  const range = Math.max(...prices) - min;
  if (range === 0) return null;

  const start = points[0].time;
  const span = points[points.length - 1].time - start;
  const x = points.map(({ time }) => (time - start) / span);
  const y = prices.map((price) => (price - min) / range);

  const widths = x.slice(1).map((value, i) => value - x[i]);
  const slopes = widths.map((width, i) => (y[i + 1] - y[i]) / width);
  const tangents = x.map((_, i) => {
    if (i === 0) return slopes[0];
    if (i === x.length - 1) return slopes[i - 1];
    const [before, after] = [slopes[i - 1], slopes[i]];
    if (before * after <= 0) return 0;
    const [w1, w2] = [2 * widths[i] + widths[i - 1], widths[i] + 2 * widths[i - 1]];
    return (w1 + w2) / (w1 / before + w2 / after);
  });

  let segment = 0;
  const heights = Array.from({ length: count }, (_, step) => {
    const at = step / (count - 1);
    while (segment < widths.length - 1 && at > x[segment + 1]) segment++;

    const width = widths[segment];
    const t = (at - x[segment]) / width;
    const height =
      (1 + 2 * t) * (1 - t) ** 2 * y[segment] +
      t * (1 - t) ** 2 * width * tangents[segment] +
      t ** 2 * (3 - 2 * t) * y[segment + 1] +
      t ** 2 * (t - 1) * width * tangents[segment + 1];

    return height;
  });

  // Rounds off the corners where the slope changes quickly. An average can't go past the heights around it.
  return heights.map((height, i) => {
    const reach = Math.min(SMOOTHING, i, count - 1 - i);
    let [sum, total] = [0, 0];
    for (let offset = -reach; offset <= reach; offset++) {
      const weight = reach + 1 - Math.abs(offset);
      sum += heights[i + offset] * weight;
      total += weight;
    }
    return Number((sum / total).toFixed(4));
  });
}

/** An SVG path through the heights, in a box 1000 wide and 100 tall. */
export const toCurvePath = (heights: number[]) =>
  heights
    .map((height, i) => `${i === 0 ? 'M' : 'L'}${((i / (heights.length - 1)) * 1000).toFixed(1)} ${((1 - height) * 100).toFixed(2)}`)
    .join('');
