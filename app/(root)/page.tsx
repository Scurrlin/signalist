import TradingViewWidget from "@/components/TradingViewWidget";
import {
    HEATMAP_OPTIONS,
    MARKET_DATA_OPTIONS,
    MARKET_OVERVIEW_OPTIONS,
    TOP_STORIES_OPTIONS
} from "@/lib/constants";
import { SITE_URL } from "@/lib/site";
import type { Metadata } from "next";

export const metadata: Metadata = {
    alternates: {
        canonical: SITE_URL,
    },
};

const Home = () => {
    return (
        <div className="flex min-h-screen home-wrapper flex-col gap-8">
            <section className="grid w-full gap-8 home-section">
                <div className="lg:col-span-1 xl:col-span-1">
                    <TradingViewWidget
                      title="Market Overview"
                      widget="tv-market-overview"
                      options={MARKET_OVERVIEW_OPTIONS}
                      className="market-overview-widget h-[600px]"
                    />
                </div>
                <div className="xl:col-span-2">
                    <TradingViewWidget
                        title="Stock Heatmap"
                        widget="tv-heatmap"
                        options={HEATMAP_OPTIONS}
                        className="h-[600px]"
                    />
                </div>
            </section>
            <section className="grid w-full gap-8 home-section">
                <div className="h-full lg:col-span-1 xl:col-span-1">
                    <TradingViewWidget
                        widget="tv-news-feed"
                        options={TOP_STORIES_OPTIONS}
                        className="h-[840px] lg:h-[896px]"
                    />
                </div>
                <div className="h-full lg:col-span-1 xl:col-span-2">
                    <TradingViewWidget
                        widget="tv-market-data"
                        options={MARKET_DATA_OPTIONS}
                        className="h-[896px]"
                    />
                </div>
            </section>
        </div>
    )
}

export default Home;
