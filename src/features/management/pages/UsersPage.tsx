import { Alert, Button, Stack, TableCell, TableRow, TextField } from '@mui/material';
import { useCallback, useState } from 'react';
import { useOutletContext } from 'react-router';
import { WEBSITE_ROLES } from '../../../constants/roles';
import type { AdminScope } from '../../../layouts/AdminLayout';
import { useAuth } from '../../auth/hooks/useAuth';
import { AdminIcon } from '../../../components/admin/AdminIcon';
import { PageHeader } from '../../../components/admin/PageHeader';
import { DirectoryTable } from '../components/DirectoryTable';
import { UserDialog } from '../components/UserDialog';
import { useManagementRequest } from '../hooks/useManagementRequest';
import { listUsers } from '../services/managementApi';

export function UsersPage() {
  const { user } = useAuth();
  const { selected, label, setSelected } = useOutletContext<AdminScope>();
  const ownOrganization = user?.role === WEBSITE_ROLES.ORGANIZER ? user.organization ?? undefined : undefined;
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
      <PageHeader title="Users" description={label} actions={
        <Button variant="contained" startIcon={<AdminIcon name="plus" />} onClick={() => { setCreated(false); setCreating(true); }}>Create User</Button>
      } />
      {created && <Alert severity="success">User created.</Alert>}
      <DirectoryTable label="Users" columns={['Name', 'Mobile Number', 'Email', 'Organization']}
        loading={loading} error={error} empty={!data?.items.length} total={data?.total ?? -1}
        page={page} pageSize={pageSize} onPage={goToPage} onPageSize={(value) => { setPageSize(value); goToPage(0); }} onRetry={refresh}
        toolbar={<Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2, justifyContent: 'space-between', mb: 3 }}>
          <TextField label="Search users" type="search" size="small" value={search} sx={{ width: { xs: '100%', sm: 300 } }}
            onChange={(event) => { setSearch(event.target.value); goToPage(0); }} slotProps={{ htmlInput: { maxLength: 100 } }} />
          <Button variant="outlined" color="secondary" startIcon={<AdminIcon name="refresh" />} onClick={refresh}>Refresh</Button>
        </Stack>}>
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
