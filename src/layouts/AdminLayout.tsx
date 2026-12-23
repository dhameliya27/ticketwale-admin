import { Alert, Box, Stack, useMediaQuery } from '@mui/material';
import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { canVisit } from '../constants/permissions';
import { WEBSITE_ROLES, WEBSITE_ROLE_LABELS } from '../constants/roles';
import { useAuth } from '../features/auth/hooks/useAuth';
import type { Organization } from '../features/auth/types';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { activeDestination, visibleNavigation } from './navigation';
import { WorkspaceBreadcrumbs } from './WorkspaceBreadcrumbs';

export interface AdminScope {
  label: string;
  selected: Organization | null;
  setSelected: (organization: Organization | null) => void;
  refreshOrganizations: () => void;
}

export function AdminLayout() {
  const { user, refreshSession } = useAuth();
  const { pathname, search } = useLocation();
  const mobile = useMediaQuery('(max-width:1024px)');
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('tw_sidebar_collapsed') === 'true');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selected, setSelected] = useState<Organization | null>(null);
  const [version, setVersion] = useState(0);
  const delegated = Boolean(user?.delegated);
  useEffect(() => {
    if (!delegated) return;
    const controller = new AbortController();
    const refresh = () => void refreshSession(controller.signal);
    refresh();
    window.addEventListener('focus', refresh);
    return () => { controller.abort(); window.removeEventListener('focus', refresh); };
  }, [delegated, pathname, refreshSession]);
  if (!user) return null;
  const platform = user.role === WEBSITE_ROLES.SUPER_ADMIN;
  const destination = activeDestination(pathname, platform);
  const drawerQuery = new URLSearchParams(search);
  const detailPath = /^\/(organizations|events|customers|bookings|tickets)\/[^/]+\/?$/.test(pathname) &&
    !(pathname.startsWith('/organizations/') && (drawerQuery.has('edit') || drawerQuery.has('view')));
  const showPageBreadcrumb = Boolean(destination) && !detailPath;
  const label = platform ? selected?.name ?? 'All Organizations' : user.organization.name;
  const allowed = canVisit(user, pathname);
  const first = visibleNavigation(platform, path => canVisit(user, path)).flatMap(group => group.items)[0]?.path;

  function toggleSidebar() {
    localStorage.setItem('tw_sidebar_collapsed', String(!collapsed));
    setCollapsed(!collapsed);
  }

  return (
    <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
      <Sidebar collapsed={collapsed} mobile={mobile} mobileOpen={mobileOpen} platform={platform}
        role={user.delegated?.name ?? WEBSITE_ROLE_LABELS[user.role]} onToggle={toggleSidebar} onClose={() => setMobileOpen(false)} />
      <Box sx={{ flex: 1, minWidth: 0, maxWidth: '100%' }}>
        <Header mobile={mobile} sidebarCollapsed={collapsed} selected={selected} onSelect={setSelected} version={version}
          onOpenNavigation={() => setMobileOpen(true)} />
        <Box component="main" sx={{ width: '100%', maxWidth: 1480, mx: 'auto', p: { xs: 4, md: 6 }, minWidth: 0 }}>
          <Stack spacing={4}>
            {allowed && showPageBreadcrumb && <WorkspaceBreadcrumbs platform={platform} />}
            {allowed ? <Outlet context={{ label, selected, setSelected, refreshOrganizations: () => setVersion((value) => value + 1) } satisfies AdminScope} />
              : (pathname === '/' || pathname === '/dashboard') && first ? <Navigate to={first} replace />
              : <Alert severity="info">This page is outside your assigned access.</Alert>}
          </Stack>
        </Box>
      </Box>
    </Box>
  );
}
