import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import { useCallback, useRef, useState } from 'react';
import { RightDrawer } from '../../components/admin/RightDrawer';
import { useManagementError, useManagementRequest } from '../management/hooks/useManagementRequest';
import { deleteOrganizer, getOrganizerDeletePreview } from '../management/services/managementApi';

function Counts({ title, rows }: { title: string; rows: { label: string; count: number }[] }) {
  return <Stack spacing={2}>
    <Typography component="h3" variant="subtitle1">{title}</Typography>
    <Stack component="dl" spacing={1} sx={{ m: 0, p: 3, bgcolor: 'workspace.subtle', borderRadius: '8px' }}>
      {rows.map(({ label, count }) => <Stack key={label} direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
        <Typography component="dt" variant="body2">{label}</Typography>
        <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600 }}>{count}</Typography>
      </Stack>)}
    </Stack>
  </Stack>;
}

export function OrganizerDeleteDrawer({ id, onClose, onDeleted }: { id: string; onClose: () => void; onDeleted: () => void }) {
  const load = useCallback((signal: AbortSignal) => getOrganizerDeletePreview(id, signal), [id]);
  const { data, loading, error, refresh } = useManagementRequest(load);
  const getError = useManagementError();
  const [confirmation, setConfirmation] = useState('');
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const matches = Boolean(data?.canDelete && !loading && confirmation === data.organizationName);

  const reviewAgain = () => {
    setConfirmation('');
    refresh();
  };

  async function remove() {
    if (!data || !matches || pending.current) return;
    pending.current = true;
    setBusy(true);
    setFailure('');
    try {
      await deleteOrganizer(id, confirmation, data.previewRef);
      onDeleted();
    } catch (cause) {
      setFailure(getError(cause));
      reviewAgain();
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <RightDrawer title="Delete Organizer" description={data?.organizationName} busy={busy} onClose={onClose} footer={<>
    <Button variant="outlined" color="secondary" disabled={busy} onClick={onClose}>Cancel</Button>
    <Button variant="contained" color="error" disabled={!matches} loading={busy} onClick={() => void remove()}>Delete Organizer</Button>
  </>}>
    <Alert severity="warning">Permanent deletion cannot be undone. Review the affected records before confirming.</Alert>
    {loading && <Typography role="status">Checking organizer dependencies…</Typography>}
    {error && <Alert severity="error" action={<Button onClick={reviewAgain}>Retry</Button>}>{error}</Alert>}
    {failure && <Alert severity="error">{failure}</Alert>}
    {data && !loading && <>
      {data.phase !== 'review' && <Alert severity="info">A previous deletion is in progress. Confirm again to resume.</Alert>}
      {data.blockers.map((blocker) => <Alert key={blocker} severity="error">{blocker}</Alert>)}
      {data.truncated && <Alert severity="warning">Counts for large groups are lower bounds. Deletion requires a separate review.</Alert>}
      <Counts title={data.canDelete ? 'Records to be deleted' : 'Records proposed for deletion'} rows={data.deleted} />
      <Counts title="Shared records retained" rows={data.retained} />
      <Counts title="Records requiring special handling" rows={data.special} />
      <Counts title="Uploaded files" rows={[{ label: 'Exclusively managed files', count: data.uploads }]} />
      {data.canDelete && <>
        <Typography variant="body2">Type <strong>{data.organizationName}</strong> exactly to confirm.</Typography>
        <TextField label="Confirm organization name" autoComplete="off" value={confirmation} disabled={busy}
          onChange={(event) => setConfirmation(event.target.value)} />
      </>}
    </>}
  </RightDrawer>;
}
