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

    // Fetch live data for each stock
    const enrichedStocks = await Promise.all(
      items.map(async (item) => {
        try {
          // Fetch quote data, profile, and valuation metrics.
          const quoteUrl = `${FINNHUB_BASE_URL}/quote?symbol=${encodeURIComponent(item.symbol)}&token=${token}`;
          const profileUrl = `${FINNHUB_BASE_URL}/stock/profile2?symbol=${encodeURIComponent(item.symbol)}&token=${token}`;
          const metricsUrl = `${FINNHUB_BASE_URL}/stock/metric?symbol=${encodeURIComponent(item.symbol)}&metric=all&token=${token}`;
          
          const listingPromise = getUsListing(item.symbol);
          const [quote, profile, financials] = await Promise.all([
            fetchJSON<QuoteData>(quoteUrl, 60).catch(() => null),
            fetchJSON<ProfileData>(profileUrl, 3600).catch(() => null),
            fetchJSON<FinancialsData>(metricsUrl, 3600).catch(() => null),
          ]);
          const listing = await waitForListing(listingPromise, profile?.exchange);

          const metric = financials?.metric;
          const currentPrice = toPositiveNumber(quote?.c);

          return {
            userId: item.userId,
            symbol: item.symbol,
            tradingViewSymbol: getTradingViewSymbol(item.symbol, listing, profile?.exchange),
            company: profile?.name || item.company,
            addedAt: item.addedAt,
            currentPrice,
            change: currentPrice && toNumber(quote?.d),
            changePercent: currentPrice && toNumber(quote?.dp),
            quoteTime: toPositiveNumber(quote?.t),
            yearLow: toPositiveNumber(metric?.['52WeekLow']),
            yearHigh: toPositiveNumber(metric?.['52WeekHigh']),
            marketCap: toPositiveNumber(metric?.marketCapitalization ?? profile?.marketCapitalization),
            peRatio: toPositiveNumber(
              metric?.peTTM ??
              metric?.peBasicExclExtraTTM ??
              metric?.peAnnual ??
              metric?.forwardPE
            ),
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
