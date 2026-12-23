import { Alert, Box, Button, Grid, IconButton, LinearProgress, Link, MenuItem, Paper, Stack, TableCell, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import { useCallback, useState } from 'react';
import { Link as RouterLink, useOutletContext, useSearchParams } from 'react-router';
import { AdminIcon } from '../../components/admin/AdminIcon';
import { PageHeader } from '../../components/admin/PageHeader';
import { RightDrawer } from '../../components/admin/RightDrawer';
import { SegmentedControl } from '../../components/admin/SegmentedControl';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { SummaryCard } from '../../components/admin/SummaryCard';
import { WEBSITE_ROLES } from '../../constants/roles';
import { hasPermission } from '../../constants/permissions';
import type { AdminScope } from '../../layouts/AdminLayout';
import { useAuth } from '../auth/hooks/useAuth';
import { DirectoryTable } from '../management/components/DirectoryTable';
import { useManagementRequest } from '../management/hooks/useManagementRequest';
import { EVENT_STATUS, EVENT_STATUS_LABELS, REFUND_POLICY_LABELS, categoryOptions, eventImageUrl, getEvent,
  istDisplay, listEvents, organizationOptions, type Category, type EventRecord } from './api';
import { EventDrawer } from './EventDrawer';

type Drawer = { mode: 'create' } | { mode: 'view' | 'edit'; id: string };

function OpenEvent({ drawer, categories, platform, selected, onClose, onEdit, onSaved, canEdit }: {
  drawer: Drawer; categories: Category[]; platform: boolean; selected?: string;
  onClose: () => void; onEdit: () => void; onSaved: () => void; canEdit: boolean;
}) {
  const id = 'id' in drawer ? drawer.id : undefined;
  const loadRecord = useCallback((signal: AbortSignal) => id ? getEvent(id, signal) : Promise.resolve(undefined), [id]);
  const loadOrganizations = useCallback((signal: AbortSignal) => platform && !id ? organizationOptions(signal) : Promise.resolve([]), [id, platform]);
  const record = useManagementRequest(loadRecord);
  const organizations = useManagementRequest(loadOrganizations);
  const error = record.error ?? organizations.error;
  if (error || record.loading || organizations.loading) {
    return <RightDrawer title={drawer.mode === 'create' ? 'Create Event' : drawer.mode === 'view' ? 'View Event' : 'Edit Event'} onClose={onClose}>
      {error ? <Alert severity="error" action={<Button onClick={() => { record.refresh(); organizations.refresh(); }}>Retry</Button>}>{error}</Alert>
        : <LinearProgress />}
    </RightDrawer>;
  }
  return <EventDrawer key={drawer.mode} mode={drawer.mode} platform={platform} selected={selected} record={record.data}
    categories={categories} organizations={organizations.data ?? []} onClose={onClose} onEdit={onEdit} onSaved={onSaved} canEdit={canEdit} />;
}

export function EventsPage() {
  const { user } = useAuth();
  const { selected } = useOutletContext<AdminScope>();
  const platform = user?.role === WEBSITE_ROLES.SUPER_ADMIN;
  const canCreate = hasPermission(user, 'events.create') && !user?.delegated?.events;
  const canEdit = hasPermission(user, 'events.edit');
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(() => (params.get('q') ?? '').slice(0, 100));
  const [categoryId, setCategoryId] = useState(() => /^[a-f0-9]{24}$/i.test(params.get('category') ?? '') ? params.get('category') ?? '' : '');
  const [status, setStatus] = useState(() => Object.hasOwn(EVENT_STATUS_LABELS, params.get('status') ?? '') ? params.get('status') ?? '' : '');
  const [pagination, setPagination] = useState(() => {
    const value = Number(params.get('page'));
    return { scope: selected?.id ?? '', page: Number.isInteger(value) && value >= 0 && value < 100000 ? value : 0 };
  });
  const [pageSize, setPageSize] = useState(() => [10, 25, 50].includes(Number(params.get('size'))) ? Number(params.get('size')) : 10);
  const [localDrawer, setDrawer] = useState<Drawer>();
  const [view, setView] = useState<'table' | 'cards'>('table');
  const editId = params.get('edit');
  const drawer = localDrawer ?? (editId ? { mode: 'edit' as const, id: editId } : undefined);
  const close = () => {
    setDrawer(undefined);
    if (editId) {
      const next = new URLSearchParams(params);
      next.delete('edit');
      setParams(next, { replace: true });
    }
  };
  const organizationId = platform ? selected?.id : undefined;
  const scope = organizationId ?? '';
  const page = pagination.scope === scope ? pagination.page : 0;
  const setPage = (page: number) => setPagination({ scope, page });
  const load = useCallback((signal: AbortSignal) => listEvents({ q, categoryId, status, organizationId, page: page + 1, pageSize }, signal),
    [q, categoryId, status, organizationId, page, pageSize]);
  const result = useManagementRequest(load);
  const categories = useManagementRequest(categoryOptions);
  const rows = result.data?.items ?? [];
  const back = '/events?' + new URLSearchParams({ q, category: categoryId, status, page: String(page), size: String(pageSize) });
  const identity = (row: EventRecord) => {
    const image = eventImageUrl(row.mainImage);
    return <Stack direction="row" sx={{ gap: 3, alignItems: 'center', minWidth: 170 }}>
      {image ? <Box component="img" src={image} alt="" loading="lazy" sx={{ width: 40, height: 48, objectFit: 'cover', borderRadius: '6px' }} /> :
        <Box sx={{ width: 40, height: 48, borderRadius: '6px', display: 'grid', placeItems: 'center', bgcolor: 'workspace.subtle', flexShrink: 0 }}>
          <AdminIcon name="calendar" aria-hidden />
        </Box>}
      <Stack>
        <Link component={RouterLink} to={'/events/' + row.id} color="text.primary" underline="hover" sx={{ fontWeight: 600 }}
          state={{ workspaceBack: back }}>{row.name}</Link>
        {row.category && <Typography variant="caption" color="text.secondary">{row.category}</Typography>}
      </Stack>
    </Stack>;
  };
  const badge = (row: EventRecord) => row.status ? <StatusBadge tone={row.status === EVENT_STATUS.PUBLISHED ? 'positive' : 'neutral'}>
    {EVENT_STATUS_LABELS[row.status as keyof typeof EVENT_STATUS_LABELS] ?? row.status}
  </StatusBadge> : '—';
  const actions = (row: EventRecord) => <Stack direction="row">
    <Tooltip title="View"><IconButton aria-label={'View ' + row.name} onClick={() => setDrawer({ mode: 'view', id: row.id })}><AdminIcon name="eye" /></IconButton></Tooltip>
    {canEdit && <Tooltip title="Edit"><IconButton aria-label={'Edit ' + row.name} onClick={() => setDrawer({ mode: 'edit', id: row.id })}><AdminIcon name="edit" /></IconButton></Tooltip>}
  </Stack>;
  return <Stack spacing={5}>
    <PageHeader title="Events" description="Manage events, venues, and booking schedules."
      actions={canCreate && <Button variant="contained" startIcon={<AdminIcon name="plus" />} onClick={() => setDrawer({ mode: 'create' })}>Create Event</Button>} />
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 4 }}>
      {([['total', 'Total Events'], ['published', 'Published Events'], ['draft', 'Draft Events']] as const).map(([key, label]) =>
        <SummaryCard key={key} title={label} value={result.data?.summary[key]} description="Recorded events" />)}
    </Box>
    {categories.error && <Alert severity="error" action={<Button onClick={categories.refresh}>Retry</Button>}>{categories.error}</Alert>}
    <DirectoryTable label="Events" compact minWidth={platform ? 1040 : 930} numeric={['Capacity / Sold', 'Available', 'Sell-Through']}
      columns={['Event', ...(platform ? ['Organizer'] : []), 'Venue & Location', 'Schedule',
        'Status', 'Capacity / Sold', 'Available', 'Sell-Through', 'Refund Policy', 'Actions']} loading={result.loading} error={result.error}
      empty={!rows.length} total={result.data?.total ?? -1} page={page} pageSize={pageSize}
      onPage={setPage} onPageSize={(size) => { setPageSize(size); setPage(0); }} onRetry={result.refresh}
      toolbar={<Stack direction="row" sx={{ mb: 4, flexWrap: 'wrap', gap: 2 }}>
        <TextField label="Search events" size="small" value={q} slotProps={{ htmlInput: { maxLength: 100 } }}
          onChange={(event) => { setQ(event.target.value); setPage(0); }} sx={{ flexBasis: { xs: '100%', sm: 270 }, mr: { sm: 'auto' } }} />
        <TextField select label="Category" size="small" value={categoryId} onChange={(event) => { setCategoryId(event.target.value); setPage(0); }} sx={{ minWidth: 150 }}>
          <MenuItem value="">All Categories</MenuItem>
          {categories.data?.map((category) => <MenuItem key={category.id} value={category.id}>{category.name}</MenuItem>)}
        </TextField>
        <TextField select label="Status" size="small" value={status} onChange={(event) => { setStatus(event.target.value); setPage(0); }} sx={{ minWidth: 145 }}>
          <MenuItem value="">All Statuses</MenuItem>
          {Object.entries(EVENT_STATUS_LABELS).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
        </TextField>
        <SegmentedControl label="Event display" value={view} options={([['table', 'Table'], ['cards', 'Cards']] as const)} onChange={setView} />
      </Stack>}
      cards={view === 'cards' ? <Grid container spacing={4}>
        {!rows.length && !result.loading && !result.error && <Typography variant="body2">No matching records.</Typography>}
        {rows.map((row) => <Grid key={row.id} size={{ xs: 12, sm: 6, lg: 4 }}>
          <Stack component={Paper} variant="outlined" spacing={3} sx={{ p: 4, height: '100%' }}>
            {identity(row)}
            <Typography variant="caption" color="text.secondary">{[row.organization, row.venueName, row.city].filter(Boolean).join(' · ') || '—'}</Typography>
            <Typography variant="body2">{istDisplay(row.startsAt)} – {istDisplay(row.endsAt)}</Typography>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>{badge(row)}{actions(row)}</Stack>
          </Stack>
        </Grid>)}
      </Grid> : undefined}>
      {rows.map((row) => <TableRow key={row.id} hover>
          <TableCell>{identity(row)}</TableCell>
          {platform && <TableCell>{row.organization ?? '—'}</TableCell>}
          <TableCell>{row.venueName}<Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{row.city}</Typography></TableCell>
          <TableCell sx={{ whiteSpace: 'nowrap' }}>{istDisplay(row.startsAt)}<Typography variant="caption" sx={{ display: 'block' }} color="text.secondary">{istDisplay(row.endsAt)}</Typography></TableCell>
          <TableCell>{badge(row)}</TableCell>
          <TableCell align="right">{row.inventory ? row.inventory.capacity + ' / ' + row.inventory.sold : '—'}</TableCell>
          <TableCell align="right">{row.inventory?.available ?? '—'}</TableCell>
          <TableCell align="right">{row.inventory?.capacity ? (row.inventory.sold / row.inventory.capacity * 100).toFixed(1) + '%' : '—'}</TableCell>
          <TableCell>{row.refundPolicy ? REFUND_POLICY_LABELS[row.refundPolicy] : '—'}</TableCell>
          <TableCell>{actions(row)}</TableCell>
        </TableRow>)}
    </DirectoryTable>
    {drawer && (drawer.mode === 'view' || (drawer.mode === 'create' ? canCreate : canEdit)) && <OpenEvent drawer={drawer} platform={platform} selected={selected?.id} categories={categories.data ?? []} canEdit={canEdit}
      onClose={close} onEdit={() => { if (canEdit && 'id' in drawer) setDrawer({ mode: 'edit', id: drawer.id }); }}
      onSaved={() => { close(); result.refresh(); }} />}
  </Stack>;
}
