'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, usePathname, useSearchParams } from 'next/navigation';
import { DEFAULT_SYMBOL } from '@/lib/constants';
import UserDropdown from './UserDropdown';
import BrandLogo from './BrandLogo';
import SearchCommand from './SearchCommand';
import NavItems from './NavItems';

const guest = { id: 'guest', name: 'Guest User', email: '' };
const docs = 'https://www.tradingview.com/widget-docs/getting-started';

export default function Header({ user }: { user?: User }) {
  const path = usePathname();
  const { symbol } = useParams<{ symbol?: string }>();
  const query = useSearchParams();
  const [searchOpen, setSearchOpen] = useState(false);
  const [lastStock, setLastStock] = useState(DEFAULT_SYMBOL);
  const selected = symbol ?? (path === '/news' ? query.get('symbol') : null);
  if (selected && selected !== lastStock) setLastStock(selected);

  return (
    <header className="header sticky top-0">
      <div className="container header-wrapper">
        <Image src="/assets/icons/TradingView_Logo.svg" alt="TradingView" width={36} height={28} className="brand-logo-icon" />
        <nav className="header-nav" aria-label="Primary navigation">
          <div className="header-nav-group justify-end">
            {user && <a href={docs} className="tab-link" target="_blank" rel="noopener noreferrer">Docs</a>}
            <Link href="/" className="tab-link" aria-current={path === '/' ? 'page' : undefined}>Overview</Link>
          </div>
          <Link href="/" className="header-brand" aria-label="Signalist dashboard"><BrandLogo /></Link>
          <div className="header-nav-group">
            <SearchCommand renderAs="header" userId={user?.id} externalOpen={searchOpen} onExternalOpenChange={setSearchOpen} />
            {user && <Link href="/watchlist" className="tab-link" aria-current={path === '/watchlist' ? 'page' : undefined}>Watchlist</Link>}
          </div>
        </nav>
        <div className="max-w-full justify-self-end">
          <UserDropdown user={user ?? guest} isGuest={!user}>
            <NavItems ticker={lastStock} signedIn={!!user} docs={docs} onSearch={() => setSearchOpen(true)} />
          </UserDropdown>
        </div>
      </div>
    </header>
  );
}
