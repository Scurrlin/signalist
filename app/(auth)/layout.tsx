import Image from 'next/image';
import BrandLogo from "@/components/BrandLogo";
import MarketPreview from "@/components/MarketPreview";
import {getServerSession} from "@/lib/better-auth/session";
import {getMarketFunds} from "@/lib/finnhub";
import {redirect} from "next/navigation";

const tradingViewUrl = 'https://www.tradingview.com/';

const Layout = async ({ children }: { children : React.ReactNode }) => {
    const session = await getServerSession()

    if(session?.user) redirect('/')

    return (
        <main className="auth-layout">
            <section className="auth-form-section scrollbar-hide-default">
                <div className="auth-form-panel">
                    <BrandLogo className="auth-logo" />
                    {children}
                    <a href={tradingViewUrl} target="_blank" rel="noopener noreferrer" className="auth-tv-wordmark">
                        <Image src="/assets/icons/TradingView_Logo_Full.svg" width={1508} height={257}
                            alt="TradingView" className="h-auto w-full" />
                    </a>
                </div>
            </section>

            <section className="auth-hero" aria-label="Market today">
                <a href={tradingViewUrl} target="_blank" rel="noopener noreferrer" className="auth-tv-logo">
                    <Image src="/assets/icons/TradingView_Logo.svg" width={54} height={42} alt="TradingView" />
                </a>
                <MarketPreview funds={getMarketFunds()} />
            </section>
        </main>
    )
}
export default Layout
