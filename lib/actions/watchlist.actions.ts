'use server';

import { connectToDatabase } from '@/database/mongoose';
import { Watchlist } from '@/database/models/watchlist.model';
import { fetchJSON, searchStocksWithStatus } from './finnhub.actions';
import { getServerSession } from '@/lib/better-auth/session';
import { getTradingViewSymbol, getUsListing, waitForListing } from '@/lib/us-listings';

const FINNHUB_BASE_URL = process.env.FINNHUB_BASE_URL;
const AUTH_REQUIRED_ERROR = 'Please sign in to update your watchlist';

/** Finnhub sends null, or 0 for prices, when it has no value. */
const toNumber = (value?: number | null) =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

const toPositiveNumber = (value?: number | null) => {
  const number = toNumber(value);
  return number && number > 0 ? number : undefined;
};

const DAY_MS = 24 * 60 * 60 * 1000;
// Companies report every three months, so when the first date is later than this, the next one is missing.
const EARNINGS_WINDOW_DAYS = 100;

const toDateString = (time: number) => new Date(time).toISOString().slice(0, 10);

const getCurrentUserId = async () => {
  const session = await getServerSession();
  return session?.user?.id;
};

export async function getCurrentWatchlistSymbols(): Promise<string[]> {
  try {
    const userId = await getCurrentUserId();
    if (!userId) return [];

    await connectToDatabase();

    const items = await Watchlist.find({ userId }, { symbol: 1 }).lean();
    return items.map((i) => String(i.symbol));
  } catch (err) {
    console.error('getCurrentWatchlistSymbols error:', err);
    return [];
  }
}

// Fetched when the search dialog opens, so no page render waits on it.
export async function getSearchDefaults() {
  const [popular, watchlistSymbols] = await Promise.all([
    searchStocksWithStatus(),
    getCurrentWatchlistSymbols(),
  ]);

  return { stocks: popular.stocks, watchlistSymbols };
}

/** Undo passes the removed stock's details, so it returns to its old place with its news setting. */
export async function addToWatchlist(
  symbol: string,
  company: string,
  removed?: Pick<RemovedStock, 'addedAt' | 'newsEnabled'>
): Promise<WatchlistResult> {
  if (!symbol || !company) {
    return { success: false, error: 'Missing required fields' };
  }

  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return { success: false, error: AUTH_REQUIRED_ERROR };
    }

    await connectToDatabase();

    const upperSymbol = symbol.toUpperCase().trim();
    const trimmedCompany = company.trim();

    // Check if already exists
    const existing = await Watchlist.findOne({ userId, symbol: upperSymbol });
    if (existing) {
      return { success: false, error: 'Stock already in watchlist' };
    }

    // Create new watchlist item
    await Watchlist.create({
      userId,
      symbol: upperSymbol,
      company: trimmedCompany,
      addedAt: removed?.addedAt ?? new Date(),
      newsEnabled: removed?.newsEnabled ?? true,
    });

    return { success: true };
  } catch (err: unknown) {
    console.error('addToWatchlist error:', err);
    return { success: false, error: 'Failed to add to watchlist' };
  }
}

export async function removeFromWatchlist(symbol: string): Promise<WatchlistResult> {
  if (!symbol) {
    return { success: false, error: 'Missing required fields' };
  }

  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return { success: false, error: AUTH_REQUIRED_ERROR };
    }

    await connectToDatabase();

    const upperSymbol = symbol.toUpperCase().trim();

    const item = await Watchlist.findOneAndDelete({ userId, symbol: upperSymbol }).lean();

    if (!item) {
      return { success: false, error: 'Stock not found in watchlist' };
    }

    const { company, addedAt, newsEnabled } = item;
    return { success: true, removed: { symbol: upperSymbol, company, addedAt, newsEnabled } };
  } catch (err: unknown) {
    console.error('removeFromWatchlist error:', err);
    return { success: false, error: 'Failed to remove from watchlist' };
  }
}

export async function updateWatchlistNewsPreference(symbol: string, newsEnabled: boolean): Promise<WatchlistResult> {
  if (!symbol) {
    return { success: false, error: 'Missing required fields' };
  }

  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return { success: false, error: AUTH_REQUIRED_ERROR };
    }

    await connectToDatabase();

    const upperSymbol = symbol.toUpperCase().trim();
    const result = await Watchlist.updateOne(
      { userId, symbol: upperSymbol },
      { $set: { newsEnabled } }
    );

    if (result.matchedCount === 0) {
      return { success: false, error: 'Stock not found in watchlist' };
    }

    return { success: true };
  } catch (err: unknown) {
    console.error('updateWatchlistNewsPreference error:', err);
    return { success: false, error: 'Failed to update news preference' };
  }
}

/** Turns news back on for every stock. */
export async function resetWatchlistNews(): Promise<WatchlistResult> {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return { success: false, error: AUTH_REQUIRED_ERROR };
    }

    await connectToDatabase();
    await Watchlist.updateMany({ userId }, { $set: { newsEnabled: true } });

    return { success: true };
  } catch (err: unknown) {
    console.error('resetWatchlistNews error:', err);
    return { success: false, error: 'Failed to reset news' };
  }
}

