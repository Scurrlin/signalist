'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { getNews } from '@/lib/actions/finnhub.actions';
import { cn } from '@/lib/utils';
import StockLogo from './StockLogo';

interface WatchlistNewsProps {
  /** The stocks with news turned on. */
  stocks: StockWithData[];
  initialNews: MarketNewsArticle[];
}

const ALL = 'All';
const ARTICLE_LIMIT = 12;

const formatAge = (timestamp: number) => {
  const hours = Math.floor((Date.now() / 1000 - timestamp) / 3600);

  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

export default function WatchlistNews({ stocks, initialNews }: WatchlistNewsProps) {
  // Articles by filter. A stock's own feed loads the first time it's picked.
  const [feeds, setFeeds] = useState<Record<string, MarketNewsArticle[]>>({ [ALL]: initialNews });
  const [selected, setSelected] = useState(ALL);
  const [loadingFilter, setLoadingFilter] = useState<string | null>(null);

  const [prevInitialNews, setPrevInitialNews] = useState(initialNews);
  if (initialNews !== prevInitialNews) {
    setPrevInitialNews(initialNews);
    setFeeds({ [ALL]: initialNews });
    setSelected(ALL);
  }

  const stocksBySymbol = new Map(stocks.map((stock) => [stock.symbol, stock]));
  // The picked stock can be removed, or have its news turned off.
  const filter = stocksBySymbol.has(selected) ? selected : ALL;
  const isLoading = loadingFilter === filter;
  // General market news, shown when no stock has any, isn't tied to a stock.
  const articles = (feeds[filter] ?? []).filter(
    (article) => article.category !== 'company' || stocksBySymbol.has(article.related)
  );

  const loadNews = async (nextFilter: string) => {
    setLoadingFilter(nextFilter);

    try {
      const symbols = nextFilter === ALL ? stocks.map((stock) => stock.symbol) : [nextFilter];
      const news = await getNews(symbols, ARTICLE_LIMIT);
      const nextArticles = nextFilter === ALL ? news : news.filter((article) => article.related === nextFilter);
      setFeeds((prev) => ({ ...prev, [nextFilter]: nextArticles }));
    } catch {
      toast.error('Failed to load news');
    } finally {
      setLoadingFilter((current) => (current === nextFilter ? null : current));
    }
  };

  const handleSelect = (nextFilter: string) => {
    setSelected(nextFilter);
    if (!feeds[nextFilter]) void loadNews(nextFilter);
  };

  return (
    <section>
      <div className="watchlist-header">
        <h2 className="watchlist-title">News</h2>
        {stocks.length > 0 && (
          <button
            type="button"
            onClick={() => void loadNews(filter)}
            disabled={isLoading}
            className="watchlist-icon-btn"
            title="Refresh news"
            aria-label="Refresh news"
          >
            <RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />
          </button>
        )}
      </div>

      {stocks.length > 0 && (
        <div className="news-filters" role="group" aria-label="Filter news by stock">
          {[ALL, ...stocks.map((stock) => stock.symbol)].map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => handleSelect(option)}
              aria-pressed={option === filter}
              className="news-filter"
            >
              {option}
            </button>
          ))}
        </div>
      )}

      {stocks.length > 0 && articles.length > 0 ? (
        <div className="watchlist-news">
          {articles.map((article) => {
            const symbol = article.category === 'company' ? article.related : undefined;

            return (
              <a
                key={`${article.id}-${article.url}`}
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="news-item"
              >
                <p className="news-meta">
                  {symbol && <StockLogo symbol={symbol} logo={stocksBySymbol.get(symbol)?.logo} size={18} />}
                  <span className="font-medium text-gray-400">{symbol ?? 'Market'}</span>
                  {/* The time can tick over between the server's render and the browser's. */}
                  <span className="truncate" suppressHydrationWarning>
                    {article.source} · {formatAge(article.datetime)}
                  </span>
                </p>
                <h3 className="news-title">{article.headline}</h3>
                <p className="news-summary">{article.summary}</p>
              </a>
            );
          })}
        </div>
      ) : (
        <div className="watchlist-news-empty">
          {stocks.length === 0
            ? 'No News is Good News'
            : !feeds[filter] && isLoading
              ? 'Loading news...'
              : filter === ALL
                ? 'No watchlist news is available right now.'
                : `No ${filter} news in the last 5 days.`}
        </div>
      )}
    </section>
  );
}
