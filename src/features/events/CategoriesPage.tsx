import { Alert, Button, IconButton, LinearProgress, Stack, TableCell, TableRow, TextField, Tooltip } from '@mui/material';
import { useCallback, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router';
import { AdminIcon } from '../../components/admin/AdminIcon';
import { PageHeader } from '../../components/admin/PageHeader';
import { RightDrawer } from '../../components/admin/RightDrawer';
import { WEBSITE_ROLES } from '../../constants/roles';
import { useAuth } from '../auth/hooks/useAuth';
import { DirectoryTable } from '../management/components/DirectoryTable';
import { useManagementError, useManagementRequest } from '../management/hooks/useManagementRequest';
import { deleteCategory, getCategory, listCategories, saveCategory, type Category } from './api';

type Drawer = { mode: 'create' } | { mode: 'view' | 'edit'; id: string };

function CategoryForm({ mode, category, onClose, onEdit, onSaved }: {
  mode: Drawer['mode']; category?: Category; onClose: () => void; onEdit: () => void; onSaved: () => void;
}) {
  const [name, setName] = useState(category?.name ?? '');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const getError = useManagementError();
  const readOnly = mode === 'view';
  async function mutate(remove = false) {
    setBusy(true);
    setError('');
    try {
      if (remove && category) await deleteCategory(category.id);
      else await saveCategory(name, category?.id);
      onSaved();
    } catch (cause) {
      setError(getError(cause));
      setConfirmDelete(false);
    } finally {
      setBusy(false);
    }
  }
  function submit(event: FormEvent) { event.preventDefault(); void mutate(); }
  return <RightDrawer title={mode === 'create' ? 'Create Event Category' : readOnly ? 'View Event Category' : 'Edit Event Category'}
    busy={busy} onClose={onClose} footer={<>
      <Button onClick={onClose} disabled={busy}>{readOnly ? 'Close' : 'Cancel'}</Button>
      {readOnly ? <>
        <Button color="error" disabled={busy} onClick={() => confirmDelete ? void mutate(true) : setConfirmDelete(true)}>
          {confirmDelete ? 'Confirm Delete' : 'Delete'}
        </Button>
        <Button variant="contained" onClick={onEdit} disabled={busy}>Edit</Button>
      </> : <Button variant="contained" form="event-category-form" type="submit" disabled={busy}>{mode === 'create' ? 'Create' : 'Save Changes'}</Button>}
    </>}>
    <Stack spacing={3} component="form" id="event-category-form" onSubmit={submit}>
      {busy && <LinearProgress />}
      {error && <Alert severity="error">{error}</Alert>}
      {confirmDelete && <Alert severity="warning">Delete this event category? Categories in use cannot be deleted.</Alert>}
      <TextField label="Category Name" required={!readOnly} disabled={readOnly || busy} value={name} slotProps={{ htmlInput: { maxLength: 100 } }}
        onChange={(event) => setName(event.target.value)} />
    </Stack>
  </RightDrawer>;
}

function OpenCategory({ drawer, onClose, onEdit, onSaved }: { drawer: Drawer; onClose: () => void; onEdit: () => void; onSaved: () => void }) {
  const id = 'id' in drawer ? drawer.id : undefined;
  const load = useCallback((signal: AbortSignal) => id ? getCategory(id, signal) : Promise.resolve(undefined), [id]);
  const detail = useManagementRequest(load);
  if (detail.loading || detail.error) return <RightDrawer title="Event Category" onClose={onClose}>
    {detail.error ? <Alert severity="error" action={<Button onClick={detail.refresh}>Retry</Button>}>{detail.error}</Alert> : <LinearProgress />}
  </RightDrawer>;
  return <CategoryForm key={drawer.mode} mode={drawer.mode} category={detail.data} onClose={onClose} onEdit={onEdit} onSaved={onSaved} />;
}

function CategoryDirectory() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [drawer, setDrawer] = useState<Drawer>();
  const load = useCallback((signal: AbortSignal) => listCategories({ q, page: page + 1, pageSize }, signal), [q, page, pageSize]);
  const categories = useManagementRequest(load);
  const items = categories.data?.items ?? [];
  return <Stack spacing={5}>
    <PageHeader title="Event Category" description="Manage categories available when creating events."
      actions={<Button variant="contained" startIcon={<AdminIcon name="plus" />} onClick={() => setDrawer({ mode: 'create' })}>Create Category</Button>} />
    <DirectoryTable label="Event categories" columns={['Category Name', 'Actions']} loading={categories.loading} error={categories.error}
      empty={!items.length} total={categories.data?.total ?? -1} page={page} pageSize={pageSize} onPage={setPage} onRetry={categories.refresh}
      onPageSize={(size) => { setPageSize(size); setPage(0); }}
      toolbar={<TextField label="Search categories" size="small" value={q} slotProps={{ htmlInput: { maxLength: 100 } }} sx={{ mb: 4 }}
        onChange={(event) => { setQ(event.target.value); setPage(0); }} />}>
      {items.map((category) => <TableRow hover key={category.id}>
        <TableCell sx={{ fontWeight: 650 }}>{category.name}</TableCell>
        <TableCell><Stack direction="row">
          <Tooltip title="View"><IconButton aria-label={'View ' + category.name} onClick={() => setDrawer({ mode: 'view', id: category.id })}><AdminIcon name="eye" /></IconButton></Tooltip>
          <Tooltip title="Edit"><IconButton aria-label={'Edit ' + category.name} onClick={() => setDrawer({ mode: 'edit', id: category.id })}><AdminIcon name="edit" /></IconButton></Tooltip>
        </Stack></TableCell>
      </TableRow>)}
    </DirectoryTable>
    {drawer && <OpenCategory drawer={drawer} onClose={() => setDrawer(undefined)}
      onEdit={() => { if ('id' in drawer) setDrawer({ mode: 'edit', id: drawer.id }); }}
      onSaved={() => { setDrawer(undefined); setPage(0); categories.refresh(); }} />}
  </Stack>;
}

export function CategoriesPage() {
  const { user } = useAuth();
  return user?.role === WEBSITE_ROLES.SUPER_ADMIN ? <CategoryDirectory /> : <Navigate to="/dashboard" replace />;
}
