import type { User as AppUser } from '../types';

/** After login: staff go to admin dashboard when using the storefront `/login` (redirectTo `/`). */
export function resolvePostLoginPath(redirectTo: string, loggedInUser: AppUser | null): string {
  if (!loggedInUser) return redirectTo;
  if (redirectTo.startsWith('/admin')) {
    return loggedInUser.role === 'admin' ? redirectTo : '/';
  }
  if (loggedInUser.role === 'admin') {
    return '/admin';
  }
  return redirectTo;
}

/** The `?next=` page to return to after signing in or up. Only paths on this site are accepted. */
export function nextPath(search: string): string | null {
  const next = new URLSearchParams(search).get('next');
  return next && next.startsWith('/') && !next.startsWith('//') && !next.includes('\\') ? next : null;
}
