'use client';

import { useEffect, useState } from 'react';
import TradingViewWidget from './TradingViewWidget';

interface ResponsiveStockChartProps {
    scriptUrl: string;
    defaultConfig: Record<string, unknown>;
    detailsConfig: Record<string, unknown>;
    height?: number | string;
    className?: string;
    /** Screen width, in px, where detailsConfig takes over from defaultConfig. */
    minWidth?: number;
}

export default function ResponsiveStockChart({
    scriptUrl,
    defaultConfig,
    detailsConfig,
    height = 600,
    className,
    minWidth = 1024,
}: ResponsiveStockChartProps) {
    const [isLargeScreen, setIsLargeScreen] = useState(false);

    useEffect(() => {
        const mediaQuery = window.matchMedia(`(min-width: ${minWidth}px)`);
        const syncScreenSize = () => setIsLargeScreen(mediaQuery.matches);

        syncScreenSize();
        mediaQuery.addEventListener('change', syncScreenSize);

        return () => {
            mediaQuery.removeEventListener('change', syncScreenSize);
        };
    }, [minWidth]);

    const config = isLargeScreen ? detailsConfig : defaultConfig;

    return (
        <TradingViewWidget
            key={isLargeScreen ? 'details-chart' : 'standard-chart'}
            scriptUrl={scriptUrl}
            config={config}
            className={className}
            height={height}
        />
    );
}
