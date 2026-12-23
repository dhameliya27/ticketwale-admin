import {
  Alert, Autocomplete, Box, Button, Grid, Link, MenuItem, Paper, Stack,
  TableCell, TableRow, TextField, Typography,
} from '@mui/material';
import { Fragment, useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link as RouterLink, useLocation, useOutletContext, useSearchParams } from 'react-router';
import { AdminIcon } from '../../components/admin/AdminIcon';
import { RightDrawer } from '../../components/admin/RightDrawer';
import { SummaryCard } from '../../components/admin/SummaryCard';
import { PageHeader } from '../../components/admin/PageHeader';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { SegmentedControl } from '../../components/admin/SegmentedControl';
import type { AdminScope } from '../../layouts/AdminLayout';
import { downloadCsv } from '../../services/downloadCsv';
import { DirectoryTable } from '../management/components/DirectoryTable';
import { useManagementError, useManagementRequest } from '../management/hooks/useManagementRequest';
import { getWorkspace, type Page, type RecordRow, type Search } from './api';
import { useAuth } from '../auth/hooks/useAuth';
import { canVisit, hasPermission } from '../../constants/permissions';

export type Cell = string | number | null | undefined;
export type Column = {
  label: string; value: (row: RecordRow) => Cell; to?: (row: RecordRow) => string | undefined;
  secondary?: (row: RecordRow) => Cell; status?: boolean;
};
export type Filters = 'dates' | 'bookings' | 'scans' | 'relations' | 'events' | 'activity' | 'activityAlerts' | 'finance';
type Props = {
  title: string; path: string; columns: Column[]; fixed?: Search; filters?: Filters; global?: boolean;
  detail?: 'ticket' | 'zone' | 'payment'; hint?: string; linkedAction?: { label: string; base: string };
  action?: (row: RecordRow, refresh: () => void) => ReactNode;
  figures?: readonly (readonly [label: string, field?: string])[];
  pageHeader?: { title: string; exportLabel: string };
};

const format = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
export function localDate(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(+date) ? format.format(date) : null;
}

function pageInteger(value: string | null, fallback: number, limit: number) {
  const integer = Number(value);
  return Number.isInteger(integer) && integer > 0 && integer <= limit ? integer : fallback;
}

const filterLabels = { bookingStatus: 'Booking Status', paymentStatus: 'Payment Status', scanStatus: 'Scan Status',
  from: 'From date', to: 'To date', eventId: 'Event filter', zoneId: 'Zone filter' } as const;
const filterKeys = ['bookingStatus', 'paymentStatus', 'scanStatus', 'from', 'to', 'eventId', 'zoneId'] as const;
type FilterKey = typeof filterKeys[number];

function RelationPicker({ label, path, organizationId, eventId, id, onChange }: {
  label: string; path: string; organizationId?: string | number; eventId?: string | number; id?: string | number;
  onChange: (id?: string) => void;
}) {
  const { user } = useAuth();
  const assignedEvents = path === '/events' ? user?.delegated?.events : undefined;
  const [input, setInput] = useState('');
  const [q, setQuery] = useState('');
  const [choice, setChoice] = useState<RecordRow | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(input.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [input]);
  const search = useCallback((signal: AbortSignal) => assignedEvents
    ? Promise.resolve({ items: assignedEvents.filter(row => row.name.toLowerCase().includes(q.toLowerCase())) })
    : getWorkspace<Page>(path, { organizationId, eventId, q, pageSize: 30 }, signal),
  [path, organizationId, eventId, q, assignedEvents]);
  const result = useManagementRequest<{ items: RecordRow[] }>(search);
  const options = result.data?.items ?? [];
  const current = options.find((row) => row.id === id) ?? (choice?.id === id ? choice : null);
  return <Autocomplete<RecordRow>
    options={current && !options.some((row) => row.id === current.id) ? [current, ...options] : options}
    value={current} loading={result.loading} filterOptions={(rows) => rows}
    isOptionEqualToValue={(first, second) => first.id === second.id}
    getOptionLabel={(row) => row.name ?? row.id}
    onInputChange={(_event, value, reason) => { if (reason === 'input' || reason === 'clear') setInput(value); }}
    onChange={(_event, item) => { setChoice(item); setInput(''); onChange(item?.id); }}
    renderInput={(props) => <TextField {...props} label={label} error={Boolean(result.error)}
      helperText={result.error ?? (id && !current ? 'A filter is applied. Choose another value or clear it.' : undefined)} />}
  />;
}

