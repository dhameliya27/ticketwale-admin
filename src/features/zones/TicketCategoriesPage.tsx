import { Alert, Button, FormControlLabel, IconButton, LinearProgress, MenuItem, Snackbar, Stack, Switch, TableCell, TableRow, TextField, Tooltip } from '@mui/material';
import { useCallback, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router';
import { AdminIcon } from '../../components/admin/AdminIcon';
import { PageHeader } from '../../components/admin/PageHeader';
import { RightDrawer } from '../../components/admin/RightDrawer';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { WEBSITE_ROLES } from '../../constants/roles';
import { useAuth } from '../auth/hooks/useAuth';
import { DirectoryTable } from '../management/components/DirectoryTable';
import { useManagementError, useManagementRequest } from '../management/hooks/useManagementRequest';
import { deleteMaster, getMaster, listMasters, saveMaster, type Master, type MasterInput } from './api';

type Drawer = { mode: 'create' } | { mode: 'view' | 'edit' | 'delete'; id: string };

function MasterForm({ mode, item, onClose, onEdit, onSaved }: {
  mode: Drawer['mode']; item?: Master; onClose: () => void; onEdit: () => void; onSaved: (message: string) => void;
}) {
  const [value, setValue] = useState<MasterInput>({
    name: item?.name ?? '', code: item?.code ?? '', description: item?.description ?? '',
    personsPerTicket: item?.personsPerTicket ?? 1, isSeasonPass: item?.isSeasonPass ?? false, isActive: item?.isActive ?? true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [codeError, setCodeError] = useState('');
  const getError = useManagementError();
  const editable = mode === 'create' || mode === 'edit';
  const disabled = !editable || busy;
  const codeEditable = mode === 'create' || (mode === 'edit' && item?.canEditCode === true);
  const normalizedCode = value.code.trim().toUpperCase().replace(/\s+/g, '_');
  const isSeasonPass = mode === 'create' ? normalizedCode === 'SEASON_PASS' : value.isSeasonPass;
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (codeEditable && !/^[A-Z0-9][A-Z0-9_]{0,63}$/.test(normalizedCode)) {
      setCodeError('Use up to 64 letters, numbers or underscores, starting with a letter or number.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'delete' && item) await deleteMaster(item.id);
      else if (editable) await saveMaster({
        name: value.name, description: value.description, personsPerTicket: value.personsPerTicket,
        isSeasonPass, isActive: value.isActive,
        ...(codeEditable && normalizedCode !== item?.code && { code: normalizedCode }),
      }, item?.id);
      onSaved(mode === 'delete' ? 'Ticket category deleted.' : mode === 'create' ? 'Ticket category created.' : 'Ticket category updated.');
    } catch (cause) {
      setError(getError(cause));
    } finally {
      setBusy(false);
    }
  }
  const title = { create: 'Create', edit: 'Edit', view: 'View', delete: 'Delete' }[mode] + ' Ticket Category';
  return <RightDrawer title={title} busy={busy} onClose={onClose} footer={<>
    <Button onClick={onClose} disabled={busy}>{mode === 'view' ? 'Close' : 'Cancel'}</Button>
    {mode === 'view' ? <Button variant="contained" onClick={onEdit}>Edit</Button> :
      <Button form="ticket-master-form" type="submit" color={mode === 'delete' ? 'error' : 'primary'}
        variant="contained" disabled={busy}>{mode === 'delete' ? 'Confirm Delete' : mode === 'create' ? 'Create' : 'Save Changes'}</Button>}
  </>}>
    <Stack spacing={3} component="form" id="ticket-master-form" onSubmit={submit}>
      {busy && <LinearProgress />}
      {error && <Alert severity="error">{error}</Alert>}
      {mode === 'delete' && <Alert severity="warning">Delete {item?.name}? If this category is in use, deactivate it from Edit.</Alert>}
      <TextField label="Category Name" value={value.name} disabled={disabled} required slotProps={{ htmlInput: { minLength: 2, maxLength: 100 } }}
        onChange={e => setValue({ ...value, name: e.target.value })} />
      <TextField label="Category Code" value={value.code} required={codeEditable} disabled={disabled}
        error={Boolean(codeError)} helperText={codeError || (mode === 'edit' && !codeEditable
          ? item?.code === item?.legacyType ? 'This code is reserved for legacy ticket behavior.' : 'This code is linked to a Zone.'
          : undefined)}
        slotProps={{ input: { readOnly: !codeEditable }, htmlInput: { maxLength: 64, autoCapitalize: 'characters', spellCheck: false } }}
        onChange={e => { setCodeError(''); setValue({ ...value, code: e.target.value.toUpperCase() }); }}
        onBlur={() => { if (codeEditable) setValue(previous => ({ ...previous, code: normalizedCode })); }} />
      <TextField label="Description" multiline minRows={2} value={value.description} disabled={disabled}
        slotProps={{ htmlInput: { maxLength: 1000 } }} onChange={e => setValue({ ...value, description: e.target.value })} />
      <TextField label="Default Persons Per Ticket" type="number" value={Number.isNaN(value.personsPerTicket) ? '' : value.personsPerTicket}
        disabled={disabled} required slotProps={{ htmlInput: { min: 1, step: 1 } }}
        onChange={e => setValue({ ...value, personsPerTicket: e.target.value === '' ? NaN : Number(e.target.value) })} />
      <FormControlLabel label="Season Pass" control={<Switch checked={isSeasonPass} disabled />} />
      <FormControlLabel label={value.isActive ? 'Active' : 'Inactive'} control={<Switch slotProps={{ input: { 'aria-label': 'Active status' } }}
        checked={value.isActive} disabled={disabled} onChange={e => setValue({ ...value, isActive: e.target.checked })} />} />
    </Stack>
  </RightDrawer>;
}

function MasterDrawer({ drawer, onClose, onEdit, onSaved }: {
  drawer: Drawer; onClose: () => void; onEdit: () => void; onSaved: (message: string) => void;
}) {
  const id = 'id' in drawer ? drawer.id : undefined;
  const load = useCallback((signal: AbortSignal) => id ? getMaster(id, signal) : Promise.resolve(undefined), [id]);
  const item = useManagementRequest(load);
  if (id && (item.loading || item.error)) return <RightDrawer title="Ticket Category" onClose={onClose}>
    {item.error ? <Alert severity="error" action={<Button onClick={item.refresh}>Retry</Button>}>{item.error}</Alert> : <LinearProgress />}
  </RightDrawer>;
  return <MasterForm key={drawer.mode + (id ?? '')} mode={drawer.mode} item={item.data}
    onClose={onClose} onEdit={onEdit} onSaved={onSaved} />;
}

function MasterDirectory() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [drawer, setDrawer] = useState<Drawer>();
  const [notice, setNotice] = useState('');
  const load = useCallback((signal: AbortSignal) => listMasters({ q, status, page: page + 1, pageSize }, signal), [q, status, page, pageSize]);
  const result = useManagementRequest(load);
  const items = result.data?.items ?? [];
  return <Stack spacing={5}>
    <PageHeader title="Ticket Category" description="Manage ticket defaults available to event zones."
      actions={<Button variant="contained" startIcon={<AdminIcon name="plus" />} onClick={() => setDrawer({ mode: 'create' })}>Add Ticket Category</Button>} />
    <DirectoryTable label="Ticket categories" columns={['Category Name', 'Code', 'Persons Per Ticket', 'Status', 'Actions']}
      loading={result.loading} error={result.error} empty={!items.length} total={result.data?.total ?? -1} page={page} pageSize={pageSize}
      onPage={setPage} onRetry={result.refresh} onPageSize={size => { setPageSize(size); setPage(0); }}
      toolbar={<Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ mb: 4 }}>
        <TextField label="Search categories" size="small" value={q} slotProps={{ htmlInput: { maxLength: 100 } }}
          onChange={e => { setQ(e.target.value); setPage(0); }} />
        <TextField select label="Status" size="small" value={status} sx={{ minWidth: 140 }}
          onChange={e => { setStatus(e.target.value); setPage(0); }}>
          <MenuItem value="">All statuses</MenuItem><MenuItem value="active">Active</MenuItem><MenuItem value="inactive">Inactive</MenuItem>
        </TextField>
      </Stack>}>
      {items.map(item => <TableRow hover key={item.id}>
        <TableCell sx={{ fontWeight: 650 }}>{item.name}</TableCell><TableCell>{item.code}</TableCell>
        <TableCell>{item.personsPerTicket}</TableCell>
        <TableCell><StatusBadge tone={item.isActive ? 'positive' : 'neutral'}>{item.isActive ? 'Active' : 'Inactive'}</StatusBadge></TableCell>
        <TableCell><Stack direction="row">
          {([['view', 'eye', 'View'], ['edit', 'edit', 'Edit'], ['delete', 'delete', 'Delete']] as const).map(([mode, icon, label]) =>
            <Tooltip title={label} key={mode}><IconButton aria-label={label + ' ' + item.name} onClick={() => setDrawer({ mode, id: item.id })}>
              <AdminIcon name={icon} />
            </IconButton></Tooltip>)}
        </Stack></TableCell>
      </TableRow>)}
    </DirectoryTable>
    {drawer && <MasterDrawer drawer={drawer} onClose={() => setDrawer(undefined)}
      onEdit={() => { if ('id' in drawer) setDrawer({ mode: 'edit', id: drawer.id }); }}
      onSaved={message => { setDrawer(undefined); setPage(0); result.refresh(); setNotice(message); }} />}
    <Snackbar open={Boolean(notice)} autoHideDuration={4000} onClose={() => setNotice('')}>
      <Alert severity="success" onClose={() => setNotice('')}>{notice}</Alert>
    </Snackbar>
  </Stack>;
}

export function TicketCategoriesPage() {
  const { user } = useAuth();
  return user?.role === WEBSITE_ROLES.SUPER_ADMIN ? <MasterDirectory /> : <Navigate to="/dashboard" replace />;
}
