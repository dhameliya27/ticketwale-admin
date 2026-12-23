import { Breadcrumbs, ButtonBase, Link, Menu, MenuItem, Typography } from '@mui/material';
import { useId, useState, type MouseEvent } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';
import { activeDestination, dashboardPath, visibleNavigation, type NavigationItem } from './navigation';
import { useAuth } from '../features/auth/hooks/useAuth';
import { canVisit } from '../constants/permissions';

const actionStyle = {
  cursor: 'pointer', borderRadius: '3px', textAlign: 'left', textUnderlineOffset: '2px',
  '&:hover': { color: 'text.primary', textDecoration: 'underline' },
  '&:focus-visible': { outline: '2px solid', outlineColor: 'workspace.focus', outlineOffset: 2 },
} as const;

function SectionCrumb({ label, items, currentPath }: {
  label: string; items: NavigationItem[]; currentPath: string;
}) {
  const id = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = () => setAnchor(null);
  const open = (event: MouseEvent<HTMLElement>) => setAnchor(event.currentTarget);

  return <>
    <ButtonBase id={id} type="button" disableRipple aria-haspopup="menu" aria-expanded={Boolean(anchor)}
      aria-controls={anchor ? id + '-menu' : undefined} onClick={open}
      onKeyDown={(event) => {
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          setAnchor(event.currentTarget);
        }
      }}
      sx={{ ...actionStyle, font: 'inherit', color: 'inherit' }}>{label}</ButtonBase>
    <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={close} slotProps={{ list: { id: id + '-menu', 'aria-labelledby': id } }}>
      {items.map((item) => <MenuItem key={item.path} component={RouterLink} to={item.path}
        selected={currentPath === item.path} aria-current={currentPath === item.path ? 'page' : undefined}
        onClick={close}>{item.label}</MenuItem>)}
    </Menu>
  </>;
}

export function WorkspaceBreadcrumbs({ platform, compact = false, detail }: {
  platform: boolean; compact?: boolean; detail?: string;
}) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const destination = activeDestination(pathname, platform);
  if (!destination || !canVisit(user, pathname)) return null;
  const { section, item } = destination;
  const pageDetail = detail ?? (pathname.startsWith(item.path + '/') ? 'Details' : undefined);
  const landing = 'landing' in section ? section.landing : undefined;
  const visibleItems = visibleNavigation(platform, path => canVisit(user, path)).find(({ group }) => group === section.group)?.items ?? [];
  const parent = 'parentPath' in item ? visibleItems.find(({ path }) => path === item.parentPath) : undefined;
  const currentPath = pageDetail ? pathname : item.path;

  function link(label: string, path: string, current = false) {
    return <Link component={RouterLink} to={path} underline="none" aria-current={current ? 'page' : undefined}
      color={current ? 'text.primary' : 'inherit'} sx={{ ...actionStyle, fontWeight: current && compact ? 700 : undefined }}>{label}</Link>;
  }

  return <Breadcrumbs aria-label={compact ? 'Header breadcrumb' : detail ? item.label + ' breadcrumb' : 'Breadcrumb'}
    separator={compact ? '/' : '›'} sx={{ typography: 'caption', color: 'text.secondary', minWidth: 0,
      '& .MuiBreadcrumbs-separator': { mx: compact ? 1 : 3 }, '& .MuiBreadcrumbs-ol': { rowGap: 1 } }}>
    {canVisit(user, dashboardPath) && link('Overview', dashboardPath)}
    {section.group !== 'Overview' && (
      landing ? link(section.group, landing) :
        <SectionCrumb key={pathname + section.group} label={section.group} items={visibleItems} currentPath={currentPath} />
    )}
    {'parent' in item && <SectionCrumb key={pathname + item.parent} label={item.parent}
      items={visibleItems.filter((entry) => 'parent' in entry && entry.parent === item.parent)} currentPath={currentPath} />}
    {parent && link(parent.label, parent.path)}
    {link(item.label, item.path, !pageDetail)}
    {pageDetail && <Typography variant="inherit" color="text.primary" aria-current="page">{pageDetail}</Typography>}
  </Breadcrumbs>;
}