function RecordDrawer({ row, kind, organizationId, onClose }: {
  row: RecordRow; kind: 'ticket' | 'zone' | 'payment'; organizationId?: string | number; onClose: () => void;
}) {
  const path = kind === 'ticket' ? '/tickets/' + row.id : kind === 'payment' ? '/finance/payments/' + row.id : '/events/' + row.eventId + '/zones/' + row.id;
  const load = useCallback((signal: AbortSignal) => getWorkspace<RecordRow>(path,
    { organizationId, eventId: kind === 'payment' ? row.eventId : undefined }, signal), [path, organizationId, kind, row.eventId]);
  const result = useManagementRequest(load);
  const record = result.data;
  return <RightDrawer title={kind === 'zone' ? row.name ?? 'Zone' : row.reference ?? 'Ticket details'} onClose={onClose}
    footer={<Button variant="outlined" color="secondary" onClick={onClose}>Close</Button>}>
    {result.loading && <Typography role="status" variant="body2">Loading details.</Typography>}
    {result.error && !result.loading && <Alert severity="error" action={<Button onClick={result.refresh}>Retry</Button>}>{result.error}</Alert>}
    {record && <>
    <RecordFields entries={[
      ['Event', record.event], ['Organization', record.organization], ['Status', record.status],
      ...(kind === 'ticket' ? [
        ['Ticket Ref', record.reference], ['Booking Ref', record.bookingReference], ['Zone / Category', [record.zone, record.category].filter(Boolean).join(' / ')],
        ['Issued Date', localDate(record.createdAt)], ['Check-in Status', record.scanStatus], ['Latest Recorded Scan', localDate(record.scannedAt)],
        ['Original / Split', record.parentTicketId ? 'Split' : 'Original'],
      ] as [string, Cell][] : kind === 'payment' ? [
        ['Booking', record.bookingReference], ['Payment Status', record.paymentStatus], ['Payment Reference', record.paymentId],
        ['Order Reference', record.orderId], ['Currency', record.currency], ['Recorded Amount', record.amount],
        ['Verified Amount', record.verifiedAmount], ['Captured At', localDate(record.paidAt)], ['Recorded Refund', record.refundAmount],
      ] as [string, Cell][] : [['Capacity', record.capacity], ['Sold', record.sold], ['Reserved', record.held], ['Available', record.available]] as [string, Cell][]),
    ]} />
    {record.types?.map((type) => <Paper key={type.id} variant="outlined" sx={{ p: 3 }}>
      <Typography variant="subtitle2">{type.name}</Typography>
      <RecordFields entries={[['Stored Price', type.price], ['Capacity', type.capacity], ['Sold', type.sold], ['Reserved', type.held],
        ['Available', type.available], ['Sale Starts', localDate(type.bookingStart)], ['Sale Ends', localDate(type.bookingEnd)]]} />
    </Paper>)}
    </>}
  </RightDrawer>;
}

export function RecordFields({ entries, boxed }: { entries: [string, Cell][]; boxed?: boolean }) {
  return <Grid container spacing={boxed ? 2 : 3} component="dl" sx={{ m: 0 }}>
    {entries.map(([label, value]) => <Grid key={label} size={{ xs: 12, sm: 6, md: boxed ? 6 : 4 }}
      sx={boxed ? { p: 4, bgcolor: 'workspace.subtle', borderRadius: '8px' } : undefined}>
      <Typography component="dt" variant="caption" color="text.secondary">{label}</Typography>
      <Typography component="dd" variant="body2" sx={{ m: 0, overflowWrap: 'anywhere', fontWeight: 600 }}>{value ?? '—'}</Typography>
    </Grid>)}
  </Grid>;
}

const numericColumns = ['Qty', 'Gross Amount', 'Bookings', 'Tickets', 'Capacity', 'Sold', 'Reserved', 'Available', 'Free', 'Sell-Through'];

