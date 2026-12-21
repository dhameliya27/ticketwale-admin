import { Alert, Button, FormLabel, LinearProgress, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useCallback, useId, useRef, useState, type SubmitEvent } from 'react';
import { RightDrawer } from '../../components/admin/RightDrawer';
import { WorkspaceBreadcrumbs } from '../../layouts/WorkspaceBreadcrumbs';
import { useManagementError, useManagementRequest } from '../management/hooks/useManagementRequest';
import { createOrganizer, getOrganizer, updateOrganizer } from '../management/services/managementApi';
import { ORGANIZER_STATUS, STATUS_LABELS, type OrganizerAccessStatus, type OrganizerEdit, type OrganizerRow } from '../management/types';
import { localDate } from '../workspace/ReadDirectory';
import { OrganizerLogo, OrganizerLogoInput } from './OrganizerLogo';

export type OrganizerPanel = { mode: 'create' } | { mode: 'view' | 'edit'; id: string };
type TextFieldName = 'contact_person' | 'contact_email' | 'contact_phone' | 'password' | 'eventName' | 't_c' | 'notes';
const fields: { name: TextFieldName; label: string; type?: string; minLength?: number; maxLength: number;
  pattern?: string; multiline?: boolean; required?: boolean }[] = [
  { name: 'contact_person', label: 'Contact Person', minLength: 3, maxLength: 100, required: true },
  { name: 'contact_email', label: 'Contact Email', type: 'email', maxLength: 100, required: true },
  { name: 'contact_phone', label: 'Contact Phone', type: 'tel', maxLength: 10, pattern: '[0-9]{10}', required: true },
  { name: 'password', label: 'Password', type: 'password', minLength: 8, maxLength: 72, required: true },
  { name: 'eventName', label: 'Event Name', maxLength: 150, required: true },
  { name: 't_c', label: 'Terms & Conditions', maxLength: 4000, multiline: true },
  { name: 'notes', label: 'Notes', maxLength: 4000, multiline: true },
];

function OrganizerForm({ current, form, onSave, onBusy }: {
  current?: OrganizerRow; form: string; onSave: (item: OrganizerRow) => void; onBusy: (busy: boolean) => void;
}) {
  const getError = useManagementError();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [logo, setLogo] = useState<File>();
  const [removeLogo, setRemoveLogo] = useState(false);
  const registration = current?.registration;

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const formData = new FormData(event.currentTarget);
    const value = (name: string) => String(formData.get(name) ?? '');
    const password = value('password');
    const status = value('status') as OrganizerAccessStatus;
    const input = {
      contact_person: value('contact_person'),
      contact_email: value('contact_email'),
      contact_phone: value('contact_phone'),
      eventName: value('eventName'), status: registration ? undefined : status,
      t_c: value('t_c'), notes: value('notes'),
    };
    if ((!current || input.contact_phone !== current.contact_phone) && !/^\d{10}$/.test(input.contact_phone.trim())) {
      setError('Contact phone must contain exactly 10 digits.');
      return;
    }
    const logoChange = removeLogo && !logo && current?.logo ? { logo: null } : {};
    pending.current = true;
    setBusy(true);
    onBusy(true);
    setError('');
    try {
      let saved;
      if (current) {
        const changes: OrganizerEdit = {
          ...Object.fromEntries(Object.entries(input).filter(([name, value]) =>
            value !== undefined && value !== (current[name as keyof typeof input] ?? ''))),
          ...(password ? { password } : {}),
          ...logoChange,
        };
        if (!Object.keys(changes).length && !logo && current.contactSyncPending) {
          changes.contact_email = current.contact_email;
        } else if (!Object.keys(changes).length && !logo) {
          setError('Change at least one field.');
          return;
        }
        saved = await updateOrganizer(current.id, changes, logo);
      } else {
        saved = await createOrganizer({ ...input, password, status }, logo);
      }
      onSave(saved);
    } catch (cause) {
      setError(getError(cause));
    } finally {
      pending.current = false;
      setBusy(false);
      onBusy(false);
    }
  }

  return (
    <Stack id={form} component="form" onSubmit={save} spacing={3}>
      {error && <Alert severity="error">{error}</Alert>}
      {current?.contactSyncPending && <Alert severity="warning">A previous contact update is pending. Save Changes to retry it.</Alert>}
      {registration && <Alert severity="info">Use View Organizer to change access. The organizer manages their password through verified recovery.</Alert>}
      <OrganizerLogoInput reference={current?.logo} file={logo} removed={removeLogo}
        onChange={(file, removed) => { setLogo(file); setRemoveLogo(removed); }} />
      {fields.filter(({ name }) => !registration || name !== 'password').map(({ name, label, type, minLength, maxLength, pattern, multiline, required }) => (
        <Stack key={name} spacing={1}>
          <FormLabel htmlFor={form + name} sx={{ color: 'text.primary', fontSize: 14, fontWeight: 650 }}>
            {label}{current && name === 'password' ? ' (optional)' : ''}
          </FormLabel>
          <TextField id={form + name} name={name} required={!current && required}
            type={current && type === 'email' ? 'text' : type} size="small"
            defaultValue={name === 'password' ? '' : current?.[name] ?? ''} disabled={busy}
            multiline={multiline} minRows={multiline ? 3 : undefined}
            autoComplete={name === 'password' ? 'new-password' : 'off'}
            slotProps={{ htmlInput: { readOnly: Boolean(registration && (name === 'contact_email' || name === 'contact_phone')),
              minLength, maxLength, pattern: current ? undefined : pattern, inputMode: type === 'email' ? 'email' : undefined } }} />
        </Stack>
      ))}
      <Stack spacing={1}>
        <FormLabel id={form + 'status-label'} sx={{ color: 'text.primary', fontSize: 14, fontWeight: 650 }}>Status</FormLabel>
        {registration && current ? <Typography>{STATUS_LABELS[current.status]}</Typography> :
          <TextField select name="status" defaultValue={current?.status ?? ORGANIZER_STATUS.ACTIVE} size="small" disabled={busy}
          slotProps={{ select: { labelId: form + 'status-label' } }}>
          {[ORGANIZER_STATUS.ACTIVE, ORGANIZER_STATUS.DISABLED].map((value) => <MenuItem key={value} value={value}>{STATUS_LABELS[value]}</MenuItem>)}
        </TextField>}
      </Stack>
    </Stack>
  );
}

