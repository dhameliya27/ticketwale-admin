import { Alert, Button, MenuItem, Paper, Stack, TableCell, TableRow, TextField, Typography } from '@mui/material';
import { useCallback, useState } from 'react';
import { useOutletContext, useParams, useSearchParams } from 'react-router';
import { hasPermission } from '../../constants/permissions';
import { websiteApiPath } from '../../config/api';
import { request } from '../../services/apiClient';
import { RightDrawer } from '../../components/admin/RightDrawer';
import type { AdminScope } from '../../layouts/AdminLayout';
import { useAuth } from '../auth/hooks/useAuth';
import { DirectoryTable } from '../management/components/DirectoryTable';
import { useManagementRequest } from '../management/hooks/useManagementRequest';
import { getWorkspace, type Page, type RecordRow, type Search } from './api';
import { MetricsPanel } from './MetricsPanel';
import { ReadDirectory, RecordFields, localDate, type Column } from './ReadDirectory';
import { LoadingError, WorkspaceLayout } from './WorkspaceLayout';
import { assignmentColumns } from './columns';

const dateColumn: Column = { label: 'Date', value: row => localDate(row.createdAt) };
const money = (value?: number | null) => value == null ? null : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value);
const activityColumns: Column[] = [
  { label: 'Activity', value: row => row.name, to: row => row.target ?? undefined },
  { label: 'Reference', value: row => row.reference }, { label: 'Organization', value: row => row.organization },
  { label: 'Event', value: row => row.event }, dateColumn,
  { label: 'Actor', value: row => row.operator },
];
const transactionColumns: Column[] = [
  { label: 'Payment', value: row => row.reference }, { label: 'Booking', value: row => row.bookingReference, to: row => '/bookings/' + row.bookingId },
  { label: 'Event', value: row => row.event }, { label: 'Status', value: row => row.paymentStatus, status: true },
  { label: 'Recorded Amount', value: row => row.currency === 'INR' ? money(row.amount) : row.amount },
  { label: 'Verified Captured Amount', value: row => money(row.verifiedAmount) },
  { label: 'Method', value: row => row.method }, dateColumn,
];
const financeFigures = [
  ['Gross Booking Value', 'grossBookingValue'], ['Verified Captured Amount', 'verifiedRevenue'],
  ['Verified Payments', 'verifiedPayments'], ['Recorded Refunds', 'recordedRefunds'],
] as const;

export function FinanceSummary({ fixed }: { fixed?: Search }) {
  return <MetricsPanel path="/finance/overview" fixed={fixed} figures={[...financeFigures]} />;
}

export function FinancialRecords({ fixed }: { fixed?: Search }) {
  return <ReadDirectory title="Payment transactions" path="/finance/payments" columns={transactionColumns}
    fixed={fixed} filters="finance" detail="payment" hint="Recorded booking values and verified captures are shown separately." />;
}

export function FinancePage() {
  return <WorkspaceLayout title="Financial Management" sections={[
    { id: 'overview', label: 'Overview', content: <FinanceSummary /> },
    { id: 'transactions', label: 'Transactions', content: <FinancialRecords /> },
    { id: 'refunds', label: 'Refund Records', content: <ReadDirectory title="Recorded refunds" path="/finance/refunds"
      columns={[...transactionColumns, { label: 'Recorded Refund', value: row => money(row.refundAmount) }]}
      filters="finance" detail="payment" /> },
    { id: 'settlements', label: 'Settlements & Payouts', content: <Alert severity="info">
      Settlement and payout records require an approved ledger and provider integration.
    </Alert> },
  ]} />;
}

