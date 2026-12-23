import {
  Alert, Autocomplete, Button, Checkbox, FormControlLabel, MenuItem, Stack, TableCell,
  TablePagination, TableRow, TextField, Typography,
} from '@mui/material';
import { useCallback, useState, type FormEvent } from 'react';
import { Link, useOutletContext } from 'react-router';
import { PageHeader } from '../../components/admin/PageHeader';
import { RightDrawer } from '../../components/admin/RightDrawer';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { WEBSITE_ROLES } from '../../constants/roles';
import { websiteApiPath } from '../../config/api';
import type { AdminScope } from '../../layouts/AdminLayout';
import { request } from '../../services/apiClient';
import { useAuth } from '../auth/hooks/useAuth';
import { DirectoryTable } from '../management/components/DirectoryTable';
import { useManagementRequest } from '../management/hooks/useManagementRequest';
import { getWorkspace, type Page } from './api';

type Role = { id: string; name: string; permissions: string[]; description: string; active: boolean; members: number; hasUnsupportedPermissions: boolean };
type Member = { id: string; name: string; email: string; phone: string; roleId?: string; organizationId: string | null; active: boolean; eventIds: string[] | null };
type List<T> = { items: T[]; total: number };
type Mode = 'roles' | 'members';
const labels: Record<string, string> = {
  zones: 'Zones', gates: 'Gate Operations', activity: 'Live Activity', finance: 'Financial Management',
};
const failure = (error: unknown) => error instanceof Error ? error.message : 'The change could not be saved.';

export function StaffPage({ mode, organizationId }: { mode: Mode; organizationId?: string }) {
  const { selected, label } = useOutletContext<AdminScope>();
  const { user } = useAuth();
  const platform = user?.role === WEBSITE_ROLES.SUPER_ADMIN;
  const scope = platform ? organizationId ?? selected?.id : undefined;
  const readOnly = platform && mode === 'members' && !organizationId;
  if (platform && mode === 'roles' && !scope) {
    return <Stack spacing={4}>
      <PageHeader title="Roles & Permissions" description={label} />
      <Alert severity="info">Select a specific organization from the header to manage its roles and staff.</Alert>
    </Stack>;
  }
  const title = mode === 'roles' ? 'Roles & Permissions' : readOnly ? 'Platform Team' : 'Organization Team';
  return <StaffDirectory key={mode + ':' + (scope ?? '')} mode={mode} scope={scope}
    title={title} label={label} readOnly={readOnly} />;
}

