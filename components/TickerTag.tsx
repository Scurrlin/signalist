import { createElement } from 'react';

interface TickerTagProps {
    symbol: string;
    /** The symbol with its exchange, like "NASDAQ:AAPL". */
    tradingViewSymbol?: string;
    size?: 'small' | 'medium';
}

/** A stock's logo and symbol, from TradingView. Shows the symbol alone until the widget loads. */
const TickerTag = ({ symbol, tradingViewSymbol = symbol, size = 'medium' }: TickerTagProps) => (
    <>
        <script async type="module" src="https://widgets.tradingview-widget.com/w/en/tv-ticker-tag.js" />
        <span className="sr-only">{symbol}</span>
        {/* Inert, so clicks go to the button or link around it instead of opening TradingView's popup. */}
        <span inert className={`ticker-tag ticker-tag-${size}`}>
            {createElement(
                'tv-ticker-tag',
                {
                    theme: 'dark',
                    symbol: tradingViewSymbol,
                    size,
                    'preserve-text': true,
                    'hide-background': true,
                    'hide-change': true,
                    suppressHydrationWarning: true,
                },
                symbol
            )}
        </span>
    </>
);

export default TickerTag;
