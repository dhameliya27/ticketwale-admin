import { Box, ButtonBase, Tooltip } from '@mui/material';
import { NavLink } from 'react-router';
import { AdminIcon } from '../components/admin/AdminIcon';
import type { NavigationItem } from './navigation';

const ticketMask = [
  'radial-gradient(circle at 0 50%, transparent var(--notch), #000 calc(var(--notch) + 0.6px))',
  'radial-gradient(circle at calc(100% - var(--stub)) 0, transparent var(--stub-notch), #000 calc(var(--stub-notch) + 0.6px))',
  'radial-gradient(circle at calc(100% - var(--stub)) 100%, transparent var(--stub-notch), #000 calc(var(--stub-notch) + 0.6px))',
].join(', ');

export function SidebarNavItem({ item, mini, nested, onNavigate }: {
  item: NavigationItem; mini: boolean; nested: boolean; onNavigate: () => void;
}) {
  return <Tooltip title={mini ? item.label : ''} placement="right" enterDelay={150}>
    <ButtonBase component={NavLink} to={item.path} aria-label={item.label} onClick={onNavigate} sx={(theme) => ({
      '--stub': mini ? '11px' : '22px',
      '--notch': mini ? '4px' : '7px',
      '--stub-notch': mini ? '4px' : '7px',
      display: 'flex', justifyContent: mini ? 'center' : 'flex-start', gap: mini ? 0 : 3, minHeight: 40,
      position: 'relative', width: '100%', minWidth: 0, isolation: 'isolate',
      borderRadius: '8px', pl: mini ? 0 : nested ? 7 : 4, pr: mini ? 0 : 3,
      color: 'sidebar.text', fontSize: 14, fontWeight: 500, textAlign: 'left',
      transition: theme.transitions.create(['color', 'background-color'], { duration: 180 }),
      '&:hover:not([aria-current="page"])': { bgcolor: 'sidebar.hover', color: 'sidebar.strongText' },
      '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
      '&[aria-current="page"]': {
        color: 'sidebar.ticketText', fontWeight: 650,
        width: 'calc(100% + var(--sidebar-end-space))', borderTopRightRadius: 0, borderBottomRightRadius: 0,
        pr: mini ? 'var(--sidebar-end-space)' : 'calc(var(--stub) + 2px)',
        '& [data-sidebar-ticket]': { display: 'block' },
        '& [data-sidebar-icon]': { bgcolor: 'sidebar.icon', borderColor: 'sidebar.iconBorder' },
      },
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    })}>
      <Box component="span" data-sidebar-ticket aria-hidden sx={{
        display: 'none', position: 'absolute', inset: 0, borderRadius: 'inherit', pointerEvents: 'none', zIndex: -1,
        bgcolor: 'sidebar.ticket', maskImage: ticketMask, maskComposite: 'intersect',
      }}>
        <Box component="span" data-sidebar-perforation sx={(theme) => ({
          position: 'absolute', right: 'var(--stub)', top: '50%', width: 2, height: 21,
          transform: 'translate(50%, -50%)',
          backgroundImage: 'repeating-linear-gradient(to bottom, ' + theme.vars.palette.sidebar.perforation + ' 0 3px, transparent 3px 6px)',
        })} />
      </Box>
      <Box component="span" data-sidebar-icon aria-hidden sx={{ flexShrink: 0, display: 'grid', placeItems: 'center',
        width: 24, height: 24, borderRadius: '6px', border: '1px solid transparent' }}>
        <AdminIcon name={item.icon} sx={{ fontSize: 18 }} />
      </Box>
      {!mini && <Box component="span" sx={{ minWidth: 0, lineHeight: 1.2, overflowWrap: 'anywhere' }}>{item.label}</Box>}
    </ButtonBase>
  </Tooltip>;
}