function StaffDirectory({ mode, scope, title, label, readOnly }: {
  mode: Mode; scope?: string; title: string; label: string; readOnly: boolean;
}) {
  const directory = readOnly ? 'platform-members' : mode;
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [q, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [drawer, setDrawer] = useState<{ record?: Role | Member; view?: boolean }>();
  const [message, setMessage] = useState('');
  const load = useCallback((signal: AbortSignal) => getWorkspace<List<Role | Member>>('/staff/' + directory,
    { organizationId: scope, page: page + 1, pageSize: size, q, active: status }, signal), [directory, scope, page, size, q, status]);
  const result = useManagementRequest(load);
  const noun = mode === 'roles' ? 'Role' : 'Team Member';
  return <Stack spacing={4}>
    <PageHeader title={title} description={label} actions={!readOnly && <>
      {mode === 'roles' && scope && <Button component={Link} to={'/organizations/' + scope + '?tab=team'}
        variant="outlined" color="secondary">Manage Team</Button>}
      <Button variant="contained" onClick={() => setDrawer({})}>Create {noun}</Button>
    </>} />
    {message && <Alert severity="success" onClose={() => setMessage('')}>{message}</Alert>}
    <DirectoryTable label={title} columns={mode === 'roles' ? ['Role', 'Permissions', 'Assigned members', 'Status', 'Actions'] :
      ['Name', 'Email', 'Assigned events', 'Status', 'Actions']}
      loading={result.loading} error={result.error ?? undefined} empty={!result.data?.items.length} total={result.data?.total ?? 0}
      page={page} pageSize={size} onPage={setPage} onPageSize={value => { setSize(value); setPage(0); }} onRetry={result.refresh}
      toolbar={<Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ mb: 3 }}>
        <TextField label={'Search ' + title} value={q} size="small" onChange={event => { setQuery(event.target.value); setPage(0); }} />
        <TextField select label="Access status" value={status} size="small" sx={{ minWidth: 135 }} onChange={event => { setStatus(event.target.value); setPage(0); }}>
          <MenuItem value="">All</MenuItem><MenuItem value="true">Active</MenuItem><MenuItem value="false">Disabled</MenuItem>
        </TextField>
      </Stack>}>
      {result.data?.items.map(row => <TableRow key={row.id}><TableCell>{row.name}</TableCell>
        <TableCell>{'permissions' in row ? row.permissions.length : row.email}</TableCell>
        <TableCell>{'members' in row ? row.members : 'eventIds' in row ? row.eventIds?.length ?? 'All' : '—'}</TableCell>
        <TableCell><StatusBadge tone={row.active ? 'positive' : 'neutral'}>{row.active ? 'Active' : 'Disabled'}</StatusBadge></TableCell>
        <TableCell><Button onClick={() => setDrawer({ record: row, view: true })}>View</Button>
          {!readOnly && <Button onClick={() => setDrawer({ record: row })}>Edit</Button>}</TableCell></TableRow>)}
    </DirectoryTable>
    {drawer && <StaffDrawer mode={mode} noun={noun} scope={scope} readOnly={readOnly} record={drawer.record} view={drawer.view}
      close={() => setDrawer(undefined)} saved={text => { setMessage(text); setDrawer(undefined); result.refresh(); }} />}
  </Stack>;
}

