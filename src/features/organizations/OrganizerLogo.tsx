import { Box, Button, Stack, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { eventImageUrl, IMAGE_LIMIT, IMAGE_TYPES } from '../events/api';

export function OrganizerLogo({ reference, alt }: { reference?: string | null; alt: string }) {
  const source = eventImageUrl(reference ?? null);
  return source ? <LogoImage source={source} alt={alt} /> : null;
}

function LogoImage({ source, alt }: { source: string; alt: string }) {
  return <Box component="img" src={source} alt={alt} referrerPolicy="no-referrer" sx={{
    width: 104, height: 104, objectFit: 'contain', border: 1, borderColor: 'divider', borderRadius: '8px', bgcolor: 'background.paper',
  }} />;
}

export function OrganizerLogoInput({ reference, file, removed, onChange }: {
  reference?: string | null; file?: File; removed: boolean; onChange: (file: File | undefined, removed: boolean) => void;
}) {
  const [preview, setPreview] = useState<string>();
  const [error, setError] = useState('');
  useEffect(() => {
    if (!file) { setPreview(undefined); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const source = file ? preview : removed ? undefined : eventImageUrl(reference ?? null);
  return <Stack spacing={2}>
    <Typography variant="subtitle2">Organization Logo</Typography>
    {source && <LogoImage source={source} alt="Organization logo preview" />}
    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2 }}>
      <Button component="label" variant="outlined" color="secondary" sx={{
        '&:focus-within': { outline: '2px solid', outlineColor: 'workspace.focus', outlineOffset: 2 },
      }}>
        {source ? 'Replace logo' : 'Select logo'}
        <Box component="input" type="file" accept={IMAGE_TYPES.join(',')} aria-label="Organization Logo"
          sx={{ position: 'absolute', width: '1px', height: '1px', p: 0, m: '-1px', overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}
          onChange={(event) => {
            const next = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (!next) return;
            if (!IMAGE_TYPES.includes(next.type) || next.size > IMAGE_LIMIT) {
              setError('Select a JPG, PNG, or WebP image no larger than 5 MB.');
              return;
            }
            setError('');
            onChange(next, false);
          }} />
      </Button>
      {(source || (!removed && reference)) && <Button color="secondary" onClick={() => {
        setError('');
        onChange(undefined, true);
      }}>Remove logo</Button>}
    </Stack>
    {error && <Typography role="alert" variant="caption" color="error.main">{error}</Typography>}
  </Stack>;
}
