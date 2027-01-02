import Image from 'next/image';
import BrandLogo from "@/components/BrandLogo";
import MarketHero from "@/components/MarketHero";
import {getServerSession} from "@/lib/better-auth/session";
import {tradingViewScriptUrl} from "@/lib/constants";
import {redirect} from "next/navigation";

const Layout = async ({ children }: { children : React.ReactNode }) => {
    const session = await getServerSession()

    if(session?.user) redirect('/')

    return (
        <main className="auth-layout">
            <link rel="modulepreload" href={tradingViewScriptUrl('tv-market-overview')} fetchPriority="low" />
            <link rel="modulepreload" href={tradingViewScriptUrl('tv-heatmap')} fetchPriority="low" />

            <section className="auth-form-section scrollbar-hide-default">
                <div className="auth-form-panel">
                    <BrandLogo className="auth-logo" />
                    {children}
                    <a href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer" className="auth-tv-wordmark">
                        <Image src="/assets/icons/TradingView_Logo_Full.svg" width={1508} height={257}
                            alt="TradingView" className="h-auto w-full" />
                    </a>
                </div>
            </section>

            <MarketHero />
        </main>
    )
}
export default Layout
