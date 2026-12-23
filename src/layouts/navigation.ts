export const dashboardPath = '/dashboard';
export const organizationsPath = '/organizations';
export const usersPath = '/users';

export const navigation = [
  { group: 'Overview', landing: dashboardPath, items: [
    { path: dashboardPath, label: 'Main Dashboard', icon: 'dashboard', pageBreadcrumb: true },
    { path: '/live-activity', label: 'Live Activity', icon: 'activity' },
    { path: '/alerts', label: 'Alerts Center', icon: 'shield' },
  ] },
  { group: 'Business', items: [
    { path: organizationsPath, label: 'Organizations', icon: 'building', pageBreadcrumb: true },
    { path: '/events', label: 'Events', icon: 'calendar' },
    { path: '/customers', label: 'Customers', icon: 'users' },
    { path: '/bookings', label: 'Bookings & Orders', icon: 'receipt' },
    { path: '/tickets', label: 'Tickets & Inventory', icon: 'ticket' },
    { path: usersPath, label: 'Users', icon: 'users', parentPath: organizationsPath, sidebar: false },
  ] },
  { group: 'Finance', items: [
    { path: '/financial-management', label: 'Financial Management', icon: 'wallet' },
  ] },
  { group: 'Operations', items: [
    { path: '/platform-team', label: 'Platform Team', icon: 'team', platform: true },
    { path: '/gate-operations', label: 'Gate Operations', icon: 'scan' },
    { path: '/support', label: 'Support & Chats', icon: 'chat', platform: true },
    { path: '/notifications', label: 'Notifications', icon: 'bell', platform: true },
  ] },
  { group: 'Insights', items: [
    { path: '/platform-analytics', label: 'Platform Analytics', icon: 'chart' },
    { path: '/reports', label: 'Reports & Exports', icon: 'file' },
  ] },
  { group: 'Administration', items: [
    { path: '/master/event-categories', label: 'Event Category', icon: 'ticket', platform: true, parent: 'Master' },
    { path: '/master/ticket-categories', label: 'Ticket Category', icon: 'ticket', platform: true, parent: 'Master' },
    { path: '/master/promo-codes', label: 'Promo Codes', icon: 'ticket', parent: 'Master' },
    { path: '/roles-permissions', label: 'Roles & Permissions', icon: 'key' },
  ] },
] as const;

export type NavigationItem = (typeof navigation)[number]['items'][number];

function permitted(item: NavigationItem, platform: boolean) {
  return platform || !('platform' in item);
}

export function visibleNavigation(platform: boolean, allowed: (path: string) => boolean = () => true) {
  return navigation.map(({ group, items }) => ({
    group, items: items.filter((item) => permitted(item, platform) && !('sidebar' in item) && allowed(item.path)),
  })).filter(({ items }) => items.length > 0);
}

export function activeDestination(pathname: string, platform: boolean) {
  for (const section of navigation) {
    const item = section.items.find((candidate) => permitted(candidate, platform) &&
      (pathname === candidate.path || pathname.startsWith(candidate.path + '/')));
    if (item) return { section, item };
  }
}
