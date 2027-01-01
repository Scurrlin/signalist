'use client';

import Link from 'next/link';
import { useParams, usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { DEFAULT_SYMBOL } from '@/lib/constants';

export default function NavItems() {
  const path = usePathname();
  const { symbol } = useParams<{ symbol?: string }>();
  const query = useSearchParams();
  // The shared header stays mounted while the user visits Markets or Watchlist.
  const [lastStock, setLastStock] = useState(DEFAULT_SYMBOL);
  const selected = symbol ?? (path === '/news' ? query.get('symbol') : null);
  if (selected && lastStock !== selected) setLastStock(selected);
  const ticker = encodeURIComponent(lastStock);
  const links = [
    ['Markets', '/', path === '/'],
    ['Watchlist', '/watchlist', path === '/watchlist'],
    ['Research', `/stocks/${ticker}`, path.startsWith('/stocks/')],
    ['News', `/news?symbol=${ticker}`, path === '/news'],
  ] as const;

  return (
    <nav className="header-nav" aria-label="Primary navigation">
      {links.map(([label, href, active]) =>
        <Link className="tab-link" key={label} href={href} aria-current={active ? 'page' : undefined}>
          {label}
        </Link>
      )}
    </nav>
  );
}
