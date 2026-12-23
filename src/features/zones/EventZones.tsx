import { Alert, Button, IconButton, LinearProgress, Snackbar, Stack, TableCell, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import { useCallback, useState, type FormEvent } from 'react';
import { useAuth } from '../auth/hooks/useAuth';
import { hasPermission } from '../../constants/permissions';
import { AdminIcon } from '../../components/admin/AdminIcon';
import { RightDrawer } from '../../components/admin/RightDrawer';
import { StatusBadge } from '../../components/admin/StatusBadge';
import type { EventRecord } from '../events/api';
import { DirectoryTable } from '../management/components/DirectoryTable';
import { useManagementError, useManagementRequest } from '../management/hooks/useManagementRequest';
import { RecordFields } from '../workspace/ReadDirectory';
import { deleteZone, getZone, listZones, previewZone, zoneStatuses, type ZoneStatus } from './api';
import { ZoneForm } from './ZoneForm';

type Drawer = { mode: 'create' } | { mode: 'view' | 'edit' | 'delete'; id: string };

function DeleteZoneDrawer({ event, id, onClose, onEdit, onSaved }: {
  event: EventRecord; id: string; onClose: () => void; onEdit: () => void; onSaved: (message: string) => void;
}) {
  const organizationId = event.organizationId ?? '';
  const load = useCallback((signal: AbortSignal) => previewZone(event.id, id, organizationId, signal), [event.id, id, organizationId]);
  const result = useManagementRequest(load);
  const preview = result.data;
  const getError = useManagementError();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!preview?.canDelete || result.loading || busy) return;
    setBusy(true);
    setError('');
    try {
      await deleteZone(event.id, id, organizationId, password);
      onSaved('Zone deleted.');
    } catch (cause) {
      setError(getError(cause));
      result.refresh();
    } finally {
      setBusy(false);
      setPassword('');
    }
  }
  return <RightDrawer title="Delete Zone" onClose={onClose} busy={busy} footer={<>
    <Button onClick={onClose} disabled={busy}>Cancel</Button>
    {preview?.canDelete && <Button type="submit" form="delete-zone-form" color="error" variant="contained"
      disabled={busy || result.loading || !password}>Confirm Delete</Button>}
    {preview && !preview.canDelete && <Button variant="contained" onClick={onEdit}>Edit Zone</Button>}
  </>}>
    {(result.loading || busy) && <LinearProgress />}
    {result.error && <Alert severity="error" action={<Button onClick={result.refresh}>Retry</Button>}>{result.error}</Alert>}
    {error && <Alert severity="error">{error}</Alert>}
    {preview && <Stack component="form" id="delete-zone-form" onSubmit={submit} spacing={3}>
      <Alert severity={preview.canDelete ? 'warning' : 'info'}>{preview.canDelete ?
        'Deleting an unused Zone removes its ticket options and updates Event capacity.' :
        'Only unpublished, unused website drafts can be deleted. Set this Zone to Inactive to stop new sales.'}</Alert>
      <RecordFields boxed entries={[
        ['Zone', preview.zoneName], ['Event', preview.eventName], ['Ticket Categories', preview.categoryCount],
        ['Capacity', preview.totalCapacity], ['Available', preview.availableSeats], ['Sold', preview.soldSeats], ['Held', preview.holdQuantity],
        ['Bookings', preview.related.bookings], ['Issued Tickets', preview.related.tickets],
        ['Complimentary Allocations', preview.related.quotas], ['Allocation History', preview.related.quotaHistory],
      ]} />
      {preview.canDelete && <TextField label="Current Password" type="password" autoComplete="current-password" required
        disabled={busy || result.loading} value={password} onChange={e => setPassword(e.target.value)} />}
    </Stack>}
  </RightDrawer>;
}

function OpenZone({ drawer, event, onClose, onEdit, onSaved }: {
  drawer: Exclude<Drawer, { mode: 'create' }> | { mode: 'create' };
  event: EventRecord; onClose: () => void; onEdit: () => void; onSaved: (message: string) => void;
}) {
  const id = 'id' in drawer ? drawer.id : undefined;
  const organizationId = event.organizationId ?? '';
  const load = useCallback((signal: AbortSignal) => id && drawer.mode !== 'delete'
    ? getZone(event.id, id, organizationId, signal) : Promise.resolve(undefined), [event.id, id, organizationId, drawer.mode]);
  const result = useManagementRequest(load);
  if (drawer.mode === 'delete') return <DeleteZoneDrawer event={event} id={drawer.id} onClose={onClose} onEdit={onEdit} onSaved={onSaved} />;
  if (id && (result.loading || result.error)) return <RightDrawer title="Zone Details" onClose={onClose}>
    {result.error ? <Alert severity="error" action={<Button onClick={result.refresh}>Retry</Button>}>{result.error}</Alert> : <LinearProgress />}
  </RightDrawer>;
  return <ZoneForm key={drawer.mode + (id ?? '')} mode={drawer.mode} event={event} zone={result.data}
    onClose={onClose} onEdit={onEdit} onSaved={onSaved} />;
}

