import { Alert, Button, FormLabel, LinearProgress, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useCallback, useId, useState, type SubmitEvent } from 'react';
import { RightDrawer } from '../../components/admin/RightDrawer';
import { WorkspaceBreadcrumbs } from '../../layouts/WorkspaceBreadcrumbs';
import { useManagementError, useManagementRequest } from '../management/hooks/useManagementRequest';
import { createOrganizer, getOrganizer, updateOrganizer } from '../management/services/managementApi';
import { ORGANIZER_STATUS, STATUS_LABELS, type OrganizerEdit, type OrganizerRow, type OrganizerStatus } from '../management/types';

export type OrganizerPanel = { mode: 'create' } | { mode: 'view' | 'edit'; id: string };

function OrganizerForm({ current, form, onSave, onBusy }: {
  current?: OrganizerRow; form: string; onSave: (item: OrganizerRow) => void; onBusy: (busy: boolean) => void;
}) {
  const getError = useManagementError();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const value = (name: string) => String(fields.get(name) ?? '');
    const password = value('password');
    const input = {
      name: value('name'), email: value('email'), phone: value('phone'),
      eventName: value('eventName'), status: value('status') as OrganizerStatus,
    };
    setBusy(true);
    onBusy(true);
    setError('');
    try {
      let saved;
      if (current) {
        const changes: OrganizerEdit = {
          ...(input.name !== current.name ? { name: input.name } : {}),
          ...(input.email !== current.email ? { email: input.email } : {}),
          ...(input.phone !== current.phone ? { phone: input.phone } : {}),
          ...(input.eventName !== (current.eventName ?? '') ? { eventName: input.eventName } : {}),
          ...(input.status !== current.status ? { status: input.status } : {}),
          ...(password ? { password } : {}),
        };
        if (!Object.keys(changes).length) {
          setError('Change at least one field.');
          return;
        }
        saved = await updateOrganizer(current.id, changes);
      } else {
        saved = await createOrganizer({ ...input, password });
      }
      onSave(saved);
    } catch (cause) {
      setError(getError(cause));
    } finally {
      setBusy(false);
      onBusy(false);
    }
  }

  return (
    <Stack id={form} component="form" onSubmit={save} spacing={3}>
      {error && <Alert severity="error">{error}</Alert>}
      {[
        { name: 'name', label: 'Name', type: 'text', value: current?.name, minLength: 3, maxLength: 50 },
        { name: 'email', label: 'Email', type: 'email', value: current?.email, maxLength: 100 },
        { name: 'phone', label: 'Mobile Number', type: 'tel', value: current?.phone, maxLength: 10, pattern: '[0-9]{10}' },
        { name: 'password', label: current ? 'New Password (optional)' : 'Password', type: 'password', minLength: 8, maxLength: 72 },
        { name: 'eventName', label: 'Event Name', type: 'text', value: current?.eventName, maxLength: 150 },
      ].map(({ name, label, type, value, minLength, maxLength, pattern }) => (
        <Stack key={name} spacing={1}>
          <FormLabel htmlFor={form + name} sx={{ color: 'text.primary', fontSize: 14, fontWeight: 650 }}>{label}</FormLabel>
          <TextField id={form + name} name={name} required={!current} type={current && type === 'email' ? 'text' : type} size="small"
            defaultValue={value ?? ''} autoComplete={name === 'password' ? 'new-password' : 'off'}
            slotProps={{ htmlInput: { minLength, maxLength, pattern: current ? undefined : pattern } }} />
        </Stack>
      ))}
      <Stack spacing={1}>
        <FormLabel id={form + 'status-label'} sx={{ color: 'text.primary', fontSize: 14, fontWeight: 650 }}>Status</FormLabel>
        <TextField select name="status" defaultValue={current?.status ?? ORGANIZER_STATUS.ACTIVE} size="small"
          slotProps={{ select: { labelId: form + 'status-label' } }}>
          {Object.entries(STATUS_LABELS).map(([value, name]) => <MenuItem key={value} value={value}>{name}</MenuItem>)}
        </TextField>
      </Stack>
    </Stack>
  );
}

export function OrganizerDrawer({ panel, platform, onClose, onSave, onEdit, onViewUsers }: {
  panel: OrganizerPanel | null; platform: boolean; onClose: () => void; onSave: (item: OrganizerRow) => void;
  onEdit: (id: string) => void; onViewUsers: (item: OrganizerRow) => void;
}) {
  const form = useId();
  const [lastPanel, setLastPanel] = useState<OrganizerPanel | null>(panel);
  if (panel && (panel.mode !== lastPanel?.mode || ('id' in panel ? panel.id : '') !== (lastPanel && 'id' in lastPanel ? lastPanel.id : ''))) {
    setLastPanel(panel);
  }
  const current = panel ?? lastPanel;
  const id = current && 'id' in current ? current.id : undefined;
  const load = useCallback((signal: AbortSignal) => id ? getOrganizer(id, signal) : Promise.resolve(null), [id]);
  const { data, error, loading, refresh } = useManagementRequest(load);
  const [busy, setBusy] = useState(false);
  const mode = current?.mode;
  const isCreate = mode === 'create';
  const isView = mode === 'view';
  const title = isCreate ? 'Create Organizer' : isView ? 'View Organizer' : 'Edit Organizer';

  return (
    <RightDrawer open={Boolean(panel)} title={title} busy={busy} onClose={onClose}
      description={isCreate ? 'Set up an organizer account and its organization.' : isView ? data?.organizationName : 'Update organizer details and website access.'}
      footer={isView ? <>
        <Button variant="outlined" color="secondary" onClick={onClose}>Close</Button>
        {data && <Button onClick={() => onViewUsers(data)}>View users</Button>}
        {platform && data && <Button variant="contained" onClick={() => onEdit(data.id)}>Edit Organizer</Button>}
      </> : <>
        <Button variant="outlined" color="secondary" disabled={busy} onClick={onClose}>Cancel</Button>
        <Button variant="contained" type="submit" form={form} disabled={!isCreate && !data} loading={busy}>
          {isCreate ? 'Create Organizer' : 'Save Changes'}
        </Button>
      </>}>
      {isView && panel && <WorkspaceBreadcrumbs platform={platform} detail={title} />}
      {!isCreate && loading && <LinearProgress aria-label="Loading organization" />}
      {!isCreate && error && <Alert severity="error" action={<Button onClick={refresh}>Retry</Button>}>{error}</Alert>}
      {isView && data && <Stack component="dl" spacing={3} sx={{ m: 0 }}>
        {[
          ['Organization', data.organizationName], ['Name', data.name], ['Mobile Number', data.phone],
          ['Email', data.email], ['Event Name', data.eventName ?? '—'], ['Status', STATUS_LABELS[data.status]],
        ].map(([label, value]) => <Stack key={label} sx={{ p: 3, bgcolor: 'background.default', borderRadius: '8px' }}>
          <Typography component="dt" variant="caption" color="text.secondary">{label}</Typography>
          <Typography component="dd" variant="body2" sx={{ m: 0, overflowWrap: 'anywhere', fontWeight: 600 }}>{value}</Typography>
        </Stack>)}
      </Stack>}
      {(isCreate || (mode === 'edit' && data)) && <OrganizerForm key={isCreate ? 'create' : id}
        current={isCreate ? undefined : data ?? undefined} form={form} onBusy={setBusy} onSave={(saved) => { refresh(); onSave(saved); }} />}
    </RightDrawer>
  );
}
