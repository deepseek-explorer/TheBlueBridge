import { Link } from 'react-router';

import { COPYRIGHT, NAV_LINKS } from '../../app/site';
import { AUTH_PATHS } from '../../features/auth/paths';
import { useIsVisitor } from '../../features/auth/useIsVisitor';
import { Motto } from '../ui/Motto';
import { sweepButtonClasses } from '../ui/sweepButtonClasses';
import { Wordmark } from '../ui/Wordmark';
import { Container } from './Container';
import { NavItem } from './NavItem';

export function Footer() {
  const visitor = useIsVisitor();
  return (
    <footer data-tone="inverse" className="bg-bg">
      <Container className="pt-14.5 pb-7.5">
        <Motto />
        {visitor && (
          <p className="mt-6 text-center">
            <Link to={AUTH_PATHS.signUp} className={sweepButtonClasses('blue')}>
              Create your account
            </Link>
          </p>
        )}

        <div className="mt-11.5 flex flex-col border-t border-border pt-4 md:flex-row md:items-center md:justify-between">
          <Wordmark />
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-5 text-sm md:gap-x-6.5">
              {NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <NavItem {...link} variant="plain" />
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <p className="mt-3 text-meta text-text-subtle">{COPYRIGHT}</p>
      </Container>
    </footer>
  );
}
