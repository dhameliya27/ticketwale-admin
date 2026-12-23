import { Alert, Avatar, Button, Collapse, Grid, IconButton, Link, Menu, MenuItem, Paper,
  Stack, Switch, TableCell, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import { useCallback, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router';
import { AdminIcon } from '../../components/admin/AdminIcon';
import { PageHeader } from '../../components/admin/PageHeader';
import { SummaryCard } from '../../components/admin/SummaryCard';
import { WEBSITE_ROLES } from '../../constants/roles';
import type { AdminScope } from '../../layouts/AdminLayout';
import { usersPath } from '../../layouts/navigation';
import { downloadCsv } from '../../services/downloadCsv';
import { useAuth } from '../auth/hooks/useAuth';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { SegmentedControl } from '../../components/admin/SegmentedControl';
import { DirectoryTable } from '../management/components/DirectoryTable';
import { useManagementError, useManagementRequest } from '../management/hooks/useManagementRequest';
import { listOrganizers, updateOrganizerStatus } from '../management/services/managementApi';
import { ORGANIZER_STATUS, STATUS_LABELS, type OrganizerAccessStatus, type OrganizerRow, type OrganizerStatus } from '../management/types';
import { OrganizerDrawer, type OrganizerPanel } from './OrganizerDrawer';
import { OrganizerDeleteDrawer } from './OrganizerDeleteDrawer';
import { eventImageUrl } from '../events/api';

const optionalColumns = ['Contact Person', 'Contact Email', 'Contact Phone', 'Event Name'] as const;
const directoryFields = ['contact_person', 'contact_email', 'contact_phone', 'eventName'] as const;
const deliveryMessages = {
  sent: 'Activation email sent.',
  failed: 'Activation email could not be sent.',
  unconfigured: 'Activation email was unavailable.',
} as const;

function OrganizationName({ row, list }: { row: OrganizerRow; list: string }) {
  return (
    <Stack direction="row" sx={{ gap: 2, alignItems: 'center' }}>
      <Avatar variant="rounded" src={eventImageUrl(row.logo ?? null)} slotProps={{ img: { referrerPolicy: 'no-referrer' } }}
        sx={{ width: 32, height: 32, bgcolor: 'workspace.subtle', color: 'text.primary', fontSize: 11, '& img': { objectFit: 'contain' } }}>
        {row.organizationName.split(/\s+/).slice(0, 2).map((name) => name[0]).join('').toUpperCase()}
      </Avatar>
      <Stack>
        <Link component={RouterLink} to={'/organizations/' + row.id} state={{ workspaceBack: list }}
          variant="body2" color="text.primary" sx={{ fontWeight: 700 }}>{row.organizationName}</Link>
      </Stack>
    </Stack>
  );
}

export function OrganizationsPage() {
  const { user } = useAuth();
  const platform = user?.role === WEBSITE_ROLES.SUPER_ADMIN;
  const { selected, setSelected, refreshOrganizations } = useOutletContext<AdminScope>();
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const getError = useManagementError();
  const [query, setQuery] = useState(() => (params.get('q') ?? '').slice(0, 100));
  const [status, setStatus] = useState<OrganizerStatus | ''>(() => {
    const value = params.get('status');
    return value === ORGANIZER_STATUS.ACTIVE || value === ORGANIZER_STATUS.DISABLED || value === ORGANIZER_STATUS.PENDING_APPROVAL ? value : '';
  });
  const [pageState, setPageState] = useState(() => {
    const value = Number(params.get('page'));
    return { page: Number.isInteger(value) && value >= 0 && value < 100000 ? value : 0, organizationId: selected?.id };
  });
  const [pageSize, setPageSize] = useState(() => [10, 25, 50].includes(Number(params.get('size'))) ? Number(params.get('size')) : 10);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [cardView, setCardView] = useState(false);
  const [compact, setCompact] = useState(false);
  const [columnsMenu, setColumnsMenu] = useState<HTMLElement | null>(null);
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; error?: boolean; warning?: boolean } | undefined>(() =>
    location.state?.organizerDeleted === true ? { message: 'Organizer deleted.' } : undefined);
  const [deleteId, setDeleteId] = useState<string>();
  const [deletedId, setDeletedId] = useState<string>();
  const organizationId = selected?.id;
  const page = pageState.organizationId === organizationId ? pageState.page : 0;
  const makeQuery = useCallback((page: number, size: number) => ({
    q: query, page, pageSize: size, organizationId, status: status || undefined,
  }), [query, organizationId, status]);
  const load = useCallback((signal: AbortSignal) => platform
    ? listOrganizers(makeQuery(page + 1, pageSize), signal) : Promise.resolve(null), [makeQuery, page, pageSize, platform]);
  const { data, error, loading, refresh } = useManagementRequest(load);
  const editId = params.get('edit');
  const drawerId = id ?? editId ?? params.get('view');
  const panel: OrganizerPanel | null = drawerId ? { id: drawerId, mode: platform && params.has('edit') ? 'edit' : 'view' }
    : platform && params.has('create') ? { mode: 'create' } : null;
  const goToPage = (next: number) => setPageState({ page: next, organizationId });
  const listParams = new URLSearchParams({ q: query, status, page: String(page), size: String(pageSize) });
  const list = '/organizations?' + listParams;
  const closeDrawer = () => navigate(list, { replace: true });
  const openView = (id: string) => navigate(list + '&view=' + id);
  const openEdit = (id: string) => navigate(list + '&edit=' + id);
  const rows = data?.items.filter((row) => row.id !== deletedId) ?? [];
  const summary = loading && deletedId ? undefined : data?.summary;

  async function changeStatus(row: OrganizerRow, next: OrganizerAccessStatus) {
    setNotice(undefined);
    setPending(row.id);
    try {
      const saved = await updateOrganizerStatus(row.id, next);
      const delivery = saved.activationNotification;
      setNotice({
        message: saved.organizationName + ' is now ' + STATUS_LABELS[saved.status].toLowerCase() + '.' +
          (delivery ? ' ' + deliveryMessages[delivery] : ''),
        warning: Boolean(delivery && delivery !== 'sent'),
      });
      if (status && rows.length === 1 && page > 0) goToPage(page - 1);
      refreshOrganizations();
    } catch (cause) {
      setNotice({ message: getError(cause), error: true });
    } finally {
      setPending(null);
      refresh();
    }
  }

  async function exportRows() {
    setExporting(true);
    setNotice(undefined);
    try {
      const signal = new AbortController().signal;
      const first = await listOrganizers(makeQuery(1, 50), signal);
      const items = [...first.items];
      for (let page = 2; items.length < first.total && page <= Math.ceil(first.total / 50); page += 1) {
        items.push(...(await listOrganizers(makeQuery(page, 50), signal)).items);
      }
      downloadCsv('ticketwale-organizations.csv', [
        ['Organization', ...optionalColumns, 'Status'],
        ...items.map((item) => [item.organizationName, ...directoryFields.map((field) => item[field]), STATUS_LABELS[item.status]]),
      ]);
    } catch (cause) {
      setNotice({ message: getError(cause), error: true });
    } finally {
      setExporting(false);
    }
  }

  const rowStatus = (row: OrganizerRow) => (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
      <StatusBadge tone={row.status === ORGANIZER_STATUS.ACTIVE ? 'positive' : row.status === ORGANIZER_STATUS.DISABLED ? 'negative' : 'neutral'}>
        {STATUS_LABELS[row.status]}
      </StatusBadge>
      {row.status === ORGANIZER_STATUS.PENDING_APPROVAL ?
        <Button size="small" color="secondary" onClick={() => openView(row.id)}>Review</Button> :
        <Switch size="small" checked={row.status === ORGANIZER_STATUS.ACTIVE} disabled={Boolean(pending) || loading}
          onChange={(event) => void changeStatus(row, event.target.checked ? ORGANIZER_STATUS.ACTIVE : ORGANIZER_STATUS.DISABLED)}
          slotProps={{ input: { 'aria-label': 'Active status for ' + row.organizationName } }} />}
    </Stack>
  );
  const actions = (row: OrganizerRow) => (
    <Stack direction="row" sx={{ gap: 2 }}>
      <Tooltip title="View organizer"><IconButton color="secondary" size="small" aria-label={'View ' + row.organizationName} onClick={() => openView(row.id)}>
        <AdminIcon name="eye" />
      </IconButton></Tooltip>
      <Tooltip title="Edit organizer"><IconButton color="secondary" size="small" aria-label={'Edit ' + row.organizationName} onClick={() => openEdit(row.id)}>
        <AdminIcon name="edit" />
      </IconButton></Tooltip>
      <Tooltip title="Delete organizer"><IconButton color="error" size="small" aria-label={'Delete ' + row.organizationName}
        onClick={() => setDeleteId(row.id)}><AdminIcon name="delete" /></IconButton></Tooltip>
    </Stack>
  );
  return (
    <Stack spacing={5}>
      <PageHeader title="Organizations" description={platform ? 'Manage registered organizations and organizer account access.' : undefined}
        actions={platform ? <>
          <Button variant="outlined" color="secondary" startIcon={<AdminIcon name="refresh" />} onClick={refresh}>Refresh</Button>
          <Button variant="contained" color="secondary" startIcon={<AdminIcon name="download" />} loading={exporting} onClick={() => void exportRows()}>
            Export Organizations
          </Button>
          <Button variant="contained" startIcon={<AdminIcon name="plus" />} onClick={() => navigate('/organizations?create')}>Add Organizer</Button>
        </> : undefined} />
      {notice && <Alert severity={notice.error ? 'error' : notice.warning ? 'warning' : 'success'}>{notice.message}</Alert>}
      {platform ? <>
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}><SummaryCard title="Total Organizers" value={summary?.total} description="Distinct registered organizers" /></Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}><SummaryCard title="Active Organizers" value={summary?.active} description="Active website organizer accounts" /></Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}><SummaryCard title="Pending Approval" value={summary ? summary.pendingApproval ?? 0 : undefined} description="Verified registrations awaiting review" /></Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}><SummaryCard title="Disabled Organizers" value={summary?.disabled} description="Website sign-in disabled" /></Grid>
        </Grid>
        <Stack spacing={2}>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 3 }}>
            <Button variant="outlined" color="secondary" startIcon={<AdminIcon name="filter" />} aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen(!filtersOpen)} sx={{ bgcolor: 'background.paper', borderColor: 'divider' }}>Filters</Button>
            <Typography variant="caption" color="text.secondary">
              {status ? STATUS_LABELS[status] + ' organizers' : 'Showing all matching records'}
            </Typography>
            {status && <Button size="small" color="secondary" onClick={() => { setStatus(''); goToPage(0); }}>Clear filter</Button>}
          </Stack>
          <Collapse in={filtersOpen}>
            <TextField select label="Account status" size="small" value={status} onChange={(event) => {
              setStatus(event.target.value as OrganizerStatus | ''); goToPage(0);
            }} sx={{ minWidth: 180, mt: 1 }} slotProps={{ select: { native: true } }}>
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </TextField>
          </Collapse>
        </Stack>
        <DirectoryTable label="Organizers" columns={['Organization', ...optionalColumns.filter((name) => !hiddenColumns.includes(name)), 'Status', 'Actions']}
          loading={loading} error={error} empty={!rows.length} total={data?.total ?? -1} compact={compact}
          page={page} pageSize={pageSize} onPage={goToPage} onPageSize={(size) => { setPageSize(size); goToPage(0); }} onRetry={refresh}
          toolbar={<Stack direction="row" sx={{ gap: 2, alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap' }}>
            <TextField type="search" label="Search organizers" placeholder="Search organization, contact, email, or phone…" size="small"
              value={query} onChange={(event) => { setQuery(event.target.value); goToPage(0); }} sx={{ minWidth: { xs: '100%', sm: 300 } }}
              slotProps={{ htmlInput: { maxLength: 100 } }} />
            <Stack direction="row" sx={{ gap: 2, flexWrap: 'wrap' }}>
              <Button variant="outlined" color="secondary" size="small" onClick={refresh} startIcon={<AdminIcon name="refresh" />}>Refresh</Button>
              {!cardView && <>
                <Button variant="outlined" color="secondary" size="small" onClick={() => setCompact(!compact)}>
                  Density: {compact ? 'Compact' : 'Standard'}
                </Button>
                <Button variant="outlined" color="secondary" size="small" onClick={(event) => setColumnsMenu(event.currentTarget)}>Columns</Button>
                <Menu anchorEl={columnsMenu} open={Boolean(columnsMenu)} onClose={() => setColumnsMenu(null)}>
                  {optionalColumns.map((name) => <MenuItem key={name} role="menuitemcheckbox" aria-checked={!hiddenColumns.includes(name)}
                    onClick={() => setHiddenColumns((previous) => previous.includes(name) ? previous.filter((column) => column !== name) : [...previous, name])}>
                    {hiddenColumns.includes(name) ? 'Show ' : 'Hide '}{name}
                  </MenuItem>)}
                </Menu>
              </>}
              <SegmentedControl label="Organization display" value={cardView ? 'cards' : 'table'}
                options={([['table', 'Table'], ['cards', 'Cards']] as const)} onChange={(view) => setCardView(view === 'cards')} />
              <Button variant="contained" color="secondary" size="small" loading={exporting}
                startIcon={<AdminIcon name="download" />} onClick={() => void exportRows()}>Export CSV</Button>
            </Stack>
          </Stack>}
          cards={cardView ? <Grid container spacing={3}>
            {!rows.length && !loading && !error && <Grid size={12}><Typography variant="body2">No matching records.</Typography></Grid>}
            {rows.map((row) => <Grid key={row.id} size={{ xs: 12, sm: 6, xl: 4 }}>
              <Stack component={Paper} variant="outlined" spacing={2} sx={{ p: 4, overflowWrap: 'anywhere' }}>
                <OrganizationName row={row} list={list} />
                <Typography variant="body2">{row.contact_person}</Typography>
                <Typography variant="body2">{row.contact_email}</Typography><Typography variant="body2">{row.contact_phone}</Typography>
                <Typography variant="caption" color="text.secondary">{row.eventName ?? '—'}</Typography>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>{rowStatus(row)}{actions(row)}</Stack>
              </Stack>
            </Grid>)}
          </Grid> : undefined}>
          {rows.map((row) => <TableRow key={row.id} hover>
            <TableCell component="th" scope="row"><OrganizationName row={row} list={list} /></TableCell>
            {optionalColumns.map((column, index) => !hiddenColumns.includes(column) &&
              <TableCell key={column} sx={{ overflowWrap: 'anywhere' }}>{row[directoryFields[index]] ?? '—'}</TableCell>)}
            <TableCell>{rowStatus(row)}</TableCell><TableCell>{actions(row)}</TableCell>
          </TableRow>)}
        </DirectoryTable>
      </> : user?.role === WEBSITE_ROLES.ORGANIZER && user.organization && (
        <Stack component={Paper} elevation={0} direction="row" sx={{ p: 5, justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
          <Link component={RouterLink} to={'/organizations/' + user.organization.id} color="text.primary" sx={{ fontWeight: 650 }}>{user.organization.name}</Link>
          <Button variant="outlined" color="secondary" onClick={() => user.organization && openView(user.organization.id)}>View organization</Button>
        </Stack>
      )}
      <OrganizerDrawer panel={panel} platform={platform} onClose={closeDrawer} onEdit={openEdit} statusPending={Boolean(pending) || loading}
        onStatusChange={(row, next) => { closeDrawer(); void changeStatus(row, next); }} onDelete={(organizerId) => {
        closeDrawer();
        setDeleteId(organizerId);
      }} onSave={(item) => {
        setNotice({ message: panel?.mode === 'create' ? 'Organizer created.' : 'Organizer updated.' });
        if (selected?.id === item.id) setSelected({ id: item.id, name: item.organizationName });
        if (panel?.mode === 'create') { setQuery(''); setStatus(''); setSelected(null); }
        goToPage(0);
        refreshOrganizations();
        refresh();
        closeDrawer();
      }} onViewUsers={(item) => {
        if (platform) setSelected({ id: item.id, name: item.organizationName });
        navigate(usersPath);
      }} />
      {platform && deleteId && <OrganizerDeleteDrawer key={deleteId} id={deleteId} onClose={() => setDeleteId(undefined)} onDeleted={() => {
        if (selected?.id === deleteId) setSelected(null);
        setDeletedId(deleteId);
        setDeleteId(undefined);
        setNotice({ message: 'Organizer deleted.' });
        goToPage(0);
        refreshOrganizations();
        refresh();
      }} />}
    </Stack>
  );
}
