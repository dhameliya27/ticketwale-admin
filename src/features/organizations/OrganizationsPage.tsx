import { Alert, Avatar, Button, ButtonGroup, Chip, Collapse, Grid, IconButton, Menu, MenuItem, Paper,
  Stack, Switch, TableCell, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import { useCallback, useState } from 'react';
import { useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router';
import { AdminIcon } from '../../components/admin/AdminIcon';
import { PageHeader } from '../../components/admin/PageHeader';
import { SummaryCard } from '../../components/admin/SummaryCard';
import { WEBSITE_ROLES } from '../../constants/roles';
import type { AdminScope } from '../../layouts/AdminLayout';
import { usersPath } from '../../layouts/navigation';
import { downloadCsv } from '../../services/downloadCsv';
import { useAuth } from '../auth/hooks/useAuth';
import { DirectoryTable } from '../management/components/DirectoryTable';
import { useManagementError, useManagementRequest } from '../management/hooks/useManagementRequest';
import { listOrganizers, updateOrganizerStatus } from '../management/services/managementApi';
import { ORGANIZER_STATUS, STATUS_LABELS, type OrganizerRow, type OrganizerStatus } from '../management/types';
import { OrganizerDrawer, type OrganizerPanel } from './OrganizerDrawer';

const optionalColumns = ['Email', 'Mobile Number', 'Event Name'] as const;

function OrganizationName({ row }: { row: OrganizerRow }) {
  return (
    <Stack direction="row" sx={{ gap: 2, alignItems: 'center' }}>
      <Avatar variant="rounded" sx={{ width: 32, height: 32, bgcolor: 'workspace.subtle', color: 'text.primary', fontSize: 11 }}>
        {row.organizationName.split(/\s+/).slice(0, 2).map((name) => name[0]).join('').toUpperCase()}
      </Avatar>
      <Stack>
        <Typography variant="body2" component="strong" sx={{ fontWeight: 700 }}>{row.organizationName}</Typography>
        {row.organizationName !== row.name && <Typography variant="caption" color="text.secondary">{row.name}</Typography>}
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
  const getError = useManagementError();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<OrganizerStatus | ''>('');
  const [pageState, setPageState] = useState({ page: 0, organizationId: selected?.id });
  const [pageSize, setPageSize] = useState(10);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [cardView, setCardView] = useState(false);
  const [compact, setCompact] = useState(false);
  const [columnsMenu, setColumnsMenu] = useState<HTMLElement | null>(null);
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; error?: boolean }>();
  const organizationId = selected?.id;
  const page = pageState.organizationId === organizationId ? pageState.page : 0;
  const makeQuery = useCallback((page: number, size: number) => ({
    q: query, page, pageSize: size, organizationId, status: status || undefined,
  }), [query, organizationId, status]);
  const load = useCallback((signal: AbortSignal) => platform
    ? listOrganizers(makeQuery(page + 1, pageSize), signal) : Promise.resolve(null), [makeQuery, page, pageSize, platform]);
  const { data, error, loading, refresh } = useManagementRequest(load);
  const panel: OrganizerPanel | null = id ? { id, mode: platform && params.has('edit') ? 'edit' : 'view' }
    : platform && params.has('create') ? { mode: 'create' } : null;
  const goToPage = (next: number) => setPageState({ page: next, organizationId });
  const closeDrawer = () => navigate('/organizations', { replace: true });
  const openView = (id: string) => navigate('/organizations/' + id);
  const openEdit = (id: string) => navigate('/organizations/' + id + '?edit');
  const rows = data?.items ?? [];

  async function toggle(row: OrganizerRow) {
    setNotice(undefined);
    setPending(row.id);
    try {
      const saved = await updateOrganizerStatus(row.id,
        row.status === ORGANIZER_STATUS.ACTIVE ? ORGANIZER_STATUS.DISABLED : ORGANIZER_STATUS.ACTIVE);
      setNotice({ message: saved.name + ' is now ' + STATUS_LABELS[saved.status].toLowerCase() + '.' });
      if (status && rows.length === 1 && page > 0) goToPage(page - 1);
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
        ['Organization', 'Name', 'Email', 'Mobile Number', 'Event Name', 'Status'],
        ...items.map((item) => [item.organizationName, item.name, item.email, item.phone, item.eventName, STATUS_LABELS[item.status]]),
      ]);
    } catch (cause) {
      setNotice({ message: getError(cause), error: true });
    } finally {
      setExporting(false);
    }
  }

  const rowStatus = (row: OrganizerRow) => (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
      <Chip size="small" label={STATUS_LABELS[row.status]} sx={{ fontWeight: 650, bgcolor: row.status === ORGANIZER_STATUS.ACTIVE
        ? 'workspace.positiveSurface' : 'workspace.negativeSurface', color: row.status === ORGANIZER_STATUS.ACTIVE
        ? 'workspace.positiveText' : 'workspace.negativeText' }} />
      <Switch size="small" checked={row.status === ORGANIZER_STATUS.ACTIVE} disabled={Boolean(pending) || loading}
        onChange={() => void toggle(row)} slotProps={{ input: { 'aria-label': 'Active status for ' + row.name } }} />
    </Stack>
  );
  const actions = (row: OrganizerRow) => (
    <Stack direction="row" sx={{ gap: 2 }}>
      <Tooltip title="View organizer"><IconButton color="secondary" size="small" aria-label={'View ' + row.name} onClick={() => openView(row.id)}>
        <AdminIcon name="eye" />
      </IconButton></Tooltip>
      <Tooltip title="Edit organizer"><IconButton color="secondary" size="small" aria-label={'Edit ' + row.name} onClick={() => openEdit(row.id)}>
        <AdminIcon name="edit" />
      </IconButton></Tooltip>
    </Stack>
  );
  return (
    <Stack spacing={5}>
      <PageHeader stacked title="Organizations" description={platform ? 'Manage registered organizations and organizer account access.' : undefined}
        actions={platform ? <>
          <Button variant="outlined" color="secondary" startIcon={<AdminIcon name="refresh" />} onClick={refresh}>Refresh</Button>
          <Button variant="contained" color="secondary" startIcon={<AdminIcon name="download" />} loading={exporting} onClick={() => void exportRows()}>
            Export Organizations
          </Button>
          <Button variant="contained" startIcon={<AdminIcon name="plus" />} onClick={() => navigate('/organizations?create')}>Add Organizer</Button>
        </> : undefined} />
      {notice && <Alert severity={notice.error ? 'error' : 'success'}>{notice.message}</Alert>}
      {platform ? <>
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}><SummaryCard title="Total Organizers" value={data?.summary.total} description="Distinct registered organizers" /></Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}><SummaryCard title="Active Organizers" value={data?.summary.active} description="Active website organizer accounts" /></Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}><SummaryCard title="Organizers Without Events" description="Event data unavailable" /></Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}><SummaryCard title="Disabled Organizers" value={data?.summary.disabled} description="Website sign-in disabled" /></Grid>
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
            <TextField type="search" label="Search organizers" placeholder="Search organization name, contact, email…" size="small"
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
              <ButtonGroup color="secondary" size="small" aria-label="Organization display">
                <Button aria-pressed={!cardView} variant={cardView ? 'outlined' : 'contained'} onClick={() => setCardView(false)}>Table</Button>
                <Button aria-pressed={cardView} variant={cardView ? 'contained' : 'outlined'} onClick={() => setCardView(true)}>Cards</Button>
              </ButtonGroup>
              <Button variant="contained" color="secondary" size="small" loading={exporting}
                startIcon={<AdminIcon name="download" />} onClick={() => void exportRows()}>Export CSV</Button>
            </Stack>
          </Stack>}
          cards={cardView ? <Grid container spacing={3}>
            {!rows.length && !loading && !error && <Grid size={12}><Typography variant="body2">No matching records.</Typography></Grid>}
            {rows.map((row) => <Grid key={row.id} size={{ xs: 12, sm: 6, xl: 4 }}>
              <Stack component={Paper} variant="outlined" spacing={2} sx={{ p: 4, overflowWrap: 'anywhere' }}>
                <OrganizationName row={row} />
                <Typography variant="body2">{row.email}</Typography><Typography variant="body2">{row.phone}</Typography>
                <Typography variant="caption" color="text.secondary">{row.eventName ?? '—'}</Typography>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>{rowStatus(row)}{actions(row)}</Stack>
              </Stack>
            </Grid>)}
          </Grid> : undefined}>
          {rows.map((row) => <TableRow key={row.id} hover>
            <TableCell component="th" scope="row"><OrganizationName row={row} /></TableCell>
            {!hiddenColumns.includes('Email') && <TableCell sx={{ overflowWrap: 'anywhere' }}>{row.email}</TableCell>}
            {!hiddenColumns.includes('Mobile Number') && <TableCell>{row.phone}</TableCell>}
            {!hiddenColumns.includes('Event Name') && <TableCell>{row.eventName ?? '—'}</TableCell>}
            <TableCell>{rowStatus(row)}</TableCell><TableCell>{actions(row)}</TableCell>
          </TableRow>)}
        </DirectoryTable>
      </> : user?.role === WEBSITE_ROLES.ORGANIZER && (
        <Stack component={Paper} elevation={0} direction="row" sx={{ p: 5, justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
          <Typography sx={{ fontWeight: 650 }}>{user.organization.name}</Typography>
          <Button variant="outlined" color="secondary" onClick={() => openView(user.organization.id)}>View organization</Button>
        </Stack>
      )}
      <OrganizerDrawer panel={panel} platform={platform} onClose={closeDrawer} onEdit={openEdit} onSave={(item) => {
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
    </Stack>
  );
}
