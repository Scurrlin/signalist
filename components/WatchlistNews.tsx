'use client';

import { useState } from 'react';
import { Newspaper, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { getNews } from '@/lib/actions/finnhub.actions';
import TickerTag from './TickerTag';

interface WatchlistNewsProps {
  stocks: StockWithData[];
  initialNews: MarketNewsArticle[];
  /** The stock whose news setting is being saved. */
  updatingSymbol: string | null;
  onToggle: (stock: StockWithData) => void;
}

const ARTICLE_LIMIT = 12;
const MARKET_ARTICLE_LIMIT = 6;

const formatAge = (timestamp: number) => {
  const hours = Math.floor((Date.now() / 1000 - timestamp) / 3600);

  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

const getNewsStocks = (stocks: StockWithData[]) => stocks.filter((stock) => stock.newsEnabled !== false);

/** Which news a watchlist gets: the same for the same stocks, whatever their order. */
const getNewsKey = (stocks: StockWithData[]) =>
  stocks.length === 0 ? 'market' : getNewsStocks(stocks).map((stock) => stock.symbol).sort().join();

/** An empty watchlist gets general market news. */
const loadNews = async (stocks: StockWithData[]) => {
  if (stocks.length === 0) return getNews([], MARKET_ARTICLE_LIMIT);

  const symbols = getNewsStocks(stocks).map((stock) => stock.symbol);
  return symbols.length > 0 ? getNews(symbols, ARTICLE_LIMIT) : [];
};

export default function WatchlistNews({ stocks, initialNews, updatingSymbol, onToggle }: WatchlistNewsProps) {
  // The stories on screen and the watchlist they were loaded for. Only the refresh button changes them.
  const [news, setNews] = useState({ stocks, articles: initialNews });
  const [isLoading, setIsLoading] = useState(false);

  const hasChanges = getNewsKey(stocks) !== getNewsKey(news.stocks);
  const isAllOff = stocks.length > 0 && getNewsStocks(stocks).length === 0;

  const handleRefresh = async () => {
    setIsLoading(true);

    try {
      setNews({ stocks, articles: await loadNews(stocks) });
    } catch {
      // The id keeps repeated failures to one toast.
      toast.error('Failed to load news', { id: 'watchlist-news' });
    }

    setIsLoading(false);
  };

  // A stock removed from the watchlist keeps its stories until the next refresh.
  // General market news, which fills out a short list, isn't tied to a stock.
  const articles = news.articles.map((article) => ({
    ...article,
    stock: [...stocks, ...news.stocks].find((stock) => stock.symbol === article.related),
  }));

  return (
    <section className="watchlist-news">
      <div className="watchlist-news-header">
        <div className="flex items-center gap-2.5 px-4">
          <h2 className="text-lg font-semibold md:text-xl">News</h2>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={!hasChanges || isLoading}
            aria-busy={isLoading}
            className="watchlist-news-refresh"
            title="Refresh news"
            aria-label="Refresh news"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
          </button>
        </div>
        {stocks.length > 0 && (
          <div className="watchlist-news-pills" role="group" aria-label="Stocks shown in news">
            {stocks.map((stock) => (
              <button
                key={stock.symbol}
                type="button"
                onClick={() => onToggle(stock)}
                disabled={isLoading || updatingSymbol === stock.symbol}
                aria-pressed={stock.newsEnabled !== false}
                className="watchlist-news-pill btn"
              >
                {stock.symbol}
              </button>
            ))}
          </div>
        )}
      </div>

      {articles.length > 0 ? (
        <div className="watchlist-news-stories">
          {articles.map((article) => (
            <a
              key={`${article.id}-${article.url}`}
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="news-item"
            >
              <div className="news-meta">
                {article.stock ? (
                  <TickerTag
                    symbol={article.stock.symbol}
                    tradingViewSymbol={article.stock.tradingViewSymbol}
                    size="small"
                  />
                ) : (
                  <>
                    <span className="news-market-icon">
                      <Newspaper className="size-2.5" aria-hidden="true" />
                    </span>
                    {article.source}
                  </>
                )}
                {/* The time can tick over between the server's render and the browser's. */}
                <span className="text-gray-500" suppressHydrationWarning>{formatAge(article.datetime)}</span>
              </div>
              <h3 className="news-title">{article.headline}</h3>
            </a>
          ))}
        </div>
      ) : (
        <div className="watchlist-news-empty">
          {isAllOff
            ? 'No News is Good News'
            : hasChanges
              ? 'Refresh to load news.'
              : 'No news is available right now.'}
        </div>
      )}
    </section>
  );
}
