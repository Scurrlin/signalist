'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { getNews } from '@/lib/actions/finnhub.actions';

interface WatchlistNewsProps {
  /** The stocks with news turned on. */
  symbols: string[];
  initialNews: MarketNewsArticle[];
}

const ARTICLE_LIMIT = 12;

const formatAge = (timestamp: number) => {
  const hours = Math.floor((Date.now() / 1000 - timestamp) / 3600);

  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

export default function WatchlistNews({ symbols, initialNews }: WatchlistNewsProps) {
  const symbolList = symbols.join();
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
        if (isCurrent) toast.error('Failed to load news');
        showNews();
      });

    return () => {
      isCurrent = false;
    };
  }, [isLoading, symbolList]);

  // Hides a stock's articles right away, before the new ones load.
  // General market news, shown when no stock has any, isn't tied to a stock.
  const articles = news.articles.filter(
    (article) => article.category !== 'company' || symbols.includes(article.related)
  );

  return (
    <section>
      <div className="watchlist-header">
        <h2 className="watchlist-title">News</h2>
      </div>

      {symbols.length > 0 && articles.length > 0 ? (
        <div className="watchlist-news">
          {articles.map((article) => (
            <a
              key={`${article.id}-${article.url}`}
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="news-item"
            >
              <span className="news-tag">{(article.related || article.category || 'News').toUpperCase()}</span>
              <h3 className="news-title">{article.headline}</h3>
              {/* The time can tick over between the server's render and the browser's. */}
              <p className="news-meta" suppressHydrationWarning>
                {article.source} | {formatAge(article.datetime)}
              </p>
              <p className="news-summary">{article.summary}</p>
              <span className="news-cta">Read More</span>
            </a>
          ))}
        </div>
      ) : (
        <div className="watchlist-news-empty">
          {symbols.length === 0
            ? 'No News is Good News'
            : isLoading
              ? 'Loading news...'
              : 'No watchlist news is available right now.'}
        </div>
      )}
    </section>
  );
}
