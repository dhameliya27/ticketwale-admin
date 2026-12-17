import {
  Box, Button, ButtonGroup, Grid, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography,
} from '@mui/material';
import { useCallback, useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import { AdminIcon } from '../components/admin/AdminIcon';
import { PageHeader } from '../components/admin/PageHeader';
import { SummaryCard } from '../components/admin/SummaryCard';
import { WEBSITE_ROLES } from '../constants/roles';
import { useAuth } from '../features/auth/hooks/useAuth';
import { useManagementRequest } from '../features/management/hooks/useManagementRequest';
import { listOrganizers } from '../features/management/services/managementApi';
import type { AdminScope } from '../layouts/AdminLayout';
import { downloadCsv } from '../services/downloadCsv';

const primary = [
  ['Total Bookings', 'Booking data unavailable', '/bookings', 'Open Bookings'],
  ['Tickets Sold', 'Ticket data unavailable', '/tickets', 'Open Tickets'],
  ['Active Events', 'Event data unavailable', '/events', 'Open Events'],
  ['Gross Merchandise Value', 'Financial data unavailable', '/financial-management', 'Open Finance'],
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
  const [metric, setMetric] = useState('GMV');
  const [table, setTable] = useState(false);
  const platform = user?.role === WEBSITE_ROLES.SUPER_ADMIN;
  const ownOrganization = user?.role === WEBSITE_ROLES.ORGANIZER ? user.organization : null;
  const ownOrganizerCount = ownOrganization ? 1 : 0;
  const organizationId = selected?.id;
  const load = useCallback(async (signal: AbortSignal) => platform
    ? (await listOrganizers({ q: '', page: 1, pageSize: 1, organizationId }, signal)).summary
    : { total: ownOrganizerCount, active: ownOrganizerCount }, [platform, organizationId, ownOrganizerCount]);
  const { data, loading, refresh, error } = useManagementRequest(load);

  const ecosystem = [
    ['Total Organizers', data?.total, 'Registered organizer accounts', '/organizations', 'Open Organizers'],
    ['Active Organizers', data?.active, 'Active website organizer accounts', '/organizations', 'Open Organizers'],
    ['Total Customers', undefined, 'Customer totals unavailable', '/customers', 'Open Customers'],
    ['Active Customers', undefined, 'Customer activity unavailable', '/customers', 'Open Customers'],
  ] as const;
  const cardFooter = (to: string, action: string, verified = false) => (
    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', borderTop: 1, borderColor: 'divider', pt: 2 }}>
      <Typography variant="caption" color="text.secondary">{verified ? 'Verified' : 'Unavailable'}</Typography>
      <Button component={Link} to={to} size="small" color="secondary" sx={{ fontSize: 12 }}>{action} →</Button>
    </Stack>
  );

  return (
    <Stack spacing={5}>
      <Typography variant="caption" color="text.secondary">Overview　›　Main Dashboard</Typography>
      <PageHeader title="Main Dashboard" description={platform
        ? 'Executive platform overview and operational snapshot across Ticketwale.' : 'Operational overview for your organization.'}
        actions={<>
          <Button variant="outlined" color="secondary" onClick={refresh} loading={loading} startIcon={<AdminIcon name="refresh" />}>Refresh</Button>
          <Button variant="contained" disabled={!data} startIcon={<AdminIcon name="download" />}
            onClick={() => data && downloadCsv('ticketwale-dashboard.csv', [
              ['Scope', 'Total Organizers', 'Active Organizers'], [label, data.total, data.active],
            ])}>Export Snapshot</Button>
        </>} />
      <Stack direction="row" sx={{ alignItems: 'center', gap: 3 }}>
        <Button variant="outlined" color="secondary" disabled startIcon={<AdminIcon name="filter" />}>Filters</Button>
        <Typography variant="caption" color="text.secondary">{label}{error && ' · Organizer directory unavailable'}</Typography>
      </Stack>
      <Grid container spacing={4}>
        {primary.map(([title, description, to, action]) => <Grid key={title} size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryCard title={title} description={description} footer={cardFooter(to, action)} />
        </Grid>)}
      </Grid>
      <Stack spacing={3}>
        <Stack direction="row" sx={{ flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Typography component="h2" sx={{ fontWeight: 650 }}>Platform Ecosystem</Typography>
          <Typography variant="caption" color="text.secondary">Organizer & customer health across Ticketwale</Typography>
        </Stack>
        <Grid container spacing={4}>
          {ecosystem.map(([title, value, description, to, action]) => <Grid key={title} size={{ xs: 12, sm: 6, lg: 3 }}>
            <SummaryCard title={title} value={value} description={description} footer={cardFooter(to, action, value !== undefined)} />
          </Grid>)}
        </Grid>
      </Stack>
      <Grid container spacing={4}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Panel title="Performance Over Time">
            <Stack direction="row" sx={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
              <ButtonGroup size="small" color="secondary" aria-label="Trend metric">
                {['GMV', 'Bookings', 'Tickets Sold'].map((value) => <Button key={value} aria-pressed={value === metric}
                  variant={value === metric ? 'contained' : 'outlined'} onClick={() => setMetric(value)}>{value}</Button>)}
              </ButtonGroup>
              <ButtonGroup size="small" color="secondary" aria-label="Trend display">
                <Button aria-pressed={!table} variant={table ? 'outlined' : 'contained'} onClick={() => setTable(false)}>Chart</Button>
                <Button aria-pressed={table} variant={table ? 'contained' : 'outlined'} onClick={() => setTable(true)}>Data table</Button>
              </ButtonGroup>
            </Stack>
            {table ? <EmptyTable title="Performance over time" columns={['Period', metric]} message="Trend data unavailable." />
              : <Box sx={{ minHeight: 300, display: 'grid', placeItems: 'center', textAlign: 'center', color: 'text.secondary',
                backgroundImage: 'repeating-linear-gradient(to bottom, transparent, transparent 59px, #EEF1EF 59px, #EEF1EF 60px)' }}>
                <Typography variant="body2" sx={{ bgcolor: 'background.paper', p: 3 }}>{metric} trend data unavailable</Typography>
              </Box>}
            <Grid container spacing={3}>{['Series Total', 'Average / Period', 'Peak Period'].map((title) => <Grid key={title} size={4}>
              <Stack sx={{ p: 3, bgcolor: '#EEF1EF', borderRadius: '8px' }}><Typography variant="caption">{title}</Typography><strong>—</strong></Stack>
            </Grid>)}</Grid>
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={4} sx={{ height: '100%', '& > *': { flex: 1 } }}>
            <Panel title="Needs Attention" link="/alerts" action="Alerts Center">
              <Typography variant="body2" color="text.secondary">Alert stream unavailable.</Typography>
            </Panel>
            <Panel title="Today's Check-ins" link="/gate-operations" action="Gate Ops">
              <Grid container spacing={2}>{['Checked In', 'Check-in Rate', 'Remaining'].map((title) => <Grid key={title} size={4}>
                <Stack sx={{ p: 2, bgcolor: '#EEF1EF', borderRadius: '8px' }}><Typography variant="caption">{title}</Typography><strong>—</strong></Stack>
              </Grid>)}</Grid>
            </Panel>
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Panel title="Top Performing Events" link="/events" action="View all events">
            <EmptyTable title="Top Performing Events" columns={['Event', 'Organizer', 'Tickets Sold', 'GMV']} message="Event performance unavailable." />
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Panel title="Recent Activity" link="/live-activity" action="View all">
            <EmptyTable title="Recent Activity" columns={['Activity', 'Time']} message="Activity feed unavailable." />
          </Panel>
        </Grid>
      </Grid>
    </Stack>
  );
}
