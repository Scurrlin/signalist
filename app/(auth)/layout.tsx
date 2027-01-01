import { Suspense } from 'react';
import Waveform from '@/components/Waveform';
import BrandLogo from "@/components/BrandLogo";
import HeroWave from "@/components/HeroWave";
import {getServerSession} from "@/lib/better-auth/session";
import {getMarketFunds} from "@/lib/finnhub";
import {redirect} from "next/navigation";

async function MarketPreview() {
    return <HeroWave funds={await getMarketFunds()} />;
}

const Layout = async ({ children }: { children : React.ReactNode }) => {
    const session = await getServerSession()

    if(session?.user) redirect('/')

    return (
        <main className="auth-layout">
            <section className="auth-hero" aria-label="Market today">
                <BrandLogo className="auth-logo" />
                <Waveform hero />
                <Suspense fallback={<div className="hero-quote text-gray-500">Loading markets…</div>}>
                    <MarketPreview />
                </Suspense>
            </section>

            <section className="auth-form-section scrollbar-hide-default">
                <div className="auth-form-panel">{children}</div>
            </section>
        </main>
    )
}
export default Layout
