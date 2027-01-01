'use client';

import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { ArrowUpRight, Newspaper } from 'lucide-react';
import TradingViewWidget from './TradingViewWidget';
import {
  CANDLE_CHART_OPTIONS, FINANCIALS_OPTIONS, TECHNICAL_ANALYSIS_OPTIONS, MINI_CHART_OPTIONS,
} from '@/lib/constants';

interface Props {
  symbol: string;
  company: string;
  tradingViewSymbol: string;
  profile?: ProfileData | null;
  exchange?: string;
  isFund: boolean;
}

const tabs = ['Chart', 'Technicals', 'Financials', 'Profile'] as const;

const desktop = '(min-width: 64rem)';
const subscribe = (update: () => void) => {
  const media = window.matchMedia(desktop);
  media.addEventListener('change', update);
  return () => media.removeEventListener('change', update);
};

export default function StockDetailsClient({ symbol, company, tradingViewSymbol, profile, exchange, isFund }: Props) {
  const [selected, setTab] = useState<(typeof tabs)[number]>('Chart');
  const wide = useSyncExternalStore(subscribe, () => window.matchMedia(desktop).matches, () => false);
  const tab = wide && selected === 'Technicals' ? 'Chart' : selected;
  const website = profile?.weburl;
  const facts = [
    ['Symbol', symbol], ['Exchange', exchange], ['Industry', profile?.finnhubIndustry],
    ['Country', profile?.country], ['Currency', profile?.currency], ['IPO date', profile?.ipo],
  ];

  return (
    <div className="research-grid">
      <section className="panel research-panel" data-view={tab}>
        <div className="panel-bar">
          <div className="panel-tabs" role="group" aria-label="Research views">
            {tabs.map(name => <button key={name} type="button" className="tab-link" data-tab={name}
              aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>)}
          </div>
          <Link href={`/news?symbol=${encodeURIComponent(symbol)}`} className="icon-btn max-lg:hidden" aria-label={`${symbol} news`}>
            <Newspaper size={18} aria-hidden />
          </Link>
        </div>
        <div className="research-chart" hidden={tab === 'Financials' || tab === 'Profile'}>
          <TradingViewWidget widget="tv-advanced-chart" options={CANDLE_CHART_OPTIONS(tradingViewSymbol)} className="h-full" />
        </div>
        {tab === 'Financials' && <TradingViewWidget widget="tv-fundamental-data"
          options={FINANCIALS_OPTIONS(tradingViewSymbol)} className={isFund ? 'h-[490px]' : 'h-[1760px] @min-[600px]:h-[960px]'} />}
        {tab === 'Profile' && <div className="stock-profile">
          <h2 className="panel-heading">{company}</h2>
          <dl>{facts.map(([name, value]) => value && <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
          {website && /^https?:\/\//i.test(website) && <a className="footer-link inline-flex items-center gap-1"
            href={website} target="_blank" rel="noopener noreferrer">Company website <ArrowUpRight size={16} /></a>}
          <TradingViewWidget widget="tv-mini-chart" options={MINI_CHART_OPTIONS(tradingViewSymbol)} className="h-[260px]" />
        </div>}
      </section>
      {(wide || tab === 'Technicals') && <aside className="panel technicals" aria-label="Technical analysis">
        <TradingViewWidget widget="tv-technical-analysis" options={TECHNICAL_ANALYSIS_OPTIONS(tradingViewSymbol)} className="h-full" />
      </aside>}
    </div>
  );
}
