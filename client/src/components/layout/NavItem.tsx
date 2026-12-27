import { NavLink } from 'react-router';

import { preloadRoute } from '../../app/routes';
import { AUTH_PATHS } from '../../features/auth/paths';
import { useIsVisitor } from '../../features/auth/useIsVisitor';
import { cn } from '../../lib/cn';

const VARIANTS = {
  /** A tab in the header or the menu: a blue-to-pink line under the current page. */
  tab: 'group',
  /** A plain link (the footer). */
  plain: '',
} as const;

const TAB_LABEL =
  'relative py-1.5 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:bg-bridge after:transition-transform after:duration-350 after:ease-out ' +
  'group-hover:after:scale-x-100 group-hover:after:opacity-55 ' +
  'group-aria-[current=page]:after:scale-x-100 group-aria-[current=page]:after:opacity-100';

interface NavItemProps {
  to: string;
  label: string;
  variant?: keyof typeof VARIANTS;
  className?: string;
  onNavigate?: () => void;
}

/** Internal nav link: marks the current page and warms its chunk on intent. */
export function NavItem({ to, label, variant = 'tab', className, onNavigate }: NavItemProps) {
  const warm = () => {
    preloadRoute(to);
  };
  return (
    <NavLink
      to={to}
      className={cn(
        'inline-flex min-h-11 items-center text-text-muted transition-colors hover:text-text aria-[current=page]:text-text',
        VARIANTS[variant],
        className,
      )}
      onMouseEnter={warm}
      onFocus={warm}
      onClick={onNavigate}
    >
      {variant === 'tab' ? <span className={TAB_LABEL}>{label}</span> : label}
    </NavLink>
  );
}

/** "Sign in" for visitors, "Account" once signed in. */
export function AccountLink(props: Omit<NavItemProps, 'to' | 'label'>) {
  const visitor = useIsVisitor();
  return (
    <NavItem
      to={visitor ? AUTH_PATHS.signIn : AUTH_PATHS.account}
      label={visitor ? 'Sign in' : 'Account'}
      {...props}
    />
  );
}
