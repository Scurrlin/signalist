import { unstable_cache } from 'next/cache';
import { fetchJSON } from '@/lib/actions/finnhub.actions';
import { POPULAR_STOCK_SYMBOLS } from '@/lib/constants';

export type UsListing = { symbol: string; name: string; type: string; exchange: string };

// Finnhub's market codes and TradingView's names for the same US exchanges
const US_EXCHANGES = [
  ['XNAS', 'NASDAQ'],
  ['XNYS', 'NYSE'],
  ['ARCX', 'AMEX'],
  ['XASE', 'AMEX'],
  ['BATS', 'CBOE'],
  ['TXSE', 'AMEX'], // Texas Stock Exchange, which TradingView files under AMEX
  ['OOTC', 'OTC'],
];

// Preferred shares, warrants, units, rights, and untyped entries (test and delisted symbols) have no working stock page.
const UNSEARCHABLE_TYPES = new Set(['', 'PUBLIC', 'PRIVATE', 'Equity WRT', 'Unit', 'Right']);
const STOCK_TYPES = new Set(['Common Stock', 'ADR', 'REIT']);

// Companies people know by another name
const NICKNAMES: Record<string, string> = { GOOGLE: 'ALPHABET', FACEBOOK: 'META PLATFORMS' };

const LOWERCASED_SHORT_WORDS = new Set(['INC', 'CO', 'LTD', 'THE', 'AND', 'OF', 'FOR', 'NEW']);

/** "TOYOTA MOTOR CORP -SPON ADR" becomes "Toyota Motor Corp". Short words stay capitalized, since most are initials. */
const tidyName = (name: string) =>
  name
    .replace(/\s*-\s*(UN)?SP?\w*\s+ADR$|\/[A-Z]{2,3}$/, '')
    .replace(/[A-Z']+/g, (word) =>
      word.length > 3 || LOWERCASED_SHORT_WORDS.has(word) ? word[0] + word.slice(1).toLowerCase() : word
    );

const loadUsListings = unstable_cache(
  async (): Promise<UsListing[]> => {
    const listings: UsListing[] = [];

    // One list at a time: Finnhub's free tier rejects some of them when they're all requested at once.
    for (const [mic, exchange] of US_EXCHANGES) {
      const url = `${process.env.FINNHUB_BASE_URL}/stock/symbol?exchange=US&mic=${mic}&token=${process.env.FINNHUB_API_KEY}`;
      const stocks = await fetchJSON<{ symbol: string; description?: string; type: string }[]>(url);

      for (const { symbol, description, type } of stocks) {
        // Of the 17,000+ over-the-counter stocks, keep the ADRs: big foreign companies like Nintendo and Nestle.
        if (exchange === 'OTC' && type !== 'ADR') continue;
        listings.push({ symbol, name: tidyName(description || symbol), type, exchange });
      }
    }

    return listings;
  },
  ['us-listings', ...US_EXCHANGES.flat()], // Reloads when the exchanges above change
  { revalidate: 86400 }
);

let pending: Promise<UsListing[]> | undefined;

/** Stocks and ETFs on the US exchanges, refreshed daily. Requests that arrive during a load share it. */
const getUsListings = () => (pending ??= loadUsListings().finally(() => { pending = undefined; }));

/** Returns null when the symbol isn't listed, and undefined when the lists couldn't be loaded. */
export async function getUsListing(symbol: string): Promise<UsListing | null | undefined> {
  try {
    return (await getUsListings()).find((listing) => listing.symbol === symbol) ?? null;
  } catch (err) {
    console.error('getUsListing error:', err);
    return undefined;
  }
}

/** TradingView's name for the US exchange in a Finnhub profile, if there is one. */
const getTradingViewExchange = (exchange?: string) => {
  const upperExchange = exchange?.toUpperCase() || '';

  if (upperExchange.includes('NASDAQ')) return 'NASDAQ';

  // Checked before NYSE because Finnhub names it "NYSE MKT LLC".
  if (['AMEX', 'NYSE AMERICAN', 'NYSE MKT'].some((name) => upperExchange.includes(name))) return 'AMEX';

  // Finnhub spells NYSE out as "NEW YORK STOCK EXCHANGE, INC."
  if (upperExchange.includes('NYSE') || upperExchange.includes('NEW YORK STOCK EXCHANGE')) return 'NYSE';

  if (upperExchange.includes('BATS')) return 'CBOE';
  if (upperExchange.includes('OTC MARKETS')) return 'OTC';
};

const LISTING_WAIT_MS = 200;

/**
 * The lists take seconds to download after a restart. When a company's profile already names its exchange,
 * this waits only briefly, and the lists finish loading in the background.
 */
export const waitForListing = (listing: ReturnType<typeof getUsListing>, profileExchange?: string) => {
  if (!getTradingViewExchange(profileExchange)) return listing;

  const timeout = new Promise<undefined>((resolve) => setTimeout(resolve, LISTING_WAIT_MS, undefined));
  return Promise.race([listing, timeout]);
};

/** The symbol with its exchange, like "NASDAQ:AAPL". */
export const getTradingViewSymbol = (
  symbol: string,
  listing: UsListing | null | undefined,
  profileExchange?: string
) => {
  // The daily exchange lists come first, since a profile can still name the exchange a stock has left.
  // US stocks missing from both trade over the counter.
  const exchange =
    listing?.exchange ?? getTradingViewExchange(profileExchange) ?? (listing === null ? 'OTC' : undefined);
  // Without an exchange, technical analysis says "Permission denied" for ETFs and over-the-counter stocks.
  return exchange ? `${exchange}:${symbol}` : symbol;
};

/** Ignores case, accents, and punctuation, so "nestlé" finds NESTLE and "coca cola" finds COCA-COLA. */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f']/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();

/** Lower is better. Undefined means no match. */
const getMatchRank = (listing: UsListing, query: string) => {
  const name = normalize(listing.name);
  const symbol = normalize(listing.symbol);

  if (symbol === query) return 0;
  // Compared without spaces, so "jp morgan" finds JPMORGAN.
  if (name.replaceAll(' ', '').startsWith(query.replaceAll(' ', ''))) {
    if (POPULAR_STOCK_SYMBOLS.includes(listing.symbol)) return 1;
    return STOCK_TYPES.has(listing.type) && `${name} `.startsWith(`${query} `) ? 2 : 3;
  }
  if (symbol.startsWith(query)) return 4;
  if (` ${name}`.includes(` ${query}`)) return 5;
};

/** Finds listings by symbol or company name, best matches first. */
export async function searchUsListings(search: string, limit: number): Promise<UsListing[]> {
  const normalized = normalize(search);
  if (!normalized) return [];
  const query = NICKNAMES[normalized] ?? normalized;

  return (await getUsListings())
    .flatMap((listing) => {
      const rank = UNSEARCHABLE_TYPES.has(listing.type) ? undefined : getMatchRank(listing, query);
      return rank === undefined ? [] : [{ listing, rank }];
    })
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        // Then stocks before funds, main exchanges before over-the-counter, and shorter names first.
        Number(STOCK_TYPES.has(b.listing.type)) - Number(STOCK_TYPES.has(a.listing.type)) ||
        Number(a.listing.exchange === 'OTC') - Number(b.listing.exchange === 'OTC') ||
        a.listing.name.length - b.listing.name.length
    )
    .slice(0, limit)
    .map(({ listing }) => listing);
}
