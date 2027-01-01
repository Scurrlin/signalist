import Link from 'next/link';
import { BookOpen, LayoutDashboard, Search, Star } from 'lucide-react';
import { DropdownMenuItem, DropdownMenuSeparator } from './ui/dropdown-menu';

type NavItemsProps = {
  signedIn: boolean;
  docs: string;
  onSearch: () => void;
};

export default function NavItems({ signedIn, docs, onSearch }: NavItemsProps) {
  return (
    <>
      {signedIn && <>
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
      {signedIn && <>
        <DropdownMenuSeparator className="user-menu-separator" />
        <DropdownMenuItem asChild className="user-menu-item">
          <Link href="/watchlist"><Star aria-hidden />Watchlist</Link>
        </DropdownMenuItem>
      </>}
    </>
  );
}
