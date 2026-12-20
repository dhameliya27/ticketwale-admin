import { Box, ButtonBase, Collapse, Drawer, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import logo from '../assets/brand/ticketwale-logo-light.png';
import mark from '../assets/brand/ticketwale-icon.png';
import { AdminIcon } from '../components/admin/AdminIcon';
import { visibleNavigation } from './navigation';
import { SidebarNavItem } from './SidebarNavItem';

interface Props {
  collapsed: boolean;
  mobile: boolean;
  mobileOpen: boolean;
  platform: boolean;
  role: string;
  onToggle: () => void;
  onClose: () => void;
}

const sidebarHover = { bgcolor: 'sidebar.hover', color: 'sidebar.strongText' };

export function Sidebar({ collapsed, mobile, mobileOpen, platform, role, onToggle, onClose }: Props) {
  const mini = collapsed && !mobile;
  const { pathname } = useLocation();
  const [closedGroups, setClosedGroups] = useState<Record<string, string>>({});
  const [master, setMaster] = useState<{ path: string; open: boolean }>();
  const masterOpen = master?.path === pathname ? master.open : pathname.startsWith('/master/');
  const content = (
    <>
      <Stack direction="row" sx={{ height: mini ? 60 : 84, px: mini ? 2 : 4, gap: 1, alignItems: 'center', justifyContent: 'space-between',
        borderBottom: 1, borderColor: 'sidebar.border', flexShrink: 0 }}>
        <Stack component={NavLink} to="/dashboard" onClick={onClose} sx={{ textDecoration: 'none', color: 'inherit', minWidth: 0 }}>
          <Box component="img" src={mini ? mark : logo} alt="Ticketwale" sx={{ height: mini ? 23 : 30, width: 'auto', objectFit: 'contain',
            alignSelf: 'start' }} />
          {!mini && <Typography variant="caption" sx={{ whiteSpace: 'nowrap' }}>{role}</Typography>}
        </Stack>
        <Tooltip title={mobile ? 'Close navigation menu' : mini ? 'Expand sidebar' : 'Collapse sidebar'}>
          <IconButton aria-label={mobile ? 'Close navigation menu' : mini ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!mini} size="small" onClick={mobile ? onClose : onToggle} sx={{ color: 'sidebar.text', border: 1, borderColor: 'sidebar.border',
              borderRadius: '8px', width: mini ? 25 : 36, height: 36, '&:hover': sidebarHover }}>
            <AdminIcon name={mobile ? 'close' : 'panel'} sx={{ fontSize: 16, transform: mini ? 'scaleX(-1)' : undefined }} />
          </IconButton>
        </Tooltip>
      </Stack>
      <Stack component="nav" aria-label="Workspace modules" sx={{
        '--sidebar-end-space': mini ? '9px' : mobile ? '20px' : '21px',
        p: mini ? 2 : 3, pr: 'var(--sidebar-end-space)', gap: mini ? 2 : 3, overflowY: 'auto', overflowX: 'hidden',
        // A classic scrollbar reserves its own gutter inside the scrollport.
        scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' },
      }}>
        {visibleNavigation(platform).map(({ group, items }) => {
          const open = mini || closedGroups[group] !== pathname;
          return (
            <Stack key={group} spacing={0.75}>
              {!mini && <ButtonBase onClick={() => setClosedGroups((previous) => ({ ...previous, [group]: open ? pathname : '' }))}
                aria-expanded={open} sx={{ color: 'sidebar.groupText', justifyContent: 'space-between', px: 3, py: 1, borderRadius: '4px',
                  fontSize: 12, fontWeight: 650, '&:hover': sidebarHover }}>
                {group}<AdminIcon name="chevron" sx={{ fontSize: 13, transform: open ? undefined : 'rotate(-90deg)' }} />
              </ButtonBase>}
              {open && items.map((item) => {
                const nested = 'parent' in item && !mini;
                const link = <SidebarNavItem key={item.path} item={item} mini={mini} nested={nested} onNavigate={onClose} />;
                if (!nested) return link;
                return <Box key={item.path}>
                  <ButtonBase aria-expanded={masterOpen} onClick={() => setMaster({ path: pathname, open: !masterOpen })}
                    sx={{ width: '100%', minHeight: 40, px: 4, gap: 3, justifyContent: 'flex-start', color: 'sidebar.text',
                      borderRadius: '8px', fontSize: 14, '&:hover': sidebarHover }}>
                    <AdminIcon name="file" sx={{ width: 24 }} />{item.parent}
                    <AdminIcon name="chevron" sx={{ ml: 'auto', transform: masterOpen ? undefined : 'rotate(-90deg)', transition: 'transform 180ms' }} />
                  </ButtonBase>
                  <Collapse in={masterOpen} unmountOnExit>{link}</Collapse>
                </Box>;
              })}
            </Stack>
          );
        })}
      </Stack>
    </>
  );

  if (mobile) return (
    <Drawer open={mobileOpen} anchor="left" onClose={onClose}
      slotProps={{ paper: { sx: { width: 260, bgcolor: 'sidebar.background', color: 'sidebar.text' } } }}>{content}</Drawer>
  );
  return <Stack component="aside" aria-label="Primary navigation" sx={(theme) => ({
    width: mini ? 72 : 264, flexShrink: 0, position: 'sticky', top: 0, height: '100dvh',
    bgcolor: 'sidebar.background', color: 'sidebar.text', boxShadow: 'inset -1px 0 ' + theme.vars.palette.sidebar.border, overflow: 'hidden',
    transition: theme.transitions.create(['width', 'background-color', 'color', 'border-color'], { duration: 180, easing: 'cubic-bezier(.2,0,0,1)' }),
    '@media (max-width:1024px)': { display: 'none' },
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
  })}>{content}</Stack>;
}
