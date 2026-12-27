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
        disabled?: boolean;
        value?: string;
    };

    type FooterLinkProps = {
        text: string;
        linkText: string;
        href: string;
    };

    type SearchCommandProps = {
        renderAs?: 'button' | 'text' | 'hidden';
        label?: string;
        onSearchOpen?: () => void;
        externalOpen?: boolean;
        onExternalOpenChange?: (open: boolean) => void;
        userId?: string;
        isGuest?: boolean;
        watchlistSymbols?: string[];
        onWatchlistToggle?: (stock: StockWithWatchlistStatus, isAdded: boolean) => void;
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

    type WatchlistButtonProps = {
        symbol: string;
        isInWatchlist: boolean;
        onWatchlistChange?: (symbol: string, isAdded: boolean) => Promise<void>;
        isGuest?: boolean;
    };

    type QuoteData = {
        c?: number;
        d?: number;
        dp?: number;
        t?: number;
    };

    type ProfileData = {
        name?: string;
        exchange?: string;
        logo?: string;
        marketCapitalization?: number;
    };

    type FinancialsData = {
        metric?: { [key: string]: number };
    };

    type StockWithData = {
        userId: string;
        symbol: string;
        /** With its exchange, like "NASDAQ:AAPL". */
        tradingViewSymbol?: string;
        company: string;
        addedAt: Date;
        currentPrice?: number;
        change?: number;
        changePercent?: number;
        /** When the price is from, in seconds. */
        quoteTime?: number;
        yearLow?: number;
        yearHigh?: number;
        /** In millions. */
        marketCap?: number;
        peRatio?: number;
        logo?: string;
        newsEnabled?: boolean;
    };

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
        summary: string;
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
