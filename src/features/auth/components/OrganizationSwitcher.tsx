import { Button, Stack, TextField, Typography } from '@mui/material';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { AuthApiError, getOrganizations } from '../services/authApi';
import type { Organization } from '../types';

interface Props {
  selected: Organization | null;
  onSelect: (organization: Organization | null) => void;
  version: number;
}

export function OrganizationSwitcher({ selected, onSelect, version }: Props) {
  const { endSession } = useAuth();
  const [items, setItems] = useState<Organization[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const request = useRef<AbortController | null>(null);

  const load = useCallback(async (cursor: string | null) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setFailed(false);

    try {
      const result = await getOrganizations(cursor, controller.signal);
      if (!controller.signal.aborted) {
        setItems((previous) => cursor ? [...previous, ...result.items] : result.items);
        setNextCursor(result.nextCursor);
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        if (error instanceof AuthApiError && error.status === 401) endSession();
        else setFailed(true);
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [endSession]);

  useEffect(() => {
    void load(null);
    return () => request.current?.abort();
  }, [load, version]);

  const options = selected && !items.some((item) => item.id === selected.id) ? [selected, ...items] : items;

  return (
    <Stack direction="row" sx={{ gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
      <TextField
        select
        id="organization-select"
        aria-label="Select organization"
        size="small"
        disabled={loading || (failed && !items.length)}
        value={selected?.id ?? 'all'}
        onChange={(event) => onSelect(options.find((item) => item.id === event.target.value) ?? null)}
        slotProps={{ select: { native: true, inputProps: { 'aria-label': 'Select organization' } } }}
        sx={{ minWidth: { xs: 140, sm: 190 }, maxWidth: 230,
          '& .MuiInputBase-root': { height: 38, borderRadius: '8px', fontSize: 14 } }}
      >
        <option value="all">All Organizations</option>
        {options.map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}
      </TextField>
      {failed && <Typography role="alert" variant="caption">Organizations could not be loaded.</Typography>}
      {(nextCursor || failed) && (
        <Button size="small" disabled={loading} onClick={() => void load(nextCursor)}>
          {failed ? 'Retry' : 'Load more'}
        </Button>
      )}
    </Stack>
  );
}
