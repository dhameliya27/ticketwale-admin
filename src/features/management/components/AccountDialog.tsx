import { Alert, Button, Stack, TextField } from '@mui/material';
import { useId, useState, type ReactNode, type SubmitEvent } from 'react';
import { RightDrawer } from '../../../components/admin/RightDrawer';
import { useManagementError } from '../hooks/useManagementRequest';
import type { AccountFields } from '../types';

interface Props {
  title: string;
  additionalFields: ReactNode;
  submit: (fields: AccountFields) => Promise<void>;
  onClose: () => void;
}

export function AccountDialog({ title, additionalFields, submit, onClose }: Props) {
  const formId = useId();
  const getError = useManagementError();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      await submit({
        name: String(fields.get('name')),
        phone: String(fields.get('phone')),
        email: String(fields.get('email')),
        password: String(fields.get('password')),
      });
      onClose();
    } catch (cause) {
      setError(getError(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <RightDrawer title={title} onClose={onClose} busy={busy} footer={<>
      <Button onClick={onClose} disabled={busy}>Cancel</Button>
      <Button form={formId} type="submit" variant="contained" loading={busy}>{title}</Button>
    </>}>
        <Stack id={formId} component="form" onSubmit={save} spacing={4} sx={{ pt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Name" name="name" required slotProps={{ htmlInput: { minLength: 3, maxLength: 50 } }} />
          <TextField label="Mobile Number" name="phone" type="tel" required
            slotProps={{ htmlInput: { inputMode: 'numeric', pattern: '[0-9]{10}', maxLength: 10 } }} />
          <TextField label="Email" name="email" type="email" required autoComplete="off" slotProps={{ htmlInput: { maxLength: 100 } }} />
          <TextField label="Password" name="password" type="password" autoComplete="new-password" required
            slotProps={{ htmlInput: { minLength: 8, maxLength: 72 } }} />
          {additionalFields}
        </Stack>
    </RightDrawer>
  );
}
