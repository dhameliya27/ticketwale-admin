import { Alert, Button, MenuItem, Stack, TableCell, TableRow, TextField, Typography } from '@mui/material';
import { useCallback, useState, type FormEvent } from 'react';
import { useOutletContext } from 'react-router';
import { PageHeader } from '../../components/admin/PageHeader';
import { RightDrawer } from '../../components/admin/RightDrawer';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { websiteApiPath } from '../../config/api';
import { hasPermission } from '../../constants/permissions';
import type { AdminScope } from '../../layouts/AdminLayout';
import { request } from '../../services/apiClient';
import { useAuth } from '../auth/hooks/useAuth';
import { DirectoryTable } from '../management/components/DirectoryTable';
import { useManagementRequest } from '../management/hooks/useManagementRequest';
import { getWorkspace, type Page } from './api';
import { localDate, RecordFields } from './ReadDirectory';

type Record = {
  id: string; subject: string; organizationId: string; eventId?: string; status: string; createdAt: string;
  priority?: string; message?: string; resolution?: string; assigneeId?: string; buyerId?: string;
  acceptedAt?: string; recipient?: { name: string; email: string } | null;
  notes?: { author: string; text: string; createdAt: string }[];
};
const supportStatuses = ['open', 'pending', 'resolved'];
const notificationStatuses = ['draft', 'sending', 'accepted', 'failed'];
const message = (error: unknown) => error instanceof Error ? error.message : 'The request could not be completed.';

export function InboxPage({ notifications = false }: { notifications?: boolean }) {
  const { user } = useAuth();
  const { selected } = useOutletContext<AdminScope>();
  const organizationId = selected?.id ?? user?.organization?.id;
  const events = user?.delegated?.events;
  const [event, setEvent] = useState(events?.[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [drawer, setDrawer] = useState<Record | 'create'>();
  const [notice, setNotice] = useState('');
  const namespace = notifications ? 'notifications' : 'support';
  const title = notifications ? 'Notifications' : 'Support & Chats';
  const load = useCallback((signal: AbortSignal) => getWorkspace<{ items: Record[]; total: number }>('/' + namespace,
    { organizationId, eventId: event, q: search, status, page: page + 1, pageSize: size }, signal),
  [namespace, organizationId, event, search, status, page, size]);
  const list = useManagementRequest(load);
  return <Stack spacing={4}>
    <PageHeader title={title} actions={hasPermission(user, namespace + '.create') &&
      <Button variant="contained" disabled={!organizationId} onClick={() => setDrawer('create')}>
        {notifications ? 'Create Notification' : 'Open Support Case'}
      </Button>} />
    {!organizationId && <Alert severity="info">Select an organization to create a record.</Alert>}
    {notice && <Alert severity="success" onClose={() => setNotice('')}>{notice}</Alert>}
    <DirectoryTable label={title} columns={['Subject', notifications ? 'Channel' : 'Priority', 'Status', 'Created', 'Actions']}
      loading={list.loading} error={list.error} empty={!list.data?.items.length} total={list.data?.total ?? 0}
      page={page} pageSize={size} onPage={setPage} onPageSize={value => { setSize(value); setPage(0); }} onRetry={list.refresh}
      toolbar={<Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2, mb: 3 }}>
        <TextField label="Search subject" size="small" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} />
        <TextField select label="Status" size="small" value={status} sx={{ minWidth: 140 }}
          onChange={e => { setStatus(e.target.value); setPage(0); }}>
          <MenuItem value="">All statuses</MenuItem>
          {(notifications ? notificationStatuses : supportStatuses).map(value => <MenuItem key={value} value={value}>{value}</MenuItem>)}
        </TextField>
        {events?.length ? <TextField select label="Event" size="small" value={event} onChange={e => { setEvent(e.target.value); setPage(0); }}>
          {events.map(item => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}</TextField> : null}
      </Stack>}>
      {list.data?.items.map(row => <TableRow key={row.id}>
        <TableCell>{row.subject}</TableCell><TableCell>{notifications ? 'Email' : row.priority}</TableCell>
        <TableCell><StatusBadge tone={['resolved', 'accepted'].includes(row.status) ? 'positive' : 'neutral'}>{row.status}</StatusBadge></TableCell>
        <TableCell>{localDate(row.createdAt)}</TableCell><TableCell><Button onClick={() => setDrawer(row)}>View</Button></TableCell>
      </TableRow>)}
    </DirectoryTable>
    {drawer && <InboxDrawer key={drawer === 'create' ? 'new' : drawer.id} namespace={namespace} notifications={notifications}
      row={drawer === 'create' ? undefined : drawer} organizationId={organizationId} defaultEvent={event}
      close={() => setDrawer(undefined)} saved={text => { setNotice(text); list.refresh(); }} />}
  </Stack>;
}