export function ActivityRecords({ fixed, alerts = false }: { fixed?: Search; alerts?: boolean }) {
  const { user } = useAuth();
  const { selected } = useOutletContext<AdminScope>();
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const acknowledge = async (row: RecordRow, refresh: () => void) => {
    if (pending) return;
    setPending(row.id);
    setError('');
    try {
      const query = new URLSearchParams();
      const organizationId = fixed?.organizationId ?? selected?.id;
      if (organizationId) query.set('organizationId', String(organizationId));
      if (row.eventId) query.set('eventId', row.eventId);
      await request(websiteApiPath + '/activity/alerts/' + encodeURIComponent(row.id) + '/acknowledge?' + query, { method: 'POST' });
      refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not acknowledge the alert.'); }
    finally { setPending(''); }
  };
  return <>{error && <Alert severity="error">{error}</Alert>}<ReadDirectory
    path={alerts ? '/activity/alerts' : '/activity/records'} title={alerts ? 'Active alerts' : 'Record activity'}
    columns={alerts ? [...activityColumns, { label: 'Status', value: row => row.status, status: true }] : activityColumns}
    filters={alerts ? 'activityAlerts' : 'activity'} fixed={fixed}
    action={alerts && hasPermission(user, 'alerts.acknowledge') ? (row, refresh) => row.status === 'Unread' &&
      <Button loading={pending === row.id} disabled={!!pending} onClick={() => void acknowledge(row, refresh)}>Acknowledge</Button> : undefined}
    hint={alerts ? 'Current database conditions update as the underlying records change.' :
      'Derived from record timestamps. A last update shows the latest change only.'} /></>;
}
export function ActivityPage({ alerts = false }: { alerts?: boolean }) {
  return <WorkspaceLayout title={alerts ? 'Alerts Center' : 'Live Activity'}><ActivityRecords alerts={alerts} /></WorkspaceLayout>;
}

export function TicketDetailsPage() {
  const { id = '' } = useParams();
  const { selected } = useOutletContext<AdminScope>();
  const load = useCallback((signal: AbortSignal) => getWorkspace<RecordRow>('/tickets/' + id, { organizationId: selected?.id }, signal),
    [id, selected?.id]);
  const result = useManagementRequest(load);
  const row = result.data;
  return <WorkspaceLayout title={row?.reference ?? 'Ticket details'} back={{ label: 'Tickets & Inventory', to: '/tickets?tab=tickets' }}>
    <LoadingError loading={result.loading} error={result.error} retry={result.refresh} />
    {row && <Paper variant="outlined" sx={{ p: 4 }}><RecordFields boxed entries={[
      ['Ticket Reference', row.reference], ['Event', row.event], ['Organization', row.organization], ['Zone', row.zone],
      ['Category', row.category], ['Booking', row.bookingReference], ['Issued', localDate(row.createdAt)],
      ['Scan Status', row.scanStatus], ['Latest Recorded Scan', localDate(row.scannedAt)],
    ]} /></Paper>}
  </WorkspaceLayout>;
}

export function GateAssignmentActions({ eventId, organizationId }: { eventId: string; organizationId: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState<'assign' | 'remove'>();
  const [target, setTarget] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const query = new URLSearchParams({ organizationId });
  const path = '/events/' + eventId + '/assignments';
  const list = useManagementRequest(useCallback((signal: AbortSignal) => open === 'remove'
    ? getWorkspace<Page>(path, { organizationId, pageSize: 50 }, signal)
    : open === 'assign' ? getWorkspace<Page>('/events/' + eventId + '/gate-staff', { organizationId, pageSize: 50 }, signal)
    : Promise.resolve({ items: [], total: 0, page: 1, pageSize: 50 }), [open, path, eventId, organizationId]));
  const canAssign = hasPermission(user, 'gates.assign');
  const save = async () => {
    if (!target || !open) return;
    setBusy(true);
    setError('');
    try {
      await request(websiteApiPath + path + (open === 'remove' ? '/' + target : '') + '?' + query, open === 'remove'
        ? { method: 'DELETE' } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ staffId: target }) });
      setNotice(open === 'remove' ? 'Event assignment removed.' : 'Gate staff assigned.');
      setOpen(undefined);
      setRevision(value => value + 1);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Assignment could not be saved.'); }
    finally { setBusy(false); }
  };
  return <Stack spacing={2}>
    {notice && <Alert severity="success" onClose={() => setNotice('')}>{notice}</Alert>}
    {canAssign && <Stack direction="row" spacing={2}>
      <Button variant="outlined" onClick={() => { setError(''); setTarget(''); setOpen('assign'); }}>Assign Gate Staff</Button>
      <Button variant="outlined" onClick={() => { setError(''); setTarget(''); setOpen('remove'); }}>Remove Assignment</Button>
    </Stack>}
    <ReadDirectory key={revision} title="Event assignments" path={path} columns={assignmentColumns} fixed={{ organizationId }} />
    {open && <RightDrawer title={open === 'assign' ? 'Assign Gate Staff' : 'Remove Gate Assignment'} onClose={() => setOpen(undefined)}
      busy={busy} footer={<><Button onClick={() => setOpen(undefined)}>Cancel</Button>
        <Button variant="contained" loading={busy} disabled={!target} onClick={() => void save()}>{open === 'assign' ? 'Assign' : 'Remove'}</Button></>}>
      {(error || list.error) && <Alert severity="error">{error || list.error}</Alert>}
      <TextField select label={open === 'assign' ? 'Active Gate Staff' : 'Event Assignment'} value={target}
        onChange={event => setTarget(event.target.value)}>
        {(list.data?.items ?? []).filter(row => open === 'remove' || row.active).map(row =>
          <MenuItem key={row.id} value={row.id}>{row.name}</MenuItem>)}
      </TextField>
      {!list.loading && list.data?.items.length === 0 && <Typography variant="body2">No eligible records.</Typography>}
    </RightDrawer>}
  </Stack>;
}

type Report = { id: string; label: string; columns: string[]; filters: string[] };
type Preview = { items: Array<Record<string, string | number | boolean | null>>; total: number };
const labels: Record<string, string> = { q: 'Search', eventId: 'Event', zoneId: 'Zone ID', status: 'Payment Status',
  from: 'From date', to: 'To date', verifiedAmount: 'Verified Amount', paymentStatus: 'Payment Status', createdAt: 'Created At' };
const heading = (key: string) => labels[key] ?? key.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase());

