'use client';

import { use, useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { getNews } from '@/lib/actions/finnhub.actions';
import TickerTag from './TickerTag';

interface WatchlistNewsProps {
  stocks: StockWithData[];
  initialStocks: StockWithData[];
  initialNews: Promise<MarketNewsArticle[]>;
  /** The stock whose news setting is being saved. */
  updatingSymbol: string | null;
  onToggle: (stock: StockWithData) => void;
}

const ARTICLE_LIMIT = 12;

const formatAge = (timestamp: number) => {
  const minutes = Math.floor((Date.now() / 1000 - timestamp) / 60);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

const getNewsStocks = (stocks: StockWithData[]) => stocks.filter((stock) => stock.newsEnabled !== false);

/** Which news a watchlist gets: the same for the same stocks, whatever their order. */
const getNewsKey = (stocks: StockWithData[]) =>
  stocks.length === 0 ? 'market' : getNewsStocks(stocks).map((stock) => stock.symbol).sort().join();

/** An empty watchlist gets general market news. */
const loadNews = async (stocks: StockWithData[]) => {
  if (stocks.length === 0) return getNews([], ARTICLE_LIMIT);

  const symbols = getNewsStocks(stocks).map((stock) => stock.symbol);
  return symbols.length > 0 ? getNews(symbols, ARTICLE_LIMIT) : [];
};

type Story = MarketNewsArticle & { stock?: StockWithData };

function LeadPhoto({ image }: { image?: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="news-photo">
      <Image
        src={image && !failed ? image : '/assets/images/market-globe.jpg'}
        alt=""
        fill
        unoptimized
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

function NewsStory({ article, lead = false }: { article: Story; lead?: boolean }) {
  const { stock, image, headline, summary, source, datetime, url } = article;

  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={lead ? 'news-item news-lead' : 'news-item'}>
      {lead && <LeadPhoto key={image} image={image} />}
      <div className="min-w-0 grow">
        <div className="news-meta">
          {stock && <TickerTag symbol={stock.symbol} tradingViewSymbol={stock.tradingViewSymbol} size="small" />}
          <span className="truncate">{source}</span>
          <span aria-hidden="true">·</span>
          <time className="shrink-0" dateTime={new Date(datetime * 1000).toISOString()} suppressHydrationWarning>
            {formatAge(datetime)}
          </time>
          <ArrowUpRight className="ml-auto size-4 shrink-0" aria-hidden="true" />
        </div>
        <h3 className="news-title">{headline}</h3>
        {lead && summary && <p className="news-summary">{summary}</p>}
      </div>
    </a>
  );
}

export default function WatchlistNews({ stocks, initialStocks, initialNews, updatingSymbol, onToggle }: WatchlistNewsProps) {
  // The stories on screen and the watchlist they were loaded for. Only the refresh button changes them.
  const [news, setNews] = useState({ stocks: initialStocks, articles: use(initialNews) });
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
  const articles = news.articles.map(article => ({
    ...article,
    stock: [...stocks, ...news.stocks].find((stock) => stock.symbol === article.related),
  }));

  // Feature one of the first stories without losing the rest of the feed's order.
  const top = articles.slice(0, 4);
  const lead = top.find(item => item.image && item.summary) ?? top.find(item => item.image) ?? articles[0];
  const rest = articles.filter(article => article !== lead);

  return (
    <section className="watchlist-news">
      <div className="watchlist-news-header">
        <div className="flex items-center gap-2.5 px-4">
          <h2 className="text-lg font-semibold md:text-xl">{news.stocks.length ? 'Watchlist news' : 'Market news'}</h2>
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

      {lead ? (
        <div className="watchlist-news-stories">
          <NewsStory article={lead} key={lead.url} lead />
          {rest.map(article => <NewsStory key={article.url} article={article} />)}
        </div>
      ) : (
        <div className="watchlist-news-empty">
          {isAllOff
            ? 'Select a ticker above and refresh to see its news.'
            : hasChanges
              ? 'Refresh to load news.'
              : 'No news is available right now.'}
        </div>
      )}
    </section>
  );
}
