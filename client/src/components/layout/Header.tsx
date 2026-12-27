import { Link } from 'react-router';

import { NAV_LINKS } from '../../app/site';
import { AUTH_PATHS } from '../../features/auth/paths';
import { useIsVisitor } from '../../features/auth/useIsVisitor';
import { NotificationMenu } from '../../features/notifications/components/NotificationMenu';
import { Wordmark } from '../ui/Wordmark';
import { Container } from './Container';
import { MobileNav } from './MobileNav';
import { NavItem, AccountLink } from './NavItem';

export function Header() {
  const visitor = useIsVisitor();

  return (
    <header data-tone="inverse" className="sticky top-0 z-40 border-b border-border bg-bg">
      <Container className="flex h-header items-center justify-between">
        <Wordmark />

        {/* The bell sits by the account link on wide screens, by the menu button on phones. */}
        <div className="flex items-center gap-2 wide:gap-6">
          <nav aria-label="Main" className="hidden wide:block">
            <ul className="flex items-center gap-7 text-sm">
              {NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <NavItem {...link} />
                </li>
              ))}
              <li>
                <AccountLink />
              </li>
            </ul>
          </nav>
          {visitor && (
            <Link
              to={AUTH_PATHS.signUp}
              className="inline-flex min-h-11 items-center rounded-full px-5 text-sm font-medium text-text transition-colors duration-300 border-bridge hover:bg-bridge hover:bg-clip-border hover:bg-origin-border hover:text-on-primary"
            >
              Join
            </Link>
          )}
          <NotificationMenu className="wide:-mr-2.5" />
          <MobileNav />
        </div>
      </Container>
    </header>
  );
}
