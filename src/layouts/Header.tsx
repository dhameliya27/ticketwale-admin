import { Alert, Box, Button, ButtonBase, Chip, IconButton, Menu, MenuItem, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { AdminIcon } from '../components/admin/AdminIcon';
import { RightDrawer } from '../components/admin/RightDrawer';
import { ThemeToggle } from '../components/admin/ThemeToggle';
import { WEBSITE_ROLES, WEBSITE_ROLE_LABELS } from '../constants/roles';
import { OrganizationSwitcher } from '../features/auth/components/OrganizationSwitcher';
import { useAuth } from '../features/auth/hooks/useAuth';
import type { Organization } from '../features/auth/types';
import { visibleNavigation } from './navigation';
import { WorkspaceBreadcrumbs } from './WorkspaceBreadcrumbs';
import { canVisit } from '../constants/permissions';
import { getWorkspace } from '../features/workspace/api';
import { useManagementRequest } from '../features/management/hooks/useManagementRequest';

interface Props {
  mobile: boolean;
  sidebarCollapsed: boolean;
  selected: Organization | null;
  onSelect: (organization: Organization | null) => void;
  version: number;
  onOpenNavigation: () => void;
}

const iconButton = { border: 1, borderColor: 'divider', borderRadius: '8px', width: 36, height: 36 };

export function Header({ mobile, sidebarCollapsed, selected, onSelect, version, onOpenNavigation }: Props) {
  const { user, signOut } = useAuth();
  const [panel, setPanel] = useState<'search' | 'help'>();
  const [query, setQuery] = useState('');
  const [recordQuery, setRecordQuery] = useState('');
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setRecordQuery(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);
  const loadMatches = useCallback((signal: AbortSignal) => panel === 'search' && recordQuery.length >= 2
    ? getWorkspace<{ groups: { group: string; unavailable?: boolean; items: { id: string; label: string; detail: string | null; path: string }[] }[] }>(
      '/search', { q: recordQuery, organizationId: selected?.id }, signal)
    : Promise.resolve({ groups: [] }), [panel, recordQuery, selected?.id]);
  const matches = useManagementRequest(loadMatches);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPanel((previous) => previous === 'search' ? undefined : 'search');
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  if (!user) return null;
  const platform = user.role === WEBSITE_ROLES.SUPER_ADMIN;
  const role = user.delegated?.name ?? WEBSITE_ROLE_LABELS[user.role];

  async function handleSignOut() {
    setSigningOut(true);
    setError('');
    try {
      await signOut();
    } catch {
      setError('Sign out could not be confirmed. Try again.');
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <Box component="header" sx={{ position: 'sticky', top: 0, zIndex: 10, bgcolor: 'background.paper', borderBottom: 1,
      borderColor: 'divider', px: { xs: 4, md: 6 }, py: 2,
      ...(!sidebarCollapsed && { '@media (min-width:1025px) and (max-width:1500px)': { minHeight: 108 } }) }}>
      <Stack direction="row" sx={{ minHeight: 43, justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center', gap: 3 }}>
        <Stack direction="row" sx={{ alignItems: 'center', gap: 2, maxWidth: '100%', minWidth: 0, flexWrap: 'wrap',
          ...(mobile && { width: '100%', flexWrap: 'nowrap' }),
          ...(!sidebarCollapsed && { '@media (min-width:1025px) and (max-width:1500px)': { flexBasis: '100%' } }) }}>
          {mobile && <IconButton aria-label="Open navigation menu" onClick={onOpenNavigation} sx={iconButton}><AdminIcon name="menu" /></IconButton>}
          <Button variant="outlined" color="secondary" onClick={() => { setQuery(''); setPanel('search'); }} aria-label="Search workspace"
            startIcon={<AdminIcon name="search" />} sx={{ px: 3, height: 36, borderRadius: '8px', borderColor: 'divider',
              width: mobile ? 'auto' : 320, flex: mobile ? 1 : undefined, minWidth: 0, justifyContent: 'space-between',
              fontWeight: 400, color: 'text.secondary' }}>
            <Box component="span" sx={{ flex: 1, textAlign: 'left', fontSize: 13, minWidth: 0, whiteSpace: 'nowrap',
              overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {mobile ? 'Search workspace' : 'Search orgs, events, bookings, tickets…'}
            </Box>
            {!mobile && <Box component="kbd" sx={{ ml: 2, borderRadius: '4px', px: 2, bgcolor: 'background.default' }}>⌘K</Box>}
          </Button>
          {mobile && <ThemeToggle sx={iconButton} />}
          {!mobile && <WorkspaceBreadcrumbs platform={platform} compact />}
        </Stack>
        <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 2, maxWidth: '100%' }}>
          {platform ? <OrganizationSwitcher selected={selected} onSelect={onSelect} version={version} />
            : <Typography variant="subtitle2" sx={{ maxWidth: { xs: 190, md: 260 }, overflowWrap: 'anywhere' }}>{user.organization?.name ?? 'Platform'}</Typography>}
          {canVisit(user, '/alerts') && <Tooltip title="Alerts Center"><IconButton component={Link} to="/alerts" aria-label="Open Alerts Center" sx={iconButton}>
            <AdminIcon name="shield" />
          </IconButton></Tooltip>}
          {platform && <Tooltip title="Notifications"><IconButton component={Link} to="/notifications" aria-label="Open Notifications" sx={iconButton}>
            <AdminIcon name="bell" />
          </IconButton></Tooltip>}
          <Tooltip title="Help & Reference"><IconButton aria-label="Open platform guide" onClick={() => setPanel('help')} sx={iconButton}>
            <AdminIcon name="help" />
          </IconButton></Tooltip>
          {!mobile && <ThemeToggle sx={iconButton} />}
          <ButtonBase onClick={(event) => setAnchor(event.currentTarget)} aria-label={'Open ' + role + ' account menu'}
            aria-expanded={Boolean(anchor)} sx={{ borderLeft: 1, borderColor: 'divider', pl: 3, gap: 2, textAlign: 'left' }}>
            <Chip label="● Standard" size="small" sx={{ bgcolor: 'workspace.positiveSurface', color: 'workspace.positiveText', display: { xs: 'none', sm: 'inline-flex' } }} />
            <Stack>
              <Typography variant="body2" sx={{ fontWeight: 650 }}>{user.name}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <AdminIcon name="shield" sx={{ fontSize: 12 }} />{role}
              </Typography>
            </Stack>
          </ButtonBase>
        </Stack>
      </Stack>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        <Stack sx={{ px: 4, py: 2, minWidth: 215 }}>
          <Typography sx={{ fontWeight: 650 }}>{user.name}</Typography>
          <Typography variant="caption" color="text.secondary">{role}</Typography>
        </Stack>
        {canVisit(user, '/roles-permissions') && <MenuItem component={Link} to="/roles-permissions" onClick={() => setAnchor(null)}>Roles & Permissions</MenuItem>}
        <MenuItem onClick={() => void handleSignOut()} disabled={signingOut}>Sign out</MenuItem>
        {error && <Alert severity="error">{error}</Alert>}
      </Menu>
      <RightDrawer open={Boolean(panel)} title={panel === 'help' ? 'Help & Reference' : 'Search workspace'} onClose={() => setPanel(undefined)}>
        {panel === 'help' ? <Typography variant="body2">Press Ctrl or ⌘ + K to find a workspace page.</Typography> : <>
          <TextField label="Find a page or record" value={query} onChange={(event) => setQuery(event.target.value)} />
          {matches.error && <Alert severity="info">{matches.error}</Alert>}
          {recordQuery === query.trim() && matches.data?.groups.map(group => group.items.length > 0 && <Stack key={group.group}>
            <Typography variant="subtitle2">{group.group}</Typography>
            {group.items.map(item => <Button key={item.id} component={Link} to={item.path} color="secondary"
              onClick={() => setPanel(undefined)} sx={{ justifyContent: 'flex-start' }}>{item.label}{item.detail ? ' · ' + item.detail : ''}</Button>)}
          </Stack>)}
          {visibleNavigation(platform, path => canVisit(user, path)).flatMap(({ items }) => items).filter(({ label }) => label.toLowerCase().includes(query.toLowerCase()))
            .map(({ path, label, icon }) => <Button key={path} component={Link} to={path} onClick={() => setPanel(undefined)}
              color="secondary" startIcon={<AdminIcon name={icon} />} sx={{ justifyContent: 'flex-start' }}>{label}</Button>)}
        </>}
      </RightDrawer>
    </Box>
  );
}
