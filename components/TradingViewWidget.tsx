'use client';

import { useRouter } from 'next/navigation';
import Script from 'next/script';
import { createElement, type ReactNode, useCallback, useState } from 'react';
import { tradingViewScriptUrl } from '@/lib/constants';
import { cn } from '@/lib/utils';

export type TradingViewOptions = Record<string, string | boolean>;

interface TradingViewWidgetProps {
    title?: string;
    /** The widget's tag name, which is also its script name. */
    widget: `tv-${string}`;
    options?: TradingViewOptions;
    /** Set the height here, e.g. "h-[600px]". */
    className?: string;
    skeleton?: ReactNode;
}

const TradingViewWidget = ({ title, widget, options, className, skeleton }: TradingViewWidgetProps) => {
    const router = useRouter();
    const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
    const src = tradingViewScriptUrl(widget);
    const waiting = !!skeleton && status !== 'ready';
    const loading = waiting && status === 'loading';

    // React can miss custom event props when hydrating server-rendered widgets.
    // A ref binds the native listeners before the module starts on a direct visit.
    const watchWidget = useCallback((node: HTMLElement | null) => {
        if (!node) return;
        const ready = () => setStatus('ready');
        const failed = () => setStatus('failed');
        node.addEventListener('tv-widget-ready', ready);
        node.addEventListener('tv-widget-error', failed);

        // A blocked iframe may never signal. The heatmap normally waits until
        // it's in view, so start the deadline there and accept late ready events.
        let timeout: number;
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            observer.disconnect();
            timeout = window.setTimeout(failed, 15000);
        });
        observer.observe(node);
        return () => {
            observer.disconnect();
            window.clearTimeout(timeout);
            node.removeEventListener('tv-widget-ready', ready);
            node.removeEventListener('tv-widget-error', failed);
        };
    }, []);

    const openStock = (event: CustomEvent<{ context?: { symbol?: string } }>) => {
        const symbol = event.detail.context?.symbol?.split(':').pop();
        if (!symbol) return;
        event.preventDefault();
        router.push(`/stocks/${encodeURIComponent(symbol)}`);
    };
    return (
        <div className="@container w-full">
            {title && <h3 className="font-semibold text-2xl text-gray-100 mb-5">{title}</h3>}
            <div className={cn('tradingview-widget-container widget-overlay-frame', className)} aria-busy={loading || undefined}>
                {skeleton ? (
                    <Script type="module" src={src} crossOrigin="anonymous" onError={() => setStatus('failed')} />
                ) : <script async type="module" src={src} />}
                {/* The widget can add classes before React hydrates it. */}
                {createElement(widget, {
                    theme: 'dark', ...options, 'ontv-link-open': openStock, suppressHydrationWarning: true,
                    ref: waiting ? watchWidget : undefined,
                    inert: waiting || undefined,
                })}
                {loading && skeleton}
                {status === 'failed' && (
                    <p role="status" className="absolute inset-0 grid place-items-center bg-gray-800 px-5 text-center text-sm text-gray-500">
                        Widget unavailable. Reload the page to try again.
                    </p>
                )}
            </div>
        </div>
    );
};

export default TradingViewWidget;