function StaffDrawer({ mode, noun, scope, readOnly, record, view, close, saved }: {
  mode: Mode; noun: string; scope?: string; readOnly: boolean; record?: Role | Member; view?: boolean;
  close: () => void; saved: (message: string) => void;
}) {
  const role = record && 'permissions' in record ? record : undefined;
  const member = record && 'email' in record ? record : undefined;
  const [name, setName] = useState(record?.name ?? '');
  const [active, setActive] = useState(record?.active ?? true);
  const [description, setDescription] = useState(role?.description ?? '');
  const [permissions, setPermissions] = useState(role?.permissions ?? []);
  const [email, setEmail] = useState(member?.email ?? '');
  const [phone, setPhone] = useState(member?.phone ?? '');
  const [password, setPassword] = useState('');
  const [roleId, setRole] = useState(member?.roleId ?? '');
  const [roleQuery, setRoleQuery] = useState('');
  const [restrict, setRestrict] = useState(Boolean(member?.eventIds));
  const [events, setEvents] = useState<string[]>(member?.eventIds ?? []);
  const [eventQuery, setEventQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const loadMatrix = useCallback((signal: AbortSignal) => mode === 'roles'
    ? getWorkspace<{ modules: Record<string, string[]> }>('/staff/permissions', { organizationId: scope }, signal)
    : Promise.resolve(null), [mode, scope]);
  const matrix = useManagementRequest(loadMatrix);
  const permissionGroups = Object.entries(matrix.data?.modules ?? {});
  const loadRoles = useCallback((signal: AbortSignal) => mode === 'members' && !readOnly
    ? getWorkspace<List<Role>>('/staff/roles', { organizationId: scope, q: roleQuery, pageSize: 50, active: 'true' }, signal)
    : Promise.resolve(null), [mode, scope, readOnly, roleQuery]);
  const roles = useManagementRequest(loadRoles);
  const loadSelectedRole = useCallback((signal: AbortSignal) => roleId && !readOnly
    ? getWorkspace<Role>('/staff/roles/' + roleId, { organizationId: scope }, signal)
    : Promise.resolve(null), [roleId, scope, readOnly]);
  const selectedRole = useManagementRequest(loadSelectedRole);
  const roleOptions = new Map((roles.data?.items ?? []).map(row => [row.id, row.name]));
  if (roleId && !roleOptions.has(roleId)) roleOptions.set(roleId, selectedRole.data?.name ?? roleId);
  const memberOrganization = readOnly ? member?.organizationId : scope;
  const loadEvents = useCallback((signal: AbortSignal) => restrict && (!readOnly || memberOrganization)
    ? getWorkspace<Page>('/events', { organizationId: memberOrganization ?? undefined, q: eventQuery, pageSize: 30 }, signal)
    : Promise.resolve({ items: [], total: 0, page: 1, pageSize: 30 }),
  [restrict, readOnly, memberOrganization, eventQuery]);
  const eventOptions = useManagementRequest(loadEvents);
  const options = new Map((eventOptions.data?.items ?? []).map(row => [row.id, row.name ?? row.id]));
  for (const event of events) if (!options.has(event)) options.set(event, event);
  const path = websiteApiPath + '/staff/' + mode + (record ? '/' + record.id : '') +
    (scope ? '?' + new URLSearchParams({ organizationId: scope }) : '');

  async function save(event: FormEvent) {
    event.preventDefault();
    if (view || readOnly || saving || (mode === 'roles' ? !matrix.data : !roleId)) return;
    setSaving(true);
    setError('');
    try {
      const payload = mode === 'roles'
        ? { name, description, permissions, active }
        : { name, email, phone, roleId, active, eventIds: restrict ? events : null, ...(password && { password }) };
      await request(path, { method: record ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      saved(noun + ' saved.');
    } catch (cause) { setError(failure(cause)); } finally { setSaving(false); }
  }

  async function removeRole() {
    if (!confirm) { setConfirm(true); return; }
    setSaving(true);
    try { await request(path, { method: 'DELETE' }); saved('Role deleted.'); }
    catch (cause) { setError(failure(cause)); } finally { setSaving(false); }
  }

  return <RightDrawer title={(view ? '' : record ? 'Edit ' : 'Create ') + noun}
    onClose={close} busy={saving} footer={<><Button onClick={close}>Close</Button>
      {!view && !readOnly && role && role.members === 0 && <Button color="error" onClick={() => void removeRole()} disabled={saving}>{confirm ? 'Confirm Delete' : 'Delete Role'}</Button>}
      {!view && !readOnly && <Button type="submit" form="staff-form" variant="contained" loading={saving}
        disabled={mode === 'roles' ? !matrix.data : !roleId}>Save</Button>}</>}>
    <Stack component="form" id="staff-form" spacing={3} onSubmit={save}>
      {!!error && <Alert severity="error">{error}</Alert>}
      {confirm && <Alert severity="warning">Delete this role? Only roles with no assigned members can be deleted.</Alert>}
      <TextField label={mode === 'roles' ? 'Role Name' : 'Name'} required disabled={view} value={name} onChange={event => setName(event.target.value)} />
      {mode === 'roles' ? <>
        <TextField label="Description" multiline minRows={2} disabled={view} value={description} onChange={event => setDescription(event.target.value)} />
        <Typography variant="subtitle1">Permission Matrix</Typography>
        {matrix.loading && <Typography variant="body2">Loading permissions…</Typography>}
        {matrix.error && <Alert severity="error" action={<Button onClick={matrix.refresh}>Retry</Button>}>{matrix.error}</Alert>}
        {role?.hasUnsupportedPermissions && <Alert severity="info">Previously saved permissions outside the Organizer’s allowed access are inactive.</Alert>}
        {!view && matrix.data && <Stack direction="row" spacing={2}>
          <Button onClick={() => setPermissions(permissionGroups.flatMap(([key, actions]) => actions.map(action => key + '.' + action)))}>Select All</Button>
          <Button onClick={() => setPermissions([])}>Clear Selection</Button>
        </Stack>}
        {permissionGroups.map(([key, actions]) => <Stack key={key}>
          <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>{labels[key] ?? key}</Typography>
          <Stack direction="row" sx={{ flexWrap: 'wrap' }}>{actions.map(action => {
            const value = key + '.' + action;
            return <FormControlLabel key={value} label={action[0].toUpperCase() + action.slice(1)}
              control={<Checkbox size="small" disabled={view} checked={permissions.includes(value)}
                onChange={(_event, checked) => setPermissions(previous => checked ? [...previous, value] : previous.filter(item => item !== value))} />} />;
          })}</Stack>
        </Stack>)}
        {view && role && <AssignedMembers roleId={role.id} scope={scope} />}
      </> : <>
        <TextField label="Email" type="email" required disabled={view} value={email} onChange={event => setEmail(event.target.value)} />
        <TextField label="Mobile Number" type="tel" required disabled={view} value={phone} onChange={event => setPhone(event.target.value)} />
        {!view && <TextField label={record ? 'New Password (optional)' : 'Password'} type="password" required={!record}
          autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} />}
        {!readOnly && <Autocomplete disabled={view} value={roleId || null} options={[...roleOptions.keys()]}
          loading={roles.loading} getOptionLabel={id => roleOptions.get(id) ?? id} filterOptions={rows => rows}
          onInputChange={(_event, value, reason) => setRoleQuery(reason === 'input' ? value : '')}
          onChange={(_event, value) => setRole(value ?? '')}
          renderInput={props => <TextField {...props} label="Assigned Role" required
            error={Boolean(roles.error || selectedRole.error)} helperText={roles.error ?? selectedRole.error} />} />}
        <FormControlLabel label="Restrict to assigned events" control={<Checkbox disabled={view} checked={restrict}
          onChange={(_event, value) => setRestrict(value)} />} />
        {restrict && <Autocomplete multiple disabled={view} value={events} options={[...options.keys()]}
          loading={eventOptions.loading} getOptionLabel={id => options.get(id) ?? id} filterOptions={rows => rows}
          onInputChange={(_event, value) => setEventQuery(value)} onChange={(_event, value) => setEvents(value)}
          renderInput={props => <TextField {...props} label="Assigned Events" error={Boolean(eventOptions.error)}
            helperText={eventOptions.error ?? (events.length ? undefined : 'Choose events to grant access.')} />} />}
      </>}
      <FormControlLabel label="Active" control={<Checkbox disabled={view} checked={active} onChange={(_event, value) => setActive(value)} />} />
    </Stack>
  </RightDrawer>;
}

function AssignedMembers({ roleId, scope }: { roleId: string; scope?: string }) {
  const [page, setPage] = useState(0);
  const load = useCallback((signal: AbortSignal) => getWorkspace<List<Member>>('/staff/members',
    { roleId, organizationId: scope, page: page + 1, pageSize: 10 }, signal), [roleId, scope, page]);
  const result = useManagementRequest(load);
  return <Stack spacing={2}>
    <Typography variant="subtitle1">Assigned Staff Members</Typography>
    {result.loading && <Typography variant="body2">Loading assigned staff…</Typography>}
    {result.error && <Alert severity="error" action={<Button onClick={result.refresh}>Retry</Button>}>{result.error}</Alert>}
    {result.data?.total === 0 && <Typography variant="body2">No assigned staff members.</Typography>}
    {result.data?.items.map(row => <Typography key={row.id} variant="body2">{row.name} · {row.email} · {row.active ? 'Active' : 'Disabled'}</Typography>)}
    {Boolean(result.data && result.data.total > 10) && <TablePagination component="div" count={result.data?.total ?? 0}
      page={page} onPageChange={(_event, next) => setPage(next)} rowsPerPage={10} rowsPerPageOptions={[10]} />}
  </Stack>;
}