export function ReportsPage() {
  const { user } = useAuth();
  const { selected } = useOutletContext<AdminScope>();
  const [params, setParams] = useSearchParams();
  const [criteria, setCriteria] = useState<Search>({});
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorting, setSorting] = useState('newest');
  const [download, setDownload] = useState(false);
  const [error, setError] = useState('');
  const catalog = useManagementRequest(useCallback((signal: AbortSignal) => getWorkspace<{ items: Report[]; exportLimit: number }>('/reports', {}, signal), []));
  const report = catalog.data?.items.find(item => item.id === params.get('report')) ?? catalog.data?.items[0];
  const query = { organizationId: selected?.id, ...(report?.filters.includes('eventId') && user?.delegated?.events?.length &&
    { eventId: user.delegated.events[0].id }), ...criteria, sort: sorting, page: page + 1, pageSize: size };
  const filtersComplete = Boolean(criteria.from) === Boolean(criteria.to);
  const key = JSON.stringify(query);
  const preview = useManagementRequest(useCallback((signal: AbortSignal) => report && filtersComplete
    ? getWorkspace<Preview>('/reports/' + report.id, JSON.parse(key) as Search, signal)
    : Promise.resolve({ items: [], total: 0 }), [report, key, filtersComplete]));
  const canExport = hasPermission(user, 'reports.export');

  async function exportReport() {
    if (!report || !filtersComplete) return;
    setDownload(true);
    setError('');
    try {
      const values = new URLSearchParams();
      Object.entries(query).forEach(([name, value]) => {
        if (value !== undefined && value !== '') values.set(name, String(value));
      });
      const result = await fetch(websiteApiPath + '/reports/' + report.id + '/export?' + values,
        { credentials: 'same-origin', redirect: 'error', cache: 'no-store' });
      if (!result.ok) {
        const payload = await result.json().catch(() => undefined);
        throw new Error(payload?.message ?? 'CSV export failed.');
      }
      const url = URL.createObjectURL(await result.blob());
      const link = document.createElement('a');
      link.download = report.id + '.csv';
      link.href = url;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'CSV export failed.'); }
    finally { setDownload(false); }
  }

  return <WorkspaceLayout title="Reports & Exports" actions={canExport &&
    <Button variant="contained" loading={download} disabled={!preview.data?.total || !filtersComplete}
      onClick={() => void exportReport()}>Export CSV</Button>}>
    <LoadingError loading={catalog.loading} error={catalog.error} retry={catalog.refresh} />
    {error && <Alert severity="error">{error}</Alert>}
    {!catalog.loading && catalog.data?.items.length === 0 && <Alert severity="info">No reports are available for your permissions.</Alert>}
    {report && <>
      <Paper variant="outlined" sx={{ p: 3 }}><Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2 }}>
        <TextField select label="Report" size="small" value={report.id} sx={{ minWidth: 220 }} onChange={event => {
          setParams({ report: event.target.value }); setCriteria({}); setPage(0); setError('');
        }}>{catalog.data?.items.map(item => <MenuItem key={item.id} value={item.id}>{item.label}</MenuItem>)}</TextField>
        {report.filters.map(name => <TextField key={name} label={heading(name)} size="small"
          type={name === 'from' || name === 'to' ? 'date' : 'text'}
          select={name === 'eventId' && !!user?.delegated?.events?.length}
          slotProps={name === 'from' || name === 'to' ? { inputLabel: { shrink: true } } : undefined}
          value={criteria[name] ?? (name === 'eventId' ? user?.delegated?.events?.[0]?.id ?? '' : '')}
          onChange={event => { setCriteria(previous => ({ ...previous, [name]: event.target.value })); setPage(0); }}>
          {name === 'eventId' && user?.delegated?.events?.map(item => <MenuItem value={item.id} key={item.id}>{item.name}</MenuItem>)}</TextField>)}
        <TextField select size="small" label="Sort" value={sorting} onChange={event => { setSorting(event.target.value); setPage(0); }}>
          <MenuItem value="newest">Newest</MenuItem><MenuItem value="oldest">Oldest</MenuItem>
        </TextField>
      </Stack></Paper>
      {!filtersComplete && <Alert severity="info">Enter both date bounds to apply a date range.</Alert>}
      <DirectoryTable label={report.label} columns={report.columns.map(heading)} loading={preview.loading}
        error={preview.error} empty={!preview.data?.items.length} total={preview.data?.total ?? 0} page={page} pageSize={size}
        onPage={setPage} onPageSize={value => { setSize(value); setPage(0); }} onRetry={preview.refresh}>
        {preview.data?.items.map(row => <TableRow key={String(row.id)}>{report.columns.map(column =>
          <TableCell key={column}>{row[column] == null ? '—' : String(row[column])}</TableCell>)}</TableRow>)}
      </DirectoryTable>
      <Typography variant="caption" color="text.secondary">CSV includes up to {catalog.data?.exportLimit.toLocaleString()} matching records.</Typography>
    </>}
  </WorkspaceLayout>;
}