export function OrganizerDrawer({ panel, platform, onClose, onSave, onEdit, onViewUsers, onDelete, statusPending, onStatusChange }: {
  panel: OrganizerPanel | null; platform: boolean; onClose: () => void; onSave: (item: OrganizerRow) => void;
  onEdit: (id: string) => void; onViewUsers: (item: OrganizerRow) => void;
  onDelete: (id: string) => void;
  statusPending: boolean;
  onStatusChange: (item: OrganizerRow, status: OrganizerAccessStatus) => void;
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
        {platform && data && <Button color="error" onClick={() => onDelete(data.id)}>Delete Organizer</Button>}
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
        <OrganizerLogo reference={data.logo} alt={data.organizationName + ' logo'} />
        {[
          ['Organization', data.organizationName], ['Contact Person', data.contact_person],
          ['Contact Email', data.contact_email], ['Contact Phone', data.contact_phone],
          ...(data.description ? [['Description', data.description]] : []),
          ...(data.registration ? [
            ['Registered', localDate(data.registration.registeredAt)],
            ['Email Verification', data.registration.emailVerified ? 'Verified' : 'Not verified'],
            ['Mobile Verification', data.registration.phoneVerified ? 'Verified' : 'Not verified'],
          ] : []),
          ['Event Name', data.eventName ?? '—'], ['Terms & Conditions', data.t_c || '—'],
          ['Notes', data.notes || '—'], ['Status', STATUS_LABELS[data.status]],
        ].map(([label, value]) => <Stack key={label} sx={{ p: 3, bgcolor: 'background.default', borderRadius: '8px' }}>
          <Typography component="dt" variant="caption" color="text.secondary">{label}</Typography>
          <Typography component="dd" variant="body2" sx={{ m: 0, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap', fontWeight: 600 }}>{value}</Typography>
        </Stack>)}
        {platform && data.registration && <Stack direction="row" sx={{ gap: 2, flexWrap: 'wrap' }}>
          {data.status !== ORGANIZER_STATUS.ACTIVE &&
            <Button variant="contained" disabled={statusPending} onClick={() => onStatusChange(data, ORGANIZER_STATUS.ACTIVE)}>
              Activate Organizer
            </Button>}
          {data.status !== ORGANIZER_STATUS.DISABLED &&
            <Button variant="outlined" color="error" disabled={statusPending} onClick={() => onStatusChange(data, ORGANIZER_STATUS.DISABLED)}>
              Disable Organizer
            </Button>}
        </Stack>}
      </Stack>}
      {(isCreate || (mode === 'edit' && data)) && <OrganizerForm key={isCreate ? 'create' : id}
        current={isCreate ? undefined : data ?? undefined} form={form} onBusy={setBusy} onSave={(saved) => { refresh(); onSave(saved); }} />}
    </RightDrawer>
  );
}
