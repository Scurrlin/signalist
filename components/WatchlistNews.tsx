'use client';

import { useEffect, useState } from 'react';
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
  /** Turns every stock's news back on. */
  onReset: () => void;
}

const ARTICLE_LIMIT = 12;

const formatAge = (timestamp: number) => {
  const hours = Math.floor((Date.now() / 1000 - timestamp) / 3600);

  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

export default function WatchlistNews({ stocks, initialNews, updatingSymbol, onToggle, onReset }: WatchlistNewsProps) {
  const newsStocks = stocks.filter((stock) => stock.newsEnabled !== false);
  const symbolList = newsStocks.map((stock) => stock.symbol).join();
  const [news, setNews] = useState({ symbolList, articles: initialNews });

  const [prevInitialNews, setPrevInitialNews] = useState(initialNews);
  if (initialNews !== prevInitialNews) {
    setPrevInitialNews(initialNews);
    setNews({ symbolList, articles: initialNews });
  }

  const isLoading = symbolList !== news.symbolList;

  // Loads news again whenever a stock is added, removed, or has its news turned on or off.
  useEffect(() => {
    if (!isLoading) return;

    let isCurrent = true;
    const showNews = (articles?: MarketNewsArticle[]) => {
      if (isCurrent) setNews((prev) => ({ symbolList, articles: articles ?? prev.articles }));
    };

    if (!symbolList) {
      showNews([]);
      return;
    }

    getNews(symbolList.split(','), ARTICLE_LIMIT)
      .then(showNews)
      .catch(() => {
        // The id keeps repeated failures to one toast.
        if (isCurrent) toast.error('Failed to load news', { id: 'watchlist-news' });
        showNews();
      });

    return () => {
      isCurrent = false;
    };
  }, [isLoading, symbolList]);

  // Hides a stock's articles right away, before the new ones load.
  // General market news, which fills out a short list, isn't tied to a stock.
  const articles = news.articles
    .map((article) => ({ ...article, stock: newsStocks.find((stock) => stock.symbol === article.related) }))
    .filter((article) => article.category !== 'company' || article.stock);

  return (
    <section className="watchlist-news">
      <div className="watchlist-news-header">
        <div className="mb-3 flex items-center gap-2.5 px-4">
          <h2 className="text-lg font-semibold md:text-xl">News</h2>
          {newsStocks.length < stocks.length && (
            <button
              type="button"
              onClick={onReset}
              className="watchlist-news-reset"
              title="Show news for all stocks"
              aria-label="Show news for all stocks"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="watchlist-news-pills" role="group" aria-label="Stocks shown in news">
          {stocks.map((stock) => (
            <button
              key={stock.symbol}
              type="button"
              onClick={() => onToggle(stock)}
              disabled={updatingSymbol === stock.symbol}
              aria-pressed={stock.newsEnabled !== false}
              className="watchlist-news-pill btn"
            >
              {stock.symbol}
            </button>
          ))}
        </div>
      </div>

      {newsStocks.length > 0 && articles.length > 0 ? (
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
          {newsStocks.length === 0
            ? 'No News is Good News'
            : isLoading
              ? 'Loading news...'
              : 'No watchlist news is available right now.'}
        </div>
      )}
    </section>
  );
}
