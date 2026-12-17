export const navigation = [
  { group: 'Overview', items: [
    { path: '/dashboard', label: 'Main Dashboard', icon: 'dashboard' },
    { path: '/live-activity', label: 'Live Activity', icon: 'activity' },
    { path: '/alerts', label: 'Alerts Center', icon: 'shield' },
  ] },
  { group: 'Business', items: [
    { path: '/organizations', label: 'Organizations', icon: 'building' },
    { path: '/events', label: 'Events', icon: 'calendar' },
    { path: '/customers', label: 'Customers', icon: 'users' },
    { path: '/bookings', label: 'Bookings & Orders', icon: 'receipt' },
    { path: '/tickets', label: 'Tickets & Inventory', icon: 'ticket' },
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
    { path: '/roles-permissions', label: 'Roles & Permissions', icon: 'key', platform: true },
  ] },
] as const;

export type NavigationItem = (typeof navigation)[number]['items'][number];

export function visibleNavigation(platform: boolean) {
  return navigation.map(({ group, items }) => ({
    group, items: items.filter((item) => platform || !('platform' in item)),
  })).filter(({ items }) => items.length > 0);
}

export function activeDestination(pathname: string) {
  for (const { group, items } of navigation) {
    const item = items.find(({ path }) => pathname === path || pathname.startsWith(path + '/'));
    if (item) return { group, ...item };
  }
}