const columns = ['Zone', 'Status', 'Capacity', 'Sold', 'Held', 'Available', 'Actions'];
const numeric = ['Capacity', 'Sold', 'Held', 'Available'];

export function EventZones({ event, onChanged }: { event: EventRecord; onChanged: () => void }) {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [drawer, setDrawer] = useState<Drawer>();
  const [notice, setNotice] = useState('');
  const eventId = event.id;
  const organizationId = event.organizationId;
  const load = useCallback((signal: AbortSignal) => listZones(eventId, { q, page: page + 1, pageSize, organizationId }, signal),
    [eventId, organizationId, q, page, pageSize]);
  const result = useManagementRequest(load);
  const rows = result.data?.items ?? [];
  const summary = result.data?.summary;
  return <Stack spacing={3}>
    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2, justifyContent: 'space-between', alignItems: 'center' }}>
      <Typography component="h2" variant="subtitle1">Event Zones</Typography>
      {hasPermission(user, 'zones.create') && <Button variant="contained" startIcon={<AdminIcon name="plus" />} onClick={() => setDrawer({ mode: 'create' })}>Add Zone</Button>}
    </Stack>
    {summary && <RecordFields boxed entries={[['Capacity', summary.capacity], ['Sold', summary.sold], ['Held', summary.held],
      ['Available', summary.available]]} />}
    <DirectoryTable label="Event zones" columns={columns} numeric={numeric} loading={result.loading} error={result.error} empty={!rows.length}
      total={result.data?.total ?? -1} page={page} pageSize={pageSize} onPage={setPage} onRetry={result.refresh}
      onPageSize={size => { setPageSize(size); setPage(0); }}
      toolbar={<TextField label="Search zones" size="small" value={q} sx={{ mb: 3 }} slotProps={{ htmlInput: { maxLength: 100 } }}
        onChange={e => { setQ(e.target.value); setPage(0); }} />}>
      {rows.map(zone => {
        const status = zone.status?.toUpperCase() as ZoneStatus | undefined;
        return <TableRow hover key={zone.id}>
          <TableCell sx={{ fontWeight: 650 }}>{zone.name}</TableCell>
          <TableCell><StatusBadge tone={status === 'ACTIVE' ? 'positive' : 'neutral'}>{status ? zoneStatuses[status] ?? zone.status : '—'}</StatusBadge></TableCell>
          {[zone.capacity, zone.sold, zone.held, zone.available].map((value, i) => <TableCell key={i} align="right">{value ?? '—'}</TableCell>)}
          <TableCell><Stack direction="row">
            {([['view', 'eye', 'View'], ['edit', 'edit', 'Edit'], ['delete', 'delete', 'Delete']] as const)
              .filter(([mode]) => hasPermission(user, 'zones.' + mode)).map(([mode, icon, label]) =>
              <Tooltip key={mode} title={label}><IconButton aria-label={label + ' ' + zone.name} onClick={() => setDrawer({ mode, id: zone.id })}>
                <AdminIcon name={icon} />
              </IconButton></Tooltip>)}
          </Stack></TableCell>
        </TableRow>;
      })}
    </DirectoryTable>
    {drawer && <OpenZone drawer={drawer} event={event} onClose={() => setDrawer(undefined)}
      onEdit={() => { if (hasPermission(user, 'zones.edit') && 'id' in drawer) setDrawer({ mode: 'edit', id: drawer.id }); }}
      onSaved={message => { setDrawer(undefined); setPage(0); result.refresh(); onChanged(); setNotice(message); }} />}
    <Snackbar open={Boolean(notice)} autoHideDuration={4000} onClose={() => setNotice('')}>
      <Alert severity="success" onClose={() => setNotice('')}>{notice}</Alert>
    </Snackbar>
  </Stack>;
}
