import { getStockProfile } from './actions/finnhub.actions';
import { getTradingViewSymbol, getUsListing, waitForListing } from './us-listings';

// News and Research should always refer to the same listing, including for ETFs.
export async function getStockDetails(symbol: string) {
  const listingPromise = getUsListing(symbol);
  const profile = await getStockProfile(symbol);
  const listing = await waitForListing(listingPromise, profile?.exchange);
  const company = profile?.name || listing?.name || symbol;
  const tradingViewSymbol = getTradingViewSymbol(symbol, listing, profile?.exchange);
  const exchange = tradingViewSymbol.includes(':') ? tradingViewSymbol.split(':')[0] : undefined;

  return {
    profile, tradingViewSymbol, exchange,
    company,
    isFund: listing?.type === 'ETP',
    isUnavailable: listing === null && !profile?.name && symbol.includes('.'),
  };
}
