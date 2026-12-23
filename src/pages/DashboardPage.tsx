import {
  Box, Button, Grid, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import { useCallback, useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import { AdminIcon } from '../components/admin/AdminIcon';
import { PageHeader } from '../components/admin/PageHeader';
import { RightDrawer } from '../components/admin/RightDrawer';
import { SummaryCard } from '../components/admin/SummaryCard';
import { WEBSITE_ROLES } from '../constants/roles';
import { useAuth } from '../features/auth/hooks/useAuth';
import { useManagementRequest } from '../features/management/hooks/useManagementRequest';
import { getWorkspace, type Metrics, type Page } from '../features/workspace/api';
import { MetricsPanel, bookingFigures } from '../features/workspace/MetricsPanel';
import type { AdminScope } from '../layouts/AdminLayout';
import { downloadCsv } from '../services/downloadCsv';
import { canVisit, hasPermission } from '../constants/permissions';
import { localDate } from '../features/workspace/ReadDirectory';

const primary = [
  ['Total Bookings', 'bookings', '/bookings', 'Open Bookings'],
  ['Tickets Sold', 'purchasedUnits', '/bookings?paymentStatus=paid', 'Open Paid Bookings'],
  ['Active Events', 'published', '/events?status=published', 'Open Events'],
  ['Gross Merchandise Value', 'grossBookingValue', '/financial-management', 'Open Finance'],
] as const;

function EmptyTable({ title, columns, message }: { title: string; columns: string[]; message: string }) {
  return (
    <TableContainer>
      <Table size="small" aria-label={title}>
        <TableHead><TableRow>{columns.map((name) => <TableCell key={name}>{name}</TableCell>)}</TableRow></TableHead>
        <TableBody><TableRow><TableCell colSpan={columns.length} sx={{ color: 'text.secondary', py: 5 }}>{message}</TableCell></TableRow></TableBody>
      </Table>
    </TableContainer>
  );
}

function Panel({ title, link, action, children }: { title: string; link?: string; action?: string; children: React.ReactNode }) {
  return (
    <Stack component={Paper} elevation={0} spacing={4} sx={{ p: 5, height: '100%', minWidth: 0 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography component="h2" sx={{ fontWeight: 650 }}>{title}</Typography>
        {link && <Button component={Link} to={link} color="secondary" size="small">{action}</Button>}
      </Stack>
      {children}
    </Stack>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { selected, label } = useOutletContext<AdminScope>();
  const platform = user?.role === WEBSITE_ROLES.SUPER_ADMIN;
  const organizationId = selected?.id;
  const [window, setWindow] = useState({ from: '', to: '' });
  const [draft, setDraft] = useState<typeof window>();
  const { from, to } = window;
  const load = useCallback((signal: AbortSignal) => getWorkspace<Metrics>('/dashboard/summary', { organizationId, from, to }, signal),
    [organizationId, from, to]);
  const { data, loading, refresh, error } = useManagementRequest(load);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const loadGate = useCallback((signal: AbortSignal) => getWorkspace<Metrics>('/gates/summary',
    { organizationId, from: today, to: today }, signal), [organizationId, today]);
  const gate = useManagementRequest(loadGate);
  const canSeeFinance = hasPermission(user, 'finance.view');
  const canSeeAlerts = hasPermission(user, 'alerts.view');
  const canSeeActivity = hasPermission(user, 'activity.view');
  const finance = useManagementRequest(useCallback((signal: AbortSignal) => canSeeFinance
    ? getWorkspace<Metrics>('/finance/overview', { organizationId, from, to }, signal) : Promise.resolve(undefined),
  [canSeeFinance, organizationId, from, to]));
  const alerts = useManagementRequest(useCallback((signal: AbortSignal) => canSeeAlerts
    ? getWorkspace<Page>('/activity/alerts', { organizationId, pageSize: 4 }, signal) : Promise.resolve(undefined),
  [canSeeAlerts, organizationId]));
  const activity = useManagementRequest(useCallback((signal: AbortSignal) => canSeeActivity
    ? getWorkspace<Page>('/activity/records', { organizationId, from, to, pageSize: 5 }, signal) : Promise.resolve(undefined),
  [canSeeActivity, organizationId, from, to]));

  const ecosystem = [
    ['Total Organizers', data?.organizations, 'Registered organizer accounts', '/organizations', 'Open Organizers'],
    ['Active Organizers', data?.activeOrganizations, 'Active website organizer accounts', '/organizations?status=active', 'Open Organizers'],
    ['Unique Paid Buyers', data?.uniqueCustomers, 'Distinct buyers of paid orders', '/customers', 'Open Customers'],
    ['Returning Paid Buyers', data?.returningCustomers, 'Buyers with multiple paid orders in the range', '/customers', 'Open Customers'],
  ] as const;
  const cardFooter = (path: string, action: string, verified = false, compact = false) => {
    const link = from && path.startsWith('/bookings') ? path + (path.includes('?') ? '&' : '?') + new URLSearchParams(window) : path;
    const allowed = canVisit(user, path.split('?')[0]) && !(from && path.startsWith('/events'));
    return (
    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', borderTop: 1, borderColor: 'divider', pt: 2 }}>
      <Typography variant="caption" color="text.secondary">{verified ? 'Verified' : 'Unavailable'}</Typography>
      {allowed && <Button component={Link} to={link} size="small" color="secondary" sx={{ fontSize: 12, px: 0,
        ...(compact && { minHeight: 22, py: 0 }) }}>{action} →</Button>}
    </Stack>
    );
  };
  const gatePath = '/gate-operations?tab=scans&from=' + today + '&to=' + today;

  return (
    <Stack spacing={5} data-dashboard-role={platform ? 'platform' : 'organizer'} sx={{ pt: { xs: 0, md: 1.5 } }}>
      <PageHeader title="Main Dashboard" description={platform
        ? 'Executive platform overview and operational snapshot across Ticketwale.' : 'Operational overview for your organization.'}
        actions={<>
          <Button variant="outlined" color="secondary" onClick={() => { refresh(); gate.refresh(); finance.refresh(); alerts.refresh(); activity.refresh(); }} loading={loading}
            startIcon={<AdminIcon name="refresh" />}>Refresh</Button>
          {!platform && <Box sx={{ display: { xs: 'block', sm: 'none' }, flexBasis: '100%', height: 0 }} />}
          {hasPermission(user, 'reports.export') && <Button variant="contained" disabled={!data} startIcon={<AdminIcon name="download" />}
            onClick={() => data && downloadCsv('ticketwale-dashboard.csv', [
              ['Scope', 'From (IST)', 'To (IST)', 'Total Organizers', 'Active Organizers', 'Bookings', 'Stored Paid Bookings', 'Purchased Units'],
              [label, from, to, data.organizations ?? null, data.activeOrganizations ?? null, data.bookings ?? null, data.paid ?? null, data.purchasedUnits ?? null],
            ])}>Export Snapshot</Button>}
        </>} />
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, gap: 3 }}>
        <Button variant="outlined" color="secondary" onClick={() => setDraft(window)} startIcon={<AdminIcon name="filter" />}>Filters</Button>
          <Typography variant="caption" color="text.secondary">{label}{error && ' · Summary unavailable'}</Typography>
        {from && <Button size="small" color="secondary" onClick={() => setWindow({ from: '', to: '' })}>{from} – {to} · Clear dates</Button>}
      </Stack>
      <Grid container spacing={4} aria-label={platform ? 'Platform metrics' : 'Organization metrics'}>
        {primary.slice(0, platform && canSeeFinance ? 4 : 3).map(([title, key, to, action], index) => <Grid key={title} size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryCard title={title} value={key === 'grossBookingValue' ? finance.data?.grossBookingValue ?? undefined : data?.[key] ?? undefined}
            density="primary" icon={!platform && <AdminIcon name={(['receipt', 'ticket', 'calendar'] as const)[index]} sx={{ fontSize: 16 }} />}
            description={key === 'published' ? 'Published events' : key === 'grossBookingValue' ? 'Recorded booking totals in INR' : 'Verified linked records'}
            footer={cardFooter(to, action, key === 'grossBookingValue' ? finance.data?.grossBookingValue != null : data?.[key] != null)} />
        </Grid>)}
        {!platform && <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryCard title="Today's Check-ins" value={gate.data?.observedScans ?? undefined} density="primary"
            icon={<AdminIcon name="scan" sx={{ fontSize: 16 }} />} description="Latest observed ticket records"
            footer={cardFooter(gatePath, 'Open Gate Operations', gate.data?.observedScans != null)} />
        </Grid>}
      </Grid>
      {platform && <Stack spacing={3}>
        <Stack direction="row" sx={{ flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Typography component="h2" sx={{ fontWeight: 650 }}>Platform Ecosystem</Typography>
          <Typography variant="caption" color="text.secondary">Organizer & customer health across Ticketwale</Typography>
        </Stack>
        <Grid container spacing={4} sx={{ '& > .MuiGrid-root > .MuiPaper-root': { height: '100%' } }}>
          {ecosystem.map(([title, value, description, to, action]) => <Grid key={title} size={{ xs: 12, sm: 6, lg: 3 }}>
            <SummaryCard title={title} value={value} description={description} density="compact" footer={cardFooter(to, action, value !== undefined, true)} />
          </Grid>)}
        </Grid>
      </Stack>}
      <Grid container spacing={4}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Paper elevation={0} sx={{ p: 5, height: '100%' }}>
            <MetricsPanel path="/dashboard/summary" figures={bookingFigures} embedded />
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={4} sx={{ height: '100%', '& > *': { flex: 1 } }}>
            {canSeeAlerts && <Panel title="Needs Attention" link="/alerts" action="Alerts Center">
              {alerts.data?.items.length ? alerts.data.items.map(item => <Typography key={item.id} variant="body2">
                {item.name} · {item.reference}
              </Typography>) : <Typography variant="body2" color="text.secondary">{alerts.loading ? 'Loading alerts.' : alerts.error ?? 'No active alerts.'}</Typography>}
            </Panel>}
            {platform ? <Panel title="Today's Check-ins" link={gatePath} action="Gate Ops">
              <Grid container spacing={2}>{['Observed Tickets', 'Check-in Rate', 'Remaining'].map((title, index) => <Grid key={title} size={4}>
                <Stack sx={{ p: 2, bgcolor: 'workspace.subtle', borderRadius: '8px' }}><Typography variant="caption">{title}</Typography>
                  <strong>{index === 0 ? gate.data?.observedScans ?? '—' : '—'}</strong></Stack>
              </Grid>)}</Grid>
            </Panel> : <Panel title="Organization" link={canVisit(user, '/organizations') ? '/organizations' : undefined} action="View organization">
              <Typography variant="subtitle2">{label}</Typography>
              <SummaryCard title="Unique Paid Buyers" value={data?.uniqueCustomers ?? undefined}
                description="Distinct buyers from recorded paid orders" density="compact"
                footer={cardFooter('/customers', 'Open Customers', data?.uniqueCustomers != null)} />
              {canSeeFinance && <Button component={Link} to="/financial-management" color="secondary" variant="outlined">Open Finance</Button>}
            </Panel>}
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Panel title="Top Performing Events" link={canVisit(user, '/events') ? '/events' : undefined} action="View all events">
            {data?.topEvents?.length ? <TableContainer>
              <Table size="small" aria-label="Top Performing Events">
                <TableHead><TableRow>{['Event', 'Organizer', 'Tickets Sold'].map((name) => <TableCell key={name}>{name}</TableCell>)}</TableRow></TableHead>
                <TableBody>{data.topEvents.map((event) => <TableRow key={event.id}>
                  <TableCell>{canVisit(user, '/events/' + event.id)
                    ? <Button color="secondary" component={Link} to={'/events/' + event.id}>{event.name}</Button> : event.name}</TableCell>
                  <TableCell>{event.organization}</TableCell><TableCell>{event.purchasedUnits}</TableCell>
                </TableRow>)}</TableBody>
              </Table>
            </TableContainer> : <EmptyTable title="Top Performing Events" columns={['Event', 'Organizer', 'Tickets Sold']}
              message={loading ? 'Loading event performance.' : error ? 'Event performance unavailable.' : 'No matching records.'} />}
          </Panel>
        </Grid>
        {canSeeActivity && <Grid size={{ xs: 12, lg: 5 }}>
          <Panel title="Recent Activity" link="/live-activity" action="View all">
            {activity.data?.items.length ? activity.data.items.map(item => <Stack key={item.id} spacing={0.5}>
              <Typography variant="body2">{item.name} · {item.reference}</Typography>
              <Typography variant="caption" color="text.secondary">{localDate(item.createdAt)}</Typography>
            </Stack>) : <EmptyTable title="Recent Activity" columns={['Activity', 'Time']}
              message={activity.loading ? 'Loading activity.' : activity.error ?? 'No matching activity.'} />}
          </Panel>
        </Grid>}
      </Grid>
      {draft && <RightDrawer title="Filters" onClose={() => setDraft(undefined)} footer={<>
        <Button onClick={() => setDraft(undefined)}>Cancel</Button>
        <Button variant="contained"
          disabled={Boolean(draft.from) !== Boolean(draft.to) || (Boolean(draft.to) && draft.from > draft.to)}
          onClick={() => { setWindow(draft); setDraft(undefined); }}>Apply filters</Button>
      </>}>
        <TextField label="From date (IST)" type="date" value={draft.from} slotProps={{ inputLabel: { shrink: true } }}
          onChange={(event) => setDraft({ ...draft, from: event.target.value })} />
        <TextField label="To date (IST)" type="date" value={draft.to} slotProps={{ inputLabel: { shrink: true } }}
          onChange={(event) => setDraft({ ...draft, to: event.target.value })} />
      </RightDrawer>}
    </Stack>
  );
}
