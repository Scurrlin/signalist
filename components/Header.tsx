import Link from 'next/link';
import NavItems from './NavItems';
import UserDropdown from './UserDropdown';
import BrandLogo from './BrandLogo';
import SearchCommand from './SearchCommand';

export default function Header({ user }: { user?: User }) {
  const guest = { id: 'guest', name: 'Guest User', email: '' };
  return (
    <header className="header sticky top-0">
      <div className="app-shell">
        <div className="header-wrapper">
          <Link href="/" aria-label="Signalist markets"><BrandLogo /></Link>
          <NavItems />
          <div className="header-actions">
            <SearchCommand renderAs="header" userId={user?.id} />
            <UserDropdown user={user ?? guest} isGuest={!user} />
          </div>
        </div>
      </div>
    </header>
  );
}
