import { getStockProfile } from './actions/finnhub.actions';
import { getTradingViewSymbol, getUsListing, waitForListing } from './us-listings';

export async function getStockDetails(symbol: string) {
  const listingPromise = getUsListing(symbol);
  const profile = await getStockProfile(symbol);
  const listing = await waitForListing(listingPromise, profile?.exchange);
  const company = profile?.name || listing?.name || symbol;
  const tradingViewSymbol = getTradingViewSymbol(symbol, listing, profile?.exchange);

  return {
    company, tradingViewSymbol,
    isFund: listing?.type === 'ETP',
    isUnavailable: listing === null && !profile?.name && symbol.includes('.'),
  };
}
