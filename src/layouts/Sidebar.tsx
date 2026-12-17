import { Box, ButtonBase, Drawer, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import logo from '../assets/brand/ticketwale-logo-light.png';
import mark from '../assets/brand/ticketwale-icon.png';
import { AdminIcon } from '../components/admin/AdminIcon';
import { visibleNavigation } from './navigation';

interface Props {
  collapsed: boolean;
  mobile: boolean;
  mobileOpen: boolean;
  platform: boolean;
  role: string;
  onToggle: () => void;
  onClose: () => void;
}

const surface = '#151A16';
const edge = '#28332B';
const foreground = '#C6CFC8';

export function Sidebar({ collapsed, mobile, mobileOpen, platform, role, onToggle, onClose }: Props) {
  const mini = collapsed && !mobile;
  const { pathname } = useLocation();
  const [closedGroups, setClosedGroups] = useState<Record<string, string>>({});
  const content = (
    <>
      <Stack direction="row" sx={{ height: mini ? 60 : 84, px: mini ? 2 : 4, gap: 1, alignItems: 'center', justifyContent: 'space-between',
        borderBottom: 1, borderColor: edge, flexShrink: 0 }}>
        <Stack component={NavLink} to="/dashboard" onClick={onClose} sx={{ textDecoration: 'none', color: 'inherit', minWidth: 0 }}>
          <Box component="img" src={mini ? mark : logo} alt="Ticketwale" sx={{ height: mini ? 23 : 30, width: 'auto', objectFit: 'contain',
            alignSelf: 'start' }} />
          {!mini && <Typography variant="caption" sx={{ whiteSpace: 'nowrap' }}>{role}</Typography>}
        </Stack>
        <Tooltip title={mobile ? 'Close navigation menu' : mini ? 'Expand sidebar' : 'Collapse sidebar'}>
          <IconButton aria-label={mobile ? 'Close navigation menu' : mini ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!mini} size="small" onClick={mobile ? onClose : onToggle} sx={{ color: foreground, border: 1, borderColor: edge,
              borderRadius: '8px', width: mini ? 25 : 36, height: 36, '&:hover': { bgcolor: '#222B24' } }}>
            <AdminIcon name={mobile ? 'close' : 'panel'} sx={{ fontSize: 16, transform: mini ? 'scaleX(-1)' : undefined }} />
          </IconButton>
        </Tooltip>
      </Stack>
      <Stack component="nav" aria-label="Workspace modules" sx={{ p: mini ? 2 : 3, gap: mini ? 2 : 3, overflowY: 'auto',
        scrollbarWidth: 'thin', scrollbarColor: edge + ' transparent' }}>
        {visibleNavigation(platform).map(({ group, items }) => {
          const open = mini || closedGroups[group] !== pathname;
          return (
            <Stack key={group} spacing={0.75}>
              {!mini && <ButtonBase onClick={() => setClosedGroups((previous) => ({ ...previous, [group]: open ? pathname : '' }))}
                aria-expanded={open} sx={{ color: '#A7B3A9', justifyContent: 'space-between', px: 3, py: 1, borderRadius: '4px',
                  fontSize: 12, fontWeight: 650, '&:hover': { bgcolor: '#222B24' } }}>
                {group}<AdminIcon name="chevron" sx={{ fontSize: 13, transform: open ? undefined : 'rotate(-90deg)' }} />
              </ButtonBase>}
              {open && items.map(({ label, path, icon }) => (
                <Tooltip key={path} title={mini ? label : ''} placement="right" enterDelay={150}>
                  <ButtonBase component={NavLink} to={path} aria-label={label} onClick={onClose} sx={{
                    justifyContent: mini ? 'center' : 'flex-start', px: mini ? 0 : 4, minHeight: 40, position: 'relative', borderRadius: '8px',
                    color: foreground, gap: 3, fontSize: 14, fontWeight: 500, whiteSpace: 'nowrap',
                    '&:hover': { bgcolor: '#222B24', color: '#fff' },
                    '&.active': {
                      color: '#18201A', fontWeight: 650,
                      background: 'radial-gradient(circle at 0 50%, #151A16 5px, transparent 6px), radial-gradient(circle at 90% 0, #151A16 4px, transparent 5px), radial-gradient(circle at 90% 100%, #151A16 4px, transparent 5px), #F2F4F3',
                    },
                    '&.active::after': { content: '""', position: 'absolute', right: '10%', insetBlock: 5, borderRight: '1px dashed #BFC7C2',
                      display: mini ? 'none' : 'block' },
                    '&.active .nav-icon': { bgcolor: '#E9F3CE', borderColor: '#D4E79E' },
                  }}>
                    <Box className="nav-icon" sx={{ display: 'grid', placeItems: 'center', width: 24, height: 24,
                      borderRadius: '5px', border: '1px solid transparent', flexShrink: 0 }}><AdminIcon name={icon} sx={{ fontSize: 18 }} /></Box>
                    {!mini && label}
                  </ButtonBase>
                </Tooltip>
              ))}
            </Stack>
          );
        })}
      </Stack>
    </>
  );

  if (mobile) return (
    <Drawer open={mobileOpen} anchor="left" onClose={onClose}
      slotProps={{ paper: { sx: { width: 260, bgcolor: surface, color: foreground } } }}>{content}</Drawer>
  );
  return <Stack component="aside" aria-label="Primary navigation" sx={{
    width: mini ? 72 : 264, flexShrink: 0, position: 'sticky', top: 0, height: '100dvh', bgcolor: surface, color: foreground,
    borderRight: 1, borderColor: edge, overflow: 'hidden', transition: 'width 180ms cubic-bezier(.2,0,0,1)',
    '@media (max-width:1024px)': { display: 'none' },
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
  }}>{content}</Stack>;
}
