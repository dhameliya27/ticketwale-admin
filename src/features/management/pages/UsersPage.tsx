import { Alert, Button, Stack, TableCell, TableRow, TextField, Typography } from '@mui/material';
import { useCallback, useState } from 'react';
import { useOutletContext } from 'react-router';
import { WEBSITE_ROLES } from '../../../constants/roles';
import type { AdminScope } from '../../../layouts/AdminLayout';
import { useAuth } from '../../auth/hooks/useAuth';
import { DirectoryTable } from '../components/DirectoryTable';
import { UserDialog } from '../components/UserDialog';
import { useManagementRequest } from '../hooks/useManagementRequest';
import { listUsers } from '../services/managementApi';

export function UsersPage() {
  const { user } = useAuth();
  const { selected, label, setSelected } = useOutletContext<AdminScope>();
  const ownOrganization = user?.role === WEBSITE_ROLES.ORGANIZER ? user.organization : undefined;
  const scope = ownOrganization?.id ?? selected?.id ?? 'all';
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState({ scope, page: 0 });
  const [pageSize, setPageSize] = useState(10);
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState(false);
  const page = pagination.scope === scope ? pagination.page : 0;
  const organizationId = ownOrganization ? undefined : selected?.id;

  const load = useCallback((signal: AbortSignal) => listUsers({ organizationId, q: search, page: page + 1, pageSize }, signal),
    [organizationId, search, page, pageSize]);
  const { data, error, loading, refresh } = useManagementRequest(load);
  const goToPage = (next: number) => setPagination({ scope, page: next });

  return (
    <Stack spacing={4}>
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ gap: 3, justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
        <Stack spacing={1}>
          <Typography variant="h1">Users</Typography>
          <Typography color="text.secondary">{label}</Typography>
        </Stack>
        <Button variant="contained" onClick={() => { setCreated(false); setCreating(true); }}>Create User</Button>
      </Stack>
      {created && <Alert severity="success">User created.</Alert>}
      <TextField label="Search users" type="search" size="small" value={search} sx={{ maxWidth: 350 }}
        onChange={(event) => { setSearch(event.target.value); goToPage(0); }} slotProps={{ htmlInput: { maxLength: 100 } }} />
      <DirectoryTable label="Users" columns={['Name', 'Mobile Number', 'Email', 'Organization']}
        loading={loading} error={error} empty={!data?.items.length} total={data?.total ?? -1}
        page={page} pageSize={pageSize} onPage={goToPage} onPageSize={(value) => { setPageSize(value); goToPage(0); }} onRetry={refresh}>
        {data?.items.map((row) => (
          <TableRow key={row.id} hover>
            <TableCell component="th" scope="row">{row.name}</TableCell>
            <TableCell>{row.phone}</TableCell>
            <TableCell sx={{ overflowWrap: 'anywhere' }}>{row.email}</TableCell>
            <TableCell>{row.organization.name}</TableCell>
          </TableRow>
        ))}
      </DirectoryTable>
      {creating && (
        <UserDialog ownOrganization={ownOrganization} selected={selected} onClose={() => setCreating(false)} onCreated={(organization) => {
          setCreated(true);
          setSearch('');
          setPagination({ scope: selected ? organization.id : scope, page: 0 });
          if (selected) setSelected(organization);
          refresh();
        }} />
      )}
    </Stack>
  );
}
