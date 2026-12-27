'use client';

import { useEffect, useState } from 'react';
import TradingViewWidget, { type TradingViewOptions } from './TradingViewWidget';

interface ResponsiveStockChartProps {
    options: TradingViewOptions;
    className?: string;
}

/** The candlestick chart, with TradingView's details panel on screens 1024px and wider. */
export default function ResponsiveStockChart({ options, className }: ResponsiveStockChartProps) {
    const [isLargeScreen, setIsLargeScreen] = useState(false);

    useEffect(() => {
        const mediaQuery = window.matchMedia('(min-width: 1024px)');
        const syncScreenSize = () => setIsLargeScreen(mediaQuery.matches);

        syncScreenSize();
        mediaQuery.addEventListener('change', syncScreenSize);

        return () => {
            mediaQuery.removeEventListener('change', syncScreenSize);
        };
    }, []);

    return (
        <TradingViewWidget
            widget="tv-advanced-chart"
            options={{ ...options, 'show-details': isLargeScreen }}
            className={className}
        />
    );
}
