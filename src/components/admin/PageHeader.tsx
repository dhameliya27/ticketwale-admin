import { Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';

export function PageHeader({ title, description, actions, stacked }: {
  title: string; description?: string; actions?: ReactNode; stacked?: boolean;
}) {
  return (
    <Stack direction={{ xs: 'column', lg: stacked ? 'column' : 'row' }}
      sx={{ justifyContent: 'space-between', alignItems: { lg: stacked ? 'flex-start' : 'center' }, gap: 4 }}>
      <Stack spacing={1}>
        <Typography variant="h1">{title}</Typography>
        {description && <Typography variant="body2" color="text.secondary">{description}</Typography>}
      </Stack>
      {actions && <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 3 }}>{actions}</Stack>}
    </Stack>
  );
}
