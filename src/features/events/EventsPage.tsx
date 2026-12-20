import { Alert, Box, Button, Chip, IconButton, LinearProgress, MenuItem, Paper, Stack, TableCell, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import { useCallback, useState } from 'react';
import { useOutletContext } from 'react-router';
import { AdminIcon } from '../../components/admin/AdminIcon';
import { PageHeader } from '../../components/admin/PageHeader';
import { RightDrawer } from '../../components/admin/RightDrawer';
import { WEBSITE_ROLES } from '../../constants/roles';
import type { AdminScope } from '../../layouts/AdminLayout';
import { useAuth } from '../auth/hooks/useAuth';
import { DirectoryTable } from '../management/components/DirectoryTable';
import { useManagementRequest } from '../management/hooks/useManagementRequest';
import { EVENT_STATUS, EVENT_STATUS_LABELS, REFUND_POLICY_LABELS, categoryOptions, eventImageUrl, getEvent,
  istDisplay, listEvents, organizationOptions, type Category } from './api';
import { EventDrawer } from './EventDrawer';

type Drawer = { mode: 'create' } | { mode: 'view' | 'edit'; id: string };

function OpenEvent({ drawer, categories, platform, selected, onClose, onEdit, onSaved }: {
  drawer: Drawer; categories: Category[]; platform: boolean; selected?: string;
  onClose: () => void; onEdit: () => void; onSaved: () => void;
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
    categories={categories} organizations={organizations.data ?? []} onClose={onClose} onEdit={onEdit} onSaved={onSaved} />;
}

export function EventsPage() {
  const { user } = useAuth();
  const { selected } = useOutletContext<AdminScope>();
  const platform = user?.role === WEBSITE_ROLES.SUPER_ADMIN;
  const [q, setQ] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState('');
  const [pagination, setPagination] = useState({ scope: '', page: 0 });
  const [pageSize, setPageSize] = useState(10);
  const [drawer, setDrawer] = useState<Drawer>();
  const organizationId = platform ? selected?.id : undefined;
  const scope = organizationId ?? '';
  const page = pagination.scope === scope ? pagination.page : 0;
  const setPage = (page: number) => setPagination({ scope, page });
  const load = useCallback((signal: AbortSignal) => listEvents({ q, categoryId, status, organizationId, page: page + 1, pageSize }, signal),
    [q, categoryId, status, organizationId, page, pageSize]);
  const result = useManagementRequest(load);
  const categories = useManagementRequest(categoryOptions);
  const rows = result.data?.items ?? [];
  return <Stack spacing={5}>
    <PageHeader title="Events" description="Manage events, venues, and booking schedules."
      actions={<Button variant="contained" startIcon={<AdminIcon name="plus" />} onClick={() => setDrawer({ mode: 'create' })}>Create Event</Button>} />
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 3 }}>
      {([['total', 'Total Events'], ['published', 'Published Events'], ['draft', 'Draft Events']] as const).map(([key, label]) =>
        <Paper variant="outlined" key={key} sx={{ p: 4 }}>
          <Typography variant="body2" color="text.secondary">{label}</Typography>
          <Typography variant="h5" sx={{ fontWeight: 650 }}>{result.data?.summary[key].toLocaleString('en-IN') ?? '—'}</Typography>
        </Paper>)}
    </Box>
    {categories.error && <Alert severity="error" action={<Button onClick={categories.refresh}>Retry</Button>}>{categories.error}</Alert>}
    <DirectoryTable label="Events" compact minWidth={platform ? 1040 : 930}
      columns={['Event Image', 'Event Name', 'Category', ...(platform ? ['Organization'] : []), 'Venue',
      'Event Start Date', 'Event End Date', 'Status', 'Refund Policy', 'Actions']} loading={result.loading} error={result.error}
      empty={!rows.length} total={result.data?.total ?? -1} page={page} pageSize={pageSize}
      onPage={setPage} onPageSize={(size) => { setPageSize(size); setPage(0); }} onRetry={result.refresh}
      toolbar={<Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 4 }}>
        <TextField label="Search events" size="small" value={q} slotProps={{ htmlInput: { maxLength: 100 } }}
          onChange={(event) => { setQ(event.target.value); setPage(0); }} sx={{ flex: 1 }} />
        <TextField select label="Category" size="small" value={categoryId} onChange={(event) => { setCategoryId(event.target.value); setPage(0); }} sx={{ minWidth: 150 }}>
          <MenuItem value="">All Categories</MenuItem>
          {categories.data?.map((category) => <MenuItem key={category.id} value={category.id}>{category.name}</MenuItem>)}
        </TextField>
        <TextField select label="Status" size="small" value={status} onChange={(event) => { setStatus(event.target.value); setPage(0); }} sx={{ minWidth: 145 }}>
          <MenuItem value="">All Statuses</MenuItem>
          {Object.entries(EVENT_STATUS_LABELS).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
        </TextField>
      </Stack>}>
      {rows.map((row) => {
        const image = eventImageUrl(row.mainImage);
        return <TableRow key={row.id} hover>
          <TableCell>{image ? <Box component="img" src={image} alt="" loading="lazy" sx={{ width: 42, height: 52, objectFit: 'cover', borderRadius: 1 }} /> : '—'}</TableCell>
          <TableCell sx={{ fontWeight: 650 }}>{row.name}</TableCell><TableCell>{row.category ?? '—'}</TableCell>
          {platform && <TableCell>{row.organization ?? '—'}</TableCell>}
          <TableCell>{row.venueName}<Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{row.city}</Typography></TableCell>
          <TableCell>{istDisplay(row.startsAt)}</TableCell><TableCell>{istDisplay(row.endsAt)}</TableCell>
          <TableCell>{row.status ? <Chip size="small" color={row.status === EVENT_STATUS.PUBLISHED ? 'success' : 'default'}
            label={EVENT_STATUS_LABELS[row.status as keyof typeof EVENT_STATUS_LABELS] ?? row.status} /> : '—'}</TableCell>
          <TableCell>{row.refundPolicy ? REFUND_POLICY_LABELS[row.refundPolicy] : '—'}</TableCell>
          <TableCell><Stack direction="row">
            <Tooltip title="View"><IconButton aria-label={'View ' + row.name} onClick={() => setDrawer({ mode: 'view', id: row.id })}><AdminIcon name="eye" /></IconButton></Tooltip>
            <Tooltip title="Edit"><IconButton aria-label={'Edit ' + row.name} onClick={() => setDrawer({ mode: 'edit', id: row.id })}><AdminIcon name="edit" /></IconButton></Tooltip>
          </Stack></TableCell>
        </TableRow>;
      })}
    </DirectoryTable>
    {drawer && <OpenEvent drawer={drawer} platform={platform} selected={selected?.id} categories={categories.data ?? []}
      onClose={() => setDrawer(undefined)} onEdit={() => { if ('id' in drawer) setDrawer({ mode: 'edit', id: drawer.id }); }}
      onSaved={() => { setDrawer(undefined); result.refresh(); }} />}
  </Stack>;
}
