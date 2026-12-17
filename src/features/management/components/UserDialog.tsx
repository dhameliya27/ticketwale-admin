import { Autocomplete, TextField } from '@mui/material';
import { useCallback, useState } from 'react';
import { ApiError } from '../../../services/apiClient';
import type { Organization } from '../../auth/types';
import { useManagementRequest } from '../hooks/useManagementRequest';
import { createUser, listOrganizers } from '../services/managementApi';
import { AccountDialog } from './AccountDialog';

function OrganizerPicker({ selected, onChange }: { selected: Organization | null; onChange: (item: Organization | null) => void }) {
  const [q, setSearch] = useState('');
  const load = useCallback((signal: AbortSignal) => listOrganizers({ q, page: 1, pageSize: 20 }, signal), [q]);
  const { data, loading, error } = useManagementRequest(load);
  const options = data?.items.map(({ id, organizationName }) => ({ id, name: organizationName })) ?? [];
  if (selected && !options.some(({ id }) => id === selected.id)) options.unshift(selected);
  return (
    <Autocomplete options={options} value={selected} loading={loading} filterOptions={(items) => items}
      getOptionLabel={(item) => item.name} getOptionKey={(item) => item.id}
      isOptionEqualToValue={(item, value) => item.id === value.id}
      onInputChange={(_event, value, reason) => { if (reason === 'input' || reason === 'clear') setSearch(value); }}
      onChange={(_event, value) => onChange(value)}
      renderInput={(params) => <TextField {...params} label="Organizer" error={Boolean(error)} helperText={error} />} />
  );
}

interface Props {
  ownOrganization?: Organization;
  selected: Organization | null;
  onClose: () => void;
  onCreated: (organization: Organization) => void;
}

export function UserDialog({ ownOrganization, selected, onClose, onCreated }: Props) {
  const [organization, setOrganization] = useState(selected);
  return (
    <AccountDialog title="Create User" onClose={onClose}
      submit={async (fields) => {
        if (!ownOrganization && !organization) throw new ApiError('Select an organizer.', 400);
        const user = await createUser({ ...fields, organizationId: ownOrganization ? undefined : organization?.id });
        onCreated(user.organization);
      }}
      additionalFields={ownOrganization
        ? <TextField label="Organization" value={ownOrganization.name} slotProps={{ input: { readOnly: true } }} />
        : <OrganizerPicker selected={organization} onChange={setOrganization} />} />
  );
}
