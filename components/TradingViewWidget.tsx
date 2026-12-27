import { createElement } from 'react';
import { cn } from '@/lib/utils';

export type TradingViewOptions = Record<string, string | boolean>;

interface TradingViewWidgetProps {
    title?: string;
    /** The widget's tag name, which is also its script name. */
    widget: `tv-${string}`;
    options?: TradingViewOptions;
    /** Set the height here, e.g. "h-[600px]". */
    className?: string;
}

const TradingViewWidget = ({ title, widget, options, className }: TradingViewWidgetProps) => (
    <div className="@container w-full">
        {title && <h3 className="font-semibold text-2xl text-gray-100 mb-5">{title}</h3>}
        <div className={cn('tradingview-widget-container widget-overlay-frame', className)}>
            <script async type="module" src={`https://widgets.tradingview-widget.com/w/en/${widget}.js`} />
            {/* The widget adds its own classes to its tag, sometimes before React loads. */}
            {createElement(widget, { theme: 'dark', ...options, suppressHydrationWarning: true })}
        </div>
    </div>
);

export default TradingViewWidget;