export async function getCurrentWatchlistWithData(): Promise<StockWithData[]> {
  try {
    const userId = await getCurrentUserId();
    if (!userId) return [];

    await connectToDatabase();

    // Get watchlist items
    const items = await Watchlist.find({ userId }).sort({ addedAt: -1 }).lean();
    if (!items || items.length === 0) return [];

    const token = process.env.FINNHUB_API_KEY;
    if (!token) {
      console.error('FINNHUB API key not configured');
      return items.map(item => ({
        userId: item.userId,
        symbol: item.symbol,
        company: item.company,
        addedAt: item.addedAt,
        newsEnabled: item.newsEnabled ?? true,
      }));
    }

    const today = toDateString(Date.now());
    const earningsEnd = toDateString(Date.now() + EARNINGS_WINDOW_DAYS * DAY_MS);

    // Fetch live data for each stock
    const enrichedStocks = await Promise.all(
      items.map(async (item) => {
        try {
          // Fetch quote data, profile, metrics, and the next earnings date.
          const quoteUrl = `${FINNHUB_BASE_URL}/quote?symbol=${encodeURIComponent(item.symbol)}&token=${token}`;
          const profileUrl = `${FINNHUB_BASE_URL}/stock/profile2?symbol=${encodeURIComponent(item.symbol)}&token=${token}`;
          const metricsUrl = `${FINNHUB_BASE_URL}/stock/metric?symbol=${encodeURIComponent(item.symbol)}&metric=all&token=${token}`;
          const earningsUrl = `${FINNHUB_BASE_URL}/calendar/earnings?symbol=${encodeURIComponent(item.symbol)}&from=${today}&to=${earningsEnd}&token=${token}`;
          
          const listingPromise = getUsListing(item.symbol);
          const [quote, profile, financials, earnings] = await Promise.all([
            fetchJSON<QuoteData>(quoteUrl, 60).catch(() => null),
            fetchJSON<ProfileData>(profileUrl, 3600).catch(() => null),
            fetchJSON<FinancialsData>(metricsUrl, 3600).catch(() => null),
            fetchJSON<EarningsData>(earningsUrl, 86400).catch(() => null),
          ]);
          const listing = await waitForListing(listingPromise, profile?.exchange);

          const metric = financials?.metric;
          const currentPrice = toPositiveNumber(quote?.c);
          const yearLow = toPositiveNumber(metric?.['52WeekLow']);
          const yearHigh = toPositiveNumber(metric?.['52WeekHigh']);
          // For some foreign companies, Finnhub's figures are for the shares sold at home: in another
          // currency, or far from the US price. Funds have no currency listed.
          const isInDollars = !!profile && (profile.currency ?? 'USD') === 'USD';
          const isUsShare = isInDollars && !(
            currentPrice && yearLow && yearHigh && (currentPrice < yearLow / 2 || currentPrice > yearHigh * 2)
          );

          return {
            userId: item.userId,
            symbol: item.symbol,
            tradingViewSymbol: getTradingViewSymbol(item.symbol, listing, profile?.exchange),
            company: profile?.name || item.company,
            addedAt: item.addedAt,
            currentPrice,
            changePercent: currentPrice && toNumber(quote?.dp),
            weekReturn: isUsShare ? toNumber(metric?.['5DayPriceReturnDaily']) : undefined,
            threeMonthReturn: isUsShare ? toNumber(metric?.['13WeekPriceReturnDaily']) : undefined,
            yearReturn: isUsShare ? toNumber(metric?.['52WeekPriceReturnDaily']) : undefined,
            yearLow: isUsShare ? yearLow : undefined,
            yearHigh: isUsShare ? yearHigh : undefined,
            marketCap: isInDollars
              ? toPositiveNumber(metric?.marketCapitalization ?? profile?.marketCapitalization)
              : undefined,
            peRatio: toPositiveNumber(
              metric?.peTTM ??
              metric?.peBasicExclExtraTTM ??
              metric?.peAnnual ??
              metric?.forwardPE
            ),
            eps: isUsShare ? toNumber(metric?.epsTTM) : undefined,
            averageVolume: isUsShare ? toPositiveNumber(metric?.['10DayAverageTradingVolume']) : undefined,
            beta: toNumber(metric?.beta),
            dividendYield: toPositiveNumber(metric?.currentDividendYieldTTM),
            salesGrowth: toNumber(metric?.revenueGrowthTTMYoy),
            profitMargin: toNumber(metric?.netProfitMarginTTM),
            priceToSales: toPositiveNumber(metric?.psTTM),
            nextEarnings: earnings?.earningsCalendar?.map(({ date }) => date).sort()[0],
            logo: profile?.logo || undefined,
            newsEnabled: item.newsEnabled ?? true,
          };
        } catch (err) {
          console.error(`Error fetching data for ${item.symbol}:`, err);
          // Return basic data without live prices
          return {
            userId: item.userId,
            symbol: item.symbol,
            company: item.company,
            addedAt: item.addedAt,
            newsEnabled: item.newsEnabled ?? true,
          };
        }
      })
    );

    return enrichedStocks;
  } catch (err) {
    console.error('getCurrentWatchlistWithData error:', err);
    return [];
  }
}
