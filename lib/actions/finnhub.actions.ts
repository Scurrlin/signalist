'use server';

import { getDateRange, validateArticle, formatArticle } from '@/lib/utils';
import { POPULAR_STOCK_SYMBOLS } from '@/lib/constants';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { searchUsListings } from '@/lib/us-listings';

type StockProfile = {
  name?: string;
  ticker?: string;
  exchange?: string;
  logo?: string;
} | null;

const FINNHUB_BASE_URL = process.env.FINNHUB_BASE_URL;

type StockSearchResponse =
  {
    success: boolean;
    stocks: StockWithWatchlistStatus[];
    error?: string;
    reason?: 'rate-limit' | 'config' | 'fetch';
  };

async function fetchJSON<T>(url: string, revalidateSeconds?: number): Promise<T> {
  const options: RequestInit & { next?: { revalidate?: number } } = revalidateSeconds
    ? { cache: 'force-cache', next: { revalidate: revalidateSeconds } }
    : { cache: 'no-store' };

  const res = await fetch(url, options);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Fetch failed ${res.status}: ${text}`);
  }
  return (await res.json()) as T;
}

export { fetchJSON };

export async function getStockProfile(symbol: string): Promise<ProfileData | null> {
  try {
    const token = process.env.FINNHUB_API_KEY;
    if (!token) {
      return null;
    }

    const trimmed = symbol.trim().toUpperCase();
    if (!trimmed) {
      return null;
    }

    const url = `${FINNHUB_BASE_URL}/stock/profile2?symbol=${encodeURIComponent(trimmed)}&token=${token}`;
    return await fetchJSON<ProfileData>(url, 3600);
  } catch (err) {
    console.error('getStockProfile error:', err);
    return null;
  }
}

const createNewsDeduper = () => {
  const seenUrls = new Set<string>();
  const seenHeadlines = new Set<string>();

  return (article: RawNewsArticle) => {
    const url = (article.url ?? '').trim();
    const headline = (article.headline ?? '').trim().toLowerCase();
    if (seenUrls.has(url) || seenHeadlines.has(headline)) return false;
    seenUrls.add(url);
    seenHeadlines.add(headline);
    return true;
  };
};

const getUniqueNewsArticles = (articles: RawNewsArticle[]) =>
  articles
    .filter(validateArticle)
    .sort((a, b) => (b.datetime || 0) - (a.datetime || 0))
    .filter(createNewsDeduper());

const RECENT_NEWS_DAYS = 5;
const OLDER_NEWS_DAYS = 30;
// News about the S&P 500 fund. Finnhub's own general feed is mostly world news.
const MARKET_NEWS_SYMBOL = 'SPY';

/** News for the given stocks. A short list is filled with their older stories, then with general market news. */
export async function getNews(symbols: string[] = [], limit = 8): Promise<MarketNewsArticle[]> {
  try {
    const ip = await getClientIp();
    if (!checkRateLimit(`getNews:${ip}`, 30, 60_000)) {
      throw new Error('News rate limit reached');
    }

    const token = process.env.FINNHUB_API_KEY;
    if (!token) {
      throw new Error('FINNHUB API key is not configured');
    }
    const cleanSymbols = symbols.map((s) => s?.trim().toUpperCase()).filter(Boolean);

    const isUnique = createNewsDeduper();
    const collected: MarketNewsArticle[] = [];

    const fetchCompanyNews = async (symbol: string, days: number) => {
      const { from, to } = getDateRange(days);
      const url = `${FINNHUB_BASE_URL}/company-news?symbol=${encodeURIComponent(symbol)}&from=${from}&to=${to}&token=${token}`;
      return getUniqueNewsArticles((await fetchJSON<RawNewsArticle[]>(url, 300)) || []);
    };

    /** Adds one story per stock at a time, so a busy stock doesn't crowd out the others. Returns how many stocks failed to load. */
    const collectCompanyNews = async (days: number) => {
      let failedCount = 0;

      const lists = await Promise.all(
        cleanSymbols.map(async (symbol) => {
          try {
            return await fetchCompanyNews(symbol, days);
          } catch (e) {
            console.error('Error fetching company news for', symbol, e);
            failedCount++;
            return [];
          }
        })
      );

      while (collected.length < limit && lists.some((list) => list.length > 0)) {
        for (const [i, list] of lists.entries()) {
          let article = list.shift();
          while (article && !isUnique(article)) article = list.shift();
          if (article && collected.length < limit) collected.push(formatArticle(article, true, cleanSymbols[i]));
        }
      }

      return failedCount;
    };

    if (cleanSymbols.length > 0) {
      const failedCount = await collectCompanyNews(RECENT_NEWS_DAYS);
      if (failedCount === cleanSymbols.length) throw new Error('No company news could be loaded');
      if (collected.length < limit) await collectCompanyNews(OLDER_NEWS_DAYS);
      collected.sort((a, b) => b.datetime - a.datetime);
    }

    if (collected.length < limit) {
      const marketNews = await fetchCompanyNews(MARKET_NEWS_SYMBOL, RECENT_NEWS_DAYS).catch((e) => {
        // The stocks' own stories are still worth showing.
        if (collected.length === 0) throw e;
        console.error('Error fetching market news', e);
        return [];
      });

      const articles = marketNews.filter(isUnique).slice(0, limit - collected.length);
      // Not tied to a stock, so it shows the publisher instead of a ticker.
      collected.push(
        ...articles.map((article) => formatArticle({ ...article, category: 'general', related: '' }, false))
      );
    }

    return collected;
  } catch (err) {
    console.error('getNews error:', err);
    throw new Error('Failed to fetch news');
  }
}

export async function searchStocksWithStatus(query?: string): Promise<StockSearchResponse> {
  try {
    const ip = await getClientIp();
    if (!checkRateLimit(`searchStocks:${ip}`, 100, 60_000)) {
      return {
        success: false,
        stocks: [],
        error: 'Search is temporarily rate limited. Please wait a moment and try again.',
        reason: 'rate-limit',
      };
    }

    const token = process.env.FINNHUB_API_KEY;
    if (!token) {
      // If no token, log and return empty to avoid throwing per requirements
      console.error('Error in stock search:', new Error('FINNHUB API key is not configured'));
      return {
        success: false,
        stocks: [],
        error: 'Search is unavailable right now. Please try again later.',
        reason: 'config',
      };
    }

    const trimmed = typeof query === 'string' ? query.trim() : '';

    let results: FinnhubSearchResult[] = [];

    if (!trimmed) {
      // Fetch top 10 popular symbols' profiles
      const top = POPULAR_STOCK_SYMBOLS.slice(0, 10);
      const profiles = await Promise.all(
        top.map(async (sym) => {
          try {
            const url = `${FINNHUB_BASE_URL}/stock/profile2?symbol=${encodeURIComponent(sym)}&token=${token}`;
            // Revalidate every hour
            const profile = await fetchJSON<StockProfile>(url, 3600);
            return { sym, profile };
          } catch (e) {
            console.error('Error fetching profile2 for', sym, e);
            return { sym, profile: null };
          }
        })
      );

      results = profiles
        .map(({ sym, profile }) => {
          const symbol = sym.toUpperCase();
          const name: string | undefined = profile?.name || profile?.ticker || undefined;
          const exchange: string | undefined = profile?.exchange || undefined;
          if (!name) return undefined;
          const r: FinnhubSearchResult = {
            symbol,
            description: name,
            displaySymbol: symbol,
            type: 'Common Stock',
          };
          // We don't include exchange in FinnhubSearchResult type, so carry via mapping later using profile
          // To keep pipeline simple, attach exchange via closure map stage
          // We'll reconstruct exchange when mapping to final type
          (r as FinnhubSearchResult & { __exchange?: string }).__exchange = exchange; // internal only
          return r;
        })
        .filter((x): x is FinnhubSearchResult => Boolean(x));
    } else {
      const listings = await searchUsListings(trimmed, 15);
      results = listings.map(({ symbol, name, type }) => ({ symbol, description: name, type }));
    }

    const mapped: StockWithWatchlistStatus[] = results
      .map((r) => {
        const upper = (r.symbol || '').toUpperCase();
        const name = r.description || upper;
        const exchangeFromDisplay = (r.displaySymbol as string | undefined) || undefined;
        const exchangeFromProfile = (r as FinnhubSearchResult & { __exchange?: string }).__exchange;
        const exchange = exchangeFromDisplay || exchangeFromProfile || 'US';
        const type = r.type || 'Stock';
        const item: StockWithWatchlistStatus = {
          symbol: upper,
          name,
          exchange,
          type,
          isInWatchlist: false,
        };
        return item;
      })
      .slice(0, 15);

    return { success: true, stocks: mapped };
  } catch (err) {
    console.error('Error in stock search:', err);
    return {
      success: false,
      stocks: [],
      error: 'Search failed. Please try again.',
      reason: 'fetch',
    };
  }
}
