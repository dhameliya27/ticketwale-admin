import { Alert, Box, Button, LinearProgress, Paper, Stack, Tab, Tabs, Typography } from '@mui/material';
import { useId, type ReactNode } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { AdminIcon } from '../../components/admin/AdminIcon';
import { PageHeader } from '../../components/admin/PageHeader';
import { WEBSITE_ROLES } from '../../constants/roles';
import { WorkspaceBreadcrumbs } from '../../layouts/WorkspaceBreadcrumbs';
import { useAuth } from '../auth/hooks/useAuth';

export type Section = { id: string; label: string; content?: ReactNode };

export function Unavailable() {
  return <Paper elevation={0} sx={{ px: 5, py: 8 }}>
    <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>Unavailable</Typography>
  </Paper>;
}

export function WorkspaceLayout({ title, description, back, actions, sections, sectionKey = 'tab', children }: {
  title: string; description?: string; back?: { to: string; label: string }; actions?: ReactNode;
  sections?: Section[]; sectionKey?: string; children?: ReactNode;
}) {
  const id = useId();
  const { user } = useAuth();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const section = sections?.find((item) => item.id === params.get(sectionKey)) ?? sections?.[0];
  const savedBack = location.state?.workspaceBack;
  const target = typeof savedBack === 'string' && /^\/(?:organizations|events|bookings|customers|tickets|gate-operations|platform-analytics)(?:[/?]|$)/.test(savedBack)
    ? savedBack : back?.to;
  const backAction = back && <Button component={Link} to={target ?? back.to} color="secondary" variant="outlined"
    startIcon={<AdminIcon name="chevron" sx={{ transform: 'rotate(90deg)' }} />}>
    {target && target.split('?')[0] !== back.to ? 'Back' : back.label}
  </Button>;
  return <Stack spacing={4} sx={{ minWidth: 0 }}>
    {back && <WorkspaceBreadcrumbs platform={user?.role === WEBSITE_ROLES.SUPER_ADMIN} detail={title} />}
    {sectionKey === 'tab' ? <PageHeader title={title} description={description} actions={(back || actions) && <>{backAction}{actions}</>} /> :
      <Typography component="h2" variant="subtitle1">{title}</Typography>}
    {section && sections && <>
      <Paper variant="outlined" sx={{ width: 'fit-content', maxWidth: '100%', overflow: 'hidden', bgcolor: 'workspace.subtle', borderRadius: '8px' }}>
        <Tabs variant="scrollable" scrollButtons="auto" value={section.id} aria-label={title + ' sections'}
          onChange={(_event, value: string) => {
            const updated = new URLSearchParams(params);
            for (const key of ['q', 'page', 'size', 'sort', 'from', 'to', 'eventId', 'zoneId', 'scanStatus', 'paymentStatus', 'bookingStatus', 'typePage']) {
              updated.delete(key);
            }
            if (sectionKey === 'tab') updated.delete('dataset');
            updated.set(sectionKey, value);
            setParams(updated, { state: location.state, preventScrollReset: true });
          }} allowScrollButtonsMobile sx={{ p: '3px', minHeight: 36, '& .MuiTabs-indicator': { display: 'none' },
            '& .MuiTabs-scrollButtons': { width: 26 },
            '& .MuiTab-root': { minHeight: 30, minWidth: 'auto', px: 3, py: 1, fontWeight: 500, fontSize: 12, textTransform: 'none',
              color: 'text.secondary', borderRadius: '6px' },
            '& .MuiTab-root.Mui-selected': { bgcolor: 'background.paper', color: 'text.primary', boxShadow: 1 },
            '& .MuiTab-root:focus-visible': { outline: '2px solid', outlineColor: 'workspace.focus', outlineOffset: -2 } }}>
          {sections.map((item) => <Tab key={item.id} id={id + item.id} aria-controls={id + '-panel'} label={item.label} value={item.id} />)}
        </Tabs>
      </Paper>
      <Box key={section.id} role="tabpanel" id={id + '-panel'} aria-labelledby={id + section.id}>{section.content ?? <Unavailable />}</Box>
    </>}
    {children}
  </Stack>;
}

export function LoadingError({ loading, error, retry }: { loading: boolean; error?: string; retry: () => void }) {
  if (loading) return <LinearProgress aria-label="Loading data" />;
  return error ? <Alert severity="error" action={<Button color="inherit" onClick={retry}>Retry</Button>}>{error}</Alert> : null;
}
