import Image from 'next/image';
import BrandLogo from "@/components/BrandLogo";
import MarketPreview from "@/components/MarketPreview";
import {getServerSession} from "@/lib/better-auth/session";
import {getMarketFunds} from "@/lib/finnhub";
import {redirect} from "next/navigation";

const Layout = async ({ children }: { children : React.ReactNode }) => {
    const session = await getServerSession()

    if(session?.user) redirect('/')

    return (
        <main className="auth-layout">
            <section className="auth-form-section scrollbar-hide-default">
                <div className="auth-form-panel">
                    <BrandLogo className="auth-logo" />
                    {children}
                </div>
            </section>

            <section className="auth-hero" aria-label="Market today">
                <Image src="/assets/icons/TradingView_Logo.svg" width={54} height={42}
                    alt="TradingView" className="auth-tv-logo" />
                <MarketPreview funds={getMarketFunds()} />
            </section>
        </main>
    )
}
export default Layout
