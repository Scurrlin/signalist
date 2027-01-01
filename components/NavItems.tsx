import Link from 'next/link';
import { BookOpen, ChartCandlestick, LayoutDashboard, Newspaper, Search, Star } from 'lucide-react';
import { DropdownMenuItem, DropdownMenuSeparator } from './ui/dropdown-menu';

type NavItemsProps = {
  ticker: string;
  docs?: string;
  onSearch: () => void;
};

/** The original compact navigation, plus the selected stock's research and news. */
export default function NavItems({ ticker, docs, onSearch }: NavItemsProps) {
  const symbol = encodeURIComponent(ticker);
  return (
    <>
      <div className="lg:hidden">
        {docs && <>
          <DropdownMenuItem asChild className="user-menu-item">
            <a href={docs} target="_blank" rel="noopener noreferrer"><BookOpen aria-hidden />Docs</a>
          </DropdownMenuItem>
          <DropdownMenuSeparator className="user-menu-separator" />
        </>}
        <DropdownMenuItem asChild className="user-menu-item">
          <Link href="/"><LayoutDashboard aria-hidden />Overview</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator className="user-menu-separator" />
        <DropdownMenuItem onSelect={onSearch} className="user-menu-item">
          <Search aria-hidden />Search
        </DropdownMenuItem>
        <DropdownMenuSeparator className="user-menu-separator" />
        <DropdownMenuItem asChild className="user-menu-item">
          <Link href="/watchlist"><Star aria-hidden />Watchlist</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator className="user-menu-separator" />
      </div>
      <DropdownMenuItem asChild className="user-menu-item">
        <Link href={`/stocks/${symbol}`}><ChartCandlestick aria-hidden />Research</Link>
      </DropdownMenuItem>
      <DropdownMenuSeparator className="user-menu-separator" />
      <DropdownMenuItem asChild className="user-menu-item">
        <Link href={`/news?symbol=${symbol}`}><Newspaper aria-hidden />News</Link>
      </DropdownMenuItem>
    </>
  );
}
