import type { FieldError, RegisterOptions, UseFormRegister } from 'react-hook-form';

declare global {
    type SignInFormData = {
        email: string;
        password: string;
    };

    type SignUpFormData = {
        fullName: string;
        email: string;
        password: string;
    };

    type FormInputProps = {
        name: string;
        label: string;
        placeholder: string;
        type?: string;
        register: UseFormRegister;
        error?: FieldError;
        validation?: RegisterOptions;
        autoComplete?: string;
        disabled?: boolean;
        value?: string;
    };

    type FooterLinkProps = {
        text: string;
        linkText: string;
        href: string;
    };

    type SearchCommandProps = {
        renderAs?: 'button' | 'header' | 'icon' | 'news';
        externalOpen?: boolean;
        onExternalOpenChange?: (open: boolean) => void;
        watchlistSymbols?: string[];
        onWatchlistToggle?: (stock: StockWithWatchlistStatus, isAdded: boolean) => void;
        label?: string;
        userId?: string;
    };

    type User = {
        id: string;
        name: string;
        email: string;
    };

    type Stock = {
        symbol: string;
        name: string;
        exchange: string;
        type: string;
    };

    type StockWithWatchlistStatus = Stock & {
        isInWatchlist: boolean;
    };

    type FinnhubSearchResult = {
        symbol: string;
        description: string;
        displaySymbol?: string;
        type: string;
    };

    type StockDetailsPageProps = {
        params: Promise<{
            symbol: string;
        }>;
    };

    type QuoteData = {
        /** The latest price. */
        c?: number;
        /** The day's change, in percent. */
        dp?: number;
        d?: number;
        /** The previous close. */
        pc?: number;
        /** When the price is from, in seconds. */
        t?: number;
    };

    type MarketFund = {
        symbol: string;
        /** The index it follows. */
        label: string;
        price?: number;
        change?: number;
        changePercent?: number;
        /** Like "Dec 31". */
        date?: string;
        /** The past year's heights, from 0 to 1 (see price-curve.ts). */
        curve: number[] | null;
    };

    type ProfileData = {
        name?: string;
        exchange?: string;
        logo?: string;
        currency?: string;
        /** In millions, like the shares. */
        marketCapitalization?: number;
        shareOutstanding?: number;
        country?: string;
        weburl?: string;
        ipo?: string;
        finnhubIndustry?: string;
    };

    type EarningsData = {
        earningsCalendar?: { date: string }[];
    };

    type FinancialsData = {
        metric?: { [key: string]: number | undefined };
    };

    type StockSnapshot = {
        symbol: string;
        company: string;
        currentPrice?: number;
        quotedAt?: number;
        change?: number;
        changePercent?: number;
        curve: number[] | null;
    };

    type StockWithData = {
        userId: string;
        symbol: string;
        /** With its exchange, like "NASDAQ:AAPL". */
        tradingViewSymbol?: string;
        company: string;
        addedAt: Date;
        currentPrice?: number;
        changePercent?: number;
        /** Price changes over each period, in percent. */
        weekReturn?: number;
        threeMonthReturn?: number;
        yearReturn?: number;
        yearLow?: number;
        yearHigh?: number;
        /** In millions. */
        marketCap?: number;
        peRatio?: number;
        eps?: number;
        /** In millions of shares a day. */
        averageVolume?: number;
        beta?: number;
        /** In percent. */
        dividendYield?: number;
        /** From a year earlier, in percent. */
        salesGrowth?: number;
        /** In percent. */
        profitMargin?: number;
        priceToSales?: number;
        /** Like "2027-01-27". */
        nextEarnings?: string;
        logo?: string;
        newsEnabled?: boolean;
    };

    /** What a watchlist row and the chart beside it show. */
    type WatchlistQuote = Pick<StockWithData, 'symbol' | 'tradingViewSymbol' | 'company' | 'currentPrice' | 'changePercent'>;

    /** What Undo needs to put a removed stock back as it was. */
    type RemovedStock = Pick<StockWithData, 'symbol' | 'company' | 'addedAt' | 'newsEnabled'>;

    type WatchlistResult = {
        success: boolean;
        error?: string;
        removed?: RemovedStock;
    };

    type MarketNewsArticle = {
        id: number;
        headline: string;
        summary?: string;
        source: string;
        url: string;
        datetime: number;
        category: string;
        related: string;
        image?: string;
    };

    type RawNewsArticle = {
        id: number;
        headline?: string;
        summary?: string;
        source?: string;
        url?: string;
        datetime?: number;
        image?: string;
        category?: string;
        related?: string;
    };
}

export {};