export function ReadDirectory({ title, path, columns, fixed, filters, global = false, detail, hint, linkedAction, action, figures, pageHeader }: Props) {
  const { selected } = useOutletContext<AdminScope>();
  const { user } = useAuth();
  const canExport = hasPermission(user, 'reports.export');
  const detailPermission = { ticket: 'tickets.view', zone: 'zones.view', payment: 'finance.view' };
  const visibleDetail = detail && hasPermission(user, detailPermission[detail]) ? detail : undefined;
  const showActions = Boolean(visibleDetail || linkedAction || action);
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const [cards, setCards] = useState(false);
  const [drawer, setDrawer] = useState<RecordRow>();
  const [filterDraft, setFilterDraft] = useState<Search>();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const getError = useManagementError();
  const activeKeys = filterKeys.filter((key) => {
    if (key === 'eventId') return Boolean(filters) && fixed?.eventId === undefined &&
      (Boolean(user?.delegated?.events) || hasPermission(user, 'events.view'));
    if (key === 'zoneId') return Boolean(filters) && fixed?.zoneId === undefined && hasPermission(user, 'inventory.view') &&
      !['activity', 'activityAlerts', 'events'].includes(filters ?? '');
    if (key === 'bookingStatus') return filters === 'bookings';
    if (key === 'paymentStatus') return fixed?.paymentStatus === undefined && (filters === 'bookings' || filters === 'finance');
    if (key === 'scanStatus') return filters === 'scans';
    return Boolean(filters) && filters !== 'relations' && filters !== 'events' && filters !== 'activityAlerts';
  });
  const activeFilters = Object.fromEntries(activeKeys.map((key) => [key, params.get(key) || undefined]));
  if (filters && !fixed?.eventId && !activeFilters.eventId && user?.delegated?.events?.length) {
    activeFilters.eventId = user.delegated.events[0].id;
  }
  if (!activeFilters.from || !activeFilters.to) {
    delete activeFilters.from;
    delete activeFilters.to;
  }
  const page = pageInteger(params.get('page'), 1, 100000);
  const rawSize = pageInteger(params.get('size'), 10, 50);
  const pageSize = [10, 25, 50].includes(rawSize) ? rawSize : 10;
  const query: Search = { organizationId: global ? undefined : selected?.id, ...activeFilters, ...fixed,
    sort: path === '/events' || path === '/organizers' ? undefined : params.get('sort') === 'oldest' ? 'oldest' : 'newest',
    q: params.get('q') ?? '', page, pageSize };
  const key = JSON.stringify(query);
  const load = useCallback((signal: AbortSignal) => getWorkspace<Page>(path, JSON.parse(key) as Search, signal), [path, key]);
  const result = useManagementRequest(load);
  const rows = result.data?.items ?? [];
  const origin = location.pathname + location.search;

  function change(values: Search, reset = true) {
    const next = new URLSearchParams(params);
    if (reset) next.delete('page');
    for (const [name, value] of Object.entries(values)) {
      if (value === undefined || value === '') next.delete(name);
      else next.set(name, String(value));
    }
    setParams(next, { replace: true, state: location.state });
  }

  async function exportRows() {
    setExporting(true);
    setExportError('');
    try {
      const first = await getWorkspace<Page>(path, { ...query, page: 1, pageSize: 50 });
      if (first.total > 1000) { setExportError('Filter to 1,000 records or fewer to export.'); return; }
      const entries = [...first.items];
      for (let index = 2; index <= Math.ceil(first.total / 50); index++) {
        entries.push(...(await getWorkspace<Page>(path, { ...query, page: index, pageSize: 50 })).items);
      }
      downloadCsv(path.split('/').filter(Boolean).at(-1) + '.csv', [
        columns.map((column) => column.label),
        ...entries.map((row) => columns.map((column) => {
          const value = column.value(row) ?? null;
          const secondary = column.secondary?.(row);
          return secondary ? [value, secondary].filter(Boolean).join(' · ') : value;
        })),
      ]);
    } catch (cause) { setExportError(getError(cause)); }
    finally { setExporting(false); }
  }

  function renderCell(column: Column, row: RecordRow) {
    const to = column.to?.(row);
    const value = column.value(row) ?? '—';
    if (column.status && value !== '—') {
      const tone = ['paid', 'SCANNED', 'Active', 'published'].includes(String(value)) ? 'positive' :
        ['CANCELLED', 'Disabled'].includes(String(value)) ? 'negative' : 'neutral';
      return <StatusBadge tone={tone}>{value}</StatusBadge>;
    }
    const primary = to && canVisit(user, to) ? <Link component={RouterLink} to={to} state={{ workspaceBack: origin }} color="text.primary" underline="hover"
      sx={{ fontWeight: 600, '&:focus-visible': { outline: '2px solid', outlineColor: 'workspace.focus' } }}>
      {value}
    </Link> : value;
    const secondary = column.secondary?.(row);
    return secondary ? <Box>{primary}<Typography component="div" color="text.secondary" variant="caption">{secondary}</Typography></Box> : primary;
  }

  function rowAction(row: RecordRow) {
    if (action) return action(row, result.refresh);
    if (visibleDetail) return <Button onClick={() => setDrawer(row)} variant="outlined" color="secondary" size="small" startIcon={<AdminIcon name="eye" />}>View</Button>;
    return linkedAction && canVisit(user, linkedAction.base + row.id) && <Button component={RouterLink} to={linkedAction.base + row.id}
      state={{ workspaceBack: origin }} startIcon={<AdminIcon name="eye" />} variant="outlined" color="secondary" size="small">{linkedAction.label}</Button>;
  }

  const statuses = { bookingStatus: ['create'], paymentStatus: filters === 'finance'
    ? ['created', 'pending', 'paid', 'failed', 'cancelled', 'refunded']
    : ['initialisation', 'processing', 'paid', 'failed', 'expired', 'reconciliation_required'],
    scanStatus: ['SCANNED', 'NOT_SCANNED', 'CANCELLED'] };

  const hasFilters = Object.values(activeFilters).some(Boolean);
  return <Stack spacing={5}>
    {pageHeader && <PageHeader title={pageHeader.title} actions={<>
      <Button variant="outlined" color="secondary" startIcon={<AdminIcon name="refresh" />} onClick={result.refresh}>Refresh</Button>
      {canExport && <Button variant="contained" loading={exporting} disabled={!result.data?.total}
        startIcon={<AdminIcon name="download" />} onClick={() => void exportRows()}>{pageHeader.exportLabel}</Button>}
    </>} />}
    {figures && <Grid container spacing={4}>
      {figures.map(([label, field]) => {
        const value = !result.data || !field ? undefined : field === 'total' ? result.data.total :
          result.data.total ? result.data.summary?.[field] ?? undefined : 0;
        return <Grid key={label} size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryCard title={label} value={value} description={value == null ? 'Unavailable' : 'Verified linked records'} />
        </Grid>;
      })}
    </Grid>}
    {filters && <Stack direction="row" sx={{ alignItems: 'center', gap: 3, flexWrap: 'wrap' }}>
      <Button variant="outlined" color="secondary" startIcon={<AdminIcon name="filter" />}
        onClick={() => setFilterDraft(activeFilters)}>Filters</Button>
      {!hasFilters && <Typography variant="caption" color="text.secondary">Showing all matching records</Typography>}
      {hasFilters && <>
        {activeKeys.filter((name) => activeFilters[name]).map((name) => <StatusBadge key={name}>
          {filterLabels[name]}{name === 'eventId' || name === 'zoneId' ? '' : ' · ' + activeFilters[name]}
        </StatusBadge>)}
        <Button color="secondary" size="small" onClick={() => change(Object.fromEntries(activeKeys.map((filter) => [filter, undefined])))}>Clear filters</Button>
      </>}
    </Stack>}
    {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
    {exportError && <Alert severity="error">{exportError}</Alert>}
    <DirectoryTable label={title} columns={[...columns.map((column) => column.label), ...(showActions ? ['Actions'] : [])]}
      loading={result.loading} error={result.error} empty={rows.length === 0} total={result.data?.total ?? -1}
      page={page - 1} pageSize={pageSize} onPage={(value) => change({ page: value + 1 }, false)} onRetry={result.refresh}
      onPageSize={(value) => change({ size: value })} numeric={numericColumns}
      toolbar={<Stack spacing={2} sx={{ mb: 3 }}>
        <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <TextField label={'Search ' + title.toLowerCase()} type="search" size="small" value={query.q}
            sx={{ flexBasis: { xs: '100%', sm: 270 }, mr: { sm: 'auto' } }}
            onChange={(event) => change({ q: event.target.value })} slotProps={{ htmlInput: { maxLength: 80 } }} />
          {path !== '/events' && path !== '/organizers' && <TextField select size="small" label="Sort" value={query.sort} sx={{ minWidth: 105 }}
            onChange={(event) => change({ sort: event.target.value })}>
            <MenuItem value="newest">Newest</MenuItem><MenuItem value="oldest">Oldest</MenuItem>
          </TextField>}
          <Button variant="outlined" color="secondary" startIcon={<AdminIcon name="refresh" />} onClick={result.refresh}>Refresh</Button>
          <SegmentedControl label="Directory view" value={cards ? 'cards' : 'table'} options={([['table', 'Table'], ['cards', 'Cards']] as const)}
            onChange={(view) => setCards(view === 'cards')} />
          {canExport && <Button variant="contained" color="secondary" loading={exporting} disabled={!result.data?.total} startIcon={<AdminIcon name="download" />} onClick={() => void exportRows()}>
            Export CSV
          </Button>}
        </Stack>
      </Stack>}
      cards={cards ? <Grid container spacing={3}>
        {!rows.length && !result.loading && !result.error && <Typography variant="body2">No matching records.</Typography>}
        {rows.map((row) => <Grid key={row.id} size={{ xs: 12, sm: 6, lg: 4 }}>
          <Paper variant="outlined" sx={{ p: 4, height: '100%', overflowWrap: 'anywhere' }}>
            <Typography component="h2" variant="subtitle1" sx={{ mb: 3 }}>{renderCell(columns[0], row)}</Typography>
            <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 2,
              borderTop: 1, borderColor: 'divider', pt: 3, pb: 2 }}>
              {columns.slice(1).map((column) => <Fragment key={column.label}>
                <Typography variant="caption" component="dt" color="text.secondary">{column.label}</Typography>
                <Typography variant="body2" component="dd" sx={{ m: 0, overflowWrap: 'anywhere' }}>{renderCell(column, row)}</Typography>
              </Fragment>)}
            </Box>
            {rowAction(row)}
          </Paper>
        </Grid>)}
      </Grid> : undefined}>
      {rows.map((row) => <TableRow key={row.id} hover>
        {columns.map((column) => <TableCell key={column.label} align={numericColumns.includes(column.label) ? 'right' : undefined}
          sx={column.label.endsWith('Date') ? { whiteSpace: 'nowrap' } : undefined}>{renderCell(column, row)}</TableCell>)}
        {showActions && <TableCell>{rowAction(row)}</TableCell>}
      </TableRow>)}
    </DirectoryTable>
    {drawer && visibleDetail && <RecordDrawer row={drawer} kind={visibleDetail} organizationId={query.organizationId} onClose={() => setDrawer(undefined)} />}
    {filterDraft && <RightDrawer title="Filters" onClose={() => setFilterDraft(undefined)}
      footer={<><Button onClick={() => setFilterDraft(undefined)}>Cancel</Button>
        <Button variant="contained" disabled={Boolean(filterDraft.from) !== Boolean(filterDraft.to) ||
          (Boolean(filterDraft.from && filterDraft.to) && String(filterDraft.from) > String(filterDraft.to))}
          onClick={() => { change(filterDraft); setFilterDraft(undefined); }}>Apply filters</Button></>}>
      {activeKeys.includes('eventId') && <RelationPicker label="Event" path="/events"
        organizationId={query.organizationId} id={filterDraft.eventId}
        onChange={(eventId) => setFilterDraft({ ...filterDraft, eventId, zoneId: undefined })} />}
      {activeKeys.includes('zoneId') && <RelationPicker key={fixed?.eventId ?? filterDraft.eventId ?? 'all'} label="Zone" path="/inventory"
        organizationId={query.organizationId} eventId={fixed?.eventId ?? filterDraft.eventId} id={filterDraft.zoneId}
        onChange={(zoneId) => setFilterDraft({ ...filterDraft, zoneId })} />}
      {activeKeys.filter((name) => name !== 'eventId' && name !== 'zoneId').map((name) => {
        const date = name === 'from' || name === 'to';
        const options = name in statuses ? statuses[name as keyof typeof statuses] : undefined;
        return <TextField key={name} label={filterLabels[name as FilterKey]} select={Boolean(options)} type={date ? 'date' : undefined}
          slotProps={date ? { inputLabel: { shrink: true } } : undefined} value={filterDraft[name] ?? ''}
          onChange={(event) => setFilterDraft({ ...filterDraft, [name]: event.target.value })}>
          {options && [<MenuItem key="" value="">All</MenuItem>, ...options.map((value) => <MenuItem key={value} value={value}>{value}</MenuItem>)]}
        </TextField>;
      })}
    </RightDrawer>}
  </Stack>;
}