function InboxDrawer({ namespace, notifications, row, organizationId, defaultEvent, close, saved }: {
  namespace: string; notifications: boolean; row?: Record; organizationId?: string; defaultEvent: string;
  close: () => void; saved: (text: string) => void;
}) {
  const { user } = useAuth();
  const editable = hasPermission(user, 'support.edit');
  const [current, setCurrent] = useState(row);
  const [subject, setSubject] = useState('');
  const [event, setEvent] = useState(defaultEvent);
  const [buyer, setBuyer] = useState('');
  const [text, setText] = useState('');
  const [priority, setPriority] = useState(row?.priority ?? 'normal');
  const [status, setStatus] = useState(row?.status ?? 'open');
  const [resolution, setResolution] = useState('');
  const [assigneeId, setAssignee] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const query = new URLSearchParams();
  const recordId = current?.id;
  if (current?.eventId) query.set('eventId', current.eventId);
  if (current?.organizationId) query.set('organizationId', current.organizationId);
  const params = query.toString();
  const load = useCallback((signal: AbortSignal) => recordId
    ? getWorkspace<Record>('/' + namespace + '/' + recordId, Object.fromEntries(new URLSearchParams(params)), signal)
    : Promise.resolve(undefined), [namespace, recordId, params]);
  const result = useManagementRequest(load);
  const record = result.data ?? current;

  const lookup = useCallback((signal: AbortSignal) => !recordId && organizationId && hasPermission(user, 'events.view')
    ? getWorkspace<Page>('/events', { organizationId, pageSize: 50 }, signal)
    : Promise.resolve({ items: [], page: 1, pageSize: 50, total: 0 }), [recordId, organizationId, user]);
  const eventList = useManagementRequest(lookup);
  const availableEvents = user?.delegated?.events ?? eventList.data?.items;
  const path = websiteApiPath + '/' + namespace + (recordId ? '/' + recordId : '');

  async function save(eventAction: FormEvent) {
    eventAction.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const data = recordId ? { status, priority, ...(text && { note: text }), ...(status === 'resolved' && { resolution }),
        ...(assigneeId && { assigneeId }) }
        : { subject, organizationId, ...(event && { eventId: event }), ...(buyer && { buyerId: buyer }),
          ...(notifications ? { message: text } : { note: text, priority }) };
      const next = await request<Record>(path + (recordId && params ? '?' + params : ''), {
        method: recordId ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
      });
      setCurrent(next);
      setText('');
      setStatus(next.status);
      result.refresh();
      saved(notifications ? 'Notification draft saved. Review the recipient before sending.' : 'Support case saved.');
    } catch (cause) { setError(message(cause)); } finally { setBusy(false); }
  }

  async function send() {
    if (!confirm) { setConfirm(true); return; }
    setBusy(true);
    setError('');
    try {
      await request(path + '/send?' + params, { method: 'POST' });
      saved('SMTP accepted the notification.');
    } catch (cause) { setError(message(cause)); }
    finally { setConfirm(false); setBusy(false); result.refresh(); }
  }

  return <RightDrawer title={record?.subject ?? (notifications ? 'Create Notification' : 'Open Support Case')} onClose={close} busy={busy}
    footer={<><Button onClick={close}>Close</Button>
      {(!recordId || !notifications && editable) && <Button variant="contained" type="submit" form="inbox-form" loading={busy}>Save</Button>}
      {notifications && record?.status === 'draft' && record.recipient && hasPermission(user, 'notifications.send') &&
        <Button variant="contained" loading={busy} onClick={() => void send()}>{confirm ? 'Confirm Send' : 'Send Email'}</Button>}
    </>}>
    {(error || result.error) && <Alert severity="error">{error || result.error}</Alert>}
    {confirm && <Alert severity="warning">Send this email to the one verified buyer shown in the recipient preview?</Alert>}
    {record && <RecordFields boxed entries={[
      ['Status', record.status], ['Created', localDate(record.createdAt)], ['Priority', record.priority],
      ...(notifications ? [['Recipient', record.recipient?.email ?? 'Recipient unavailable'],
        ['Accepted by SMTP', localDate(record.acceptedAt)]] as [string, string | null][] : []),
    ]} />}
    {notifications && record?.message && <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{record.message}</Typography>}
    {(record?.notes ?? []).map((note, index) => <Alert severity="info" key={note.createdAt + index}>
      <Typography variant="caption">Internal note · {localDate(note.createdAt)}</Typography>
      <Typography sx={{ whiteSpace: 'pre-wrap' }}>{note.text}</Typography>
    </Alert>)}
    {record?.resolution && <Alert severity="success">{record.resolution}</Alert>}
    {(!recordId || !notifications && editable) && <Stack component="form" id="inbox-form" spacing={3} onSubmit={save}>
      {!recordId && <>
        <TextField label="Subject" value={subject} required onChange={e => setSubject(e.target.value)} />
        <TextField label="Event" select={Boolean(availableEvents?.length)} required={notifications} value={event} onChange={e => setEvent(e.target.value)}>
          {availableEvents?.map(item => <MenuItem key={item.id} value={item.id}>{item.name ?? item.id}</MenuItem>)}
        </TextField>
        <TextField label="Buyer ID" required={notifications} value={buyer} onChange={e => setBuyer(e.target.value)} />
      </>}
      {!notifications && <TextField select label="Priority" value={priority} onChange={e => setPriority(e.target.value)}>
        {['low', 'normal', 'high'].map(value => <MenuItem key={value} value={value}>{value}</MenuItem>)}
      </TextField>}
      {!notifications && recordId && <>
        <TextField select label="Status" value={status} onChange={e => setStatus(e.target.value)}>
          {supportStatuses.map(value => <MenuItem key={value} value={value}>{value}</MenuItem>)}
        </TextField>
        <TextField label="Assignee ID" value={assigneeId} onChange={e => setAssignee(e.target.value)} helperText="Optional organization staff account ID" />
        {status === 'resolved' && <TextField label="Resolution" required value={resolution} onChange={e => setResolution(e.target.value)} />}
      </>}
      <TextField label={notifications ? 'Email Message' : 'Internal Note'} required={!recordId} value={text}
        multiline minRows={4} onChange={e => setText(e.target.value)} />
    </Stack>}
  </RightDrawer>;
}
