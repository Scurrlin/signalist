export const EMAIL_VALIDATION = {
    required: 'Email is required',
    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email address' },
};

// TradingView widgets
export const tradingViewScriptUrl = (widget: `tv-${string}`) =>
    `https://widgets.tradingview-widget.com/w/en/${widget}.js`;

// Each set of options is written as attributes on the widget's tag, so names use dashes and lists are JSON.
const MARKET_SECTORS = JSON.stringify([
    { sectionName: 'Finance', symbols: ['NYSE:JPM', 'NYSE:WFC', 'NYSE:BAC', 'NYSE:STT', 'NYSE:BLK'] },
    { sectionName: 'Technology', symbols: ['NASDAQ:AAPL', 'NASDAQ:GOOGL', 'NASDAQ:MSFT', 'NASDAQ:META', 'NASDAQ:NVDA'] },
    { sectionName: 'Retail', symbols: ['NASDAQ:AMZN', 'NYSE:BABA', 'NYSE:GME', 'NASDAQ:WMT', 'NASDAQ:COST'] },
    { sectionName: 'Streaming', symbols: ['NASDAQ:NFLX', 'NYSE:DIS', 'NYSE:SPOT', 'NASDAQ:FOXA', 'NYSE:SKYD'] },
]);

export const MARKET_OVERVIEW_OPTIONS = {
    'symbol-sectors': MARKET_SECTORS,
    'time-frame': '12M',
};

export const HEATMAP_OPTIONS = {
    'data-source': 'SPX500',
    grouping: 'sector',
};

export const TOP_STORIES_OPTIONS = {
    'assets-type': 'stocks',
};

export const MARKET_DATA_OPTIONS = {
    'symbol-sectors': MARKET_SECTORS,
};

export const STOCK_NEWS_OPTIONS = (symbol: string) => ({
    symbol,
    'news-type': 'all', // "top-stories" is empty for many stocks
});

export const MINI_CHART_OPTIONS = (symbol: string) => ({
    symbol,
    'time-frame': '12M',
    'show-time-scale': true,
});

export const CANDLE_CHART_OPTIONS = (symbol: string) => ({
    symbol,
    interval: '1D',
    'hide-snapshot-button': true,
});

export const TECHNICAL_ANALYSIS_OPTIONS = (symbol: string) => ({
    symbol,
    interval: '60', // minutes
    'ratings-display-mode': 'gauge-and-stats',
});

export const FINANCIALS_OPTIONS = (symbol: string, isFund: boolean) => ({
    symbol,
    // TradingView's default wide layout puts both ETF sections in the second column.
    ...(isFund && { columns: JSON.stringify([['price_history', 'dividends']]) }),
});

// Shown while a watchlist is empty. The S&P 500 index itself isn't in Finnhub's free plan or TradingView's widgets, so this is the fund that tracks it.
export const MARKET_FUND = { symbol: 'SPY', company: 'S&P 500 ETF', tradingViewSymbol: 'AMEX:SPY' };

// The funds that follow the main US indexes, for the same reason. QQQ follows the Nasdaq 100, not the Nasdaq Composite.
export const MARKET_FUNDS = [
    { symbol: 'SPY', label: 'S&P 500' },
    { symbol: 'QQQ', label: 'Nasdaq 100' },
    { symbol: 'DIA', label: 'Dow 30' },
];

// Offered on short watchlists
export const SUGGESTED_STOCKS = [
    { symbol: 'AAPL', name: 'Apple Inc.', tradingViewSymbol: 'NASDAQ:AAPL' },
    { symbol: 'MSFT', name: 'Microsoft Corporation', tradingViewSymbol: 'NASDAQ:MSFT' },
    { symbol: 'GOOGL', name: 'Alphabet Inc.', tradingViewSymbol: 'NASDAQ:GOOGL' },
    { symbol: 'AMZN', name: 'Amazon.com Inc', tradingViewSymbol: 'NASDAQ:AMZN' },
    { symbol: 'TSLA', name: 'Tesla Inc', tradingViewSymbol: 'NASDAQ:TSLA' },
    { symbol: 'META', name: 'Meta Platforms Inc', tradingViewSymbol: 'NASDAQ:META' },
    { symbol: 'NVDA', name: 'NVIDIA Corp', tradingViewSymbol: 'NASDAQ:NVDA' },
    { symbol: 'NFLX', name: 'Netflix Inc', tradingViewSymbol: 'NASDAQ:NFLX' },
    { symbol: 'ORCL', name: 'Oracle Corp', tradingViewSymbol: 'NYSE:ORCL' },
];

export const POPULAR_STOCK_SYMBOLS = [
    // Tech Giants (the big technology companies)
    'AAPL',
    'MSFT',
    'GOOGL',
    'AMZN',
    'TSLA',
    'META',
    'NVDA',
    'NFLX',
    'ORCL',
    'CRM',

    // Growing Tech Companies
    'ADBE',
    'INTC',
    'AMD',
    'PYPL',
    'UBER',
    'ZM',
    'SPOT',
    'XYZ',
    'SHOP',
    'CMCSA',

    // Newer Tech Companies
    'SNOW',
    'PLTR',
    'COIN',
    'RBLX',
    'DDOG',
    'CRWD',
    'NET',
    'OKTA',
    'TWLO',
    'APP',

    // Consumer & Delivery Apps
    'DOCU',
    'PTON',
    'PINS',
    'SNAP',
    'LYFT',
    'DASH',
    'ABNB',
    'RIVN',
    'LCID',
    'NIO',

    // International Companies
    'XPEV',
    'LI',
    'BABA',
    'JD',
    'PDD',
    'TME',
    'BILI',
    'DIDIY',
    'GRAB',
    'SE',
];
