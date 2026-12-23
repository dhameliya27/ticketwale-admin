import type { AdminUser } from '../features/auth/types';
import { WEBSITE_ROLES } from './roles';

const routePermissions: Record<string, string[]> = {
  '/dashboard': ['dashboard.view'], '/events': ['events.view'], '/customers': ['customers.view'],
  '/organizations': ['organizations.view'],
  '/bookings': ['bookings.view'], '/tickets': ['tickets.view', 'inventory.view'],
  '/financial-management': ['finance.view'], '/gate-operations': ['gates.view'],
  '/live-activity': ['activity.view'], '/alerts': ['alerts.view'], '/platform-analytics': ['analytics.view'],
  '/reports': ['reports.view'],
};
export const canManageOrganizationStaff = (user: AdminUser | null) =>
  user?.role === WEBSITE_ROLES.SUPER_ADMIN || (user?.role === WEBSITE_ROLES.ORGANIZER && !user.delegated);
export const hasPermission = (user: AdminUser | null, permission: string) =>
  Boolean(user && (!user.delegated || user.delegated.permissions.includes(permission)));
export function canVisit(user: AdminUser | null, path: string) {
  if (!user) return false;
  if (/^\/roles-permissions(?:\/|$)/.test(path)) return canManageOrganizationStaff(user);
  if (!user.delegated) return true;
  if (/^\/tickets\/[^/]+/.test(path)) return hasPermission(user, 'tickets.view');
  const destination = Object.keys(routePermissions).find(key => path === key || path.startsWith(key + '/'));
  return Boolean(destination && routePermissions[destination].some(key => hasPermission(user, key)) &&
    !(user.delegated.events && ['/dashboard', '/customers', '/organizations'].includes(destination)));
}
