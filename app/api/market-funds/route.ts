import { getMarketFunds } from '@/lib/finnhub';

export async function GET() {
  return Response.json(await getMarketFunds());
}
