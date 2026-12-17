import { Box, Paper, Stack, Tooltip, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { AdminIcon } from './AdminIcon';

export function SummaryCard({ title, value, description, footer }: {
  title: string; value?: number; description: string; footer?: ReactNode;
}) {
  return (
    <Stack component={Paper} elevation={0} spacing={footer ? 2 : 3} sx={{ p: 5, borderRadius: '12px', minHeight: footer ? 186 : 156 }}>
      <Typography component="h2" variant="body2" sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
        {title}<Tooltip title={description}><Box component="span" sx={{ display: 'inline-flex' }}>
          <AdminIcon name="help" sx={{ fontSize: 13 }} /></Box></Tooltip>
      </Typography>
      <Typography component="p" sx={{ fontSize: 30, fontWeight: 650, fontVariantNumeric: 'tabular-nums' }}>
        {value?.toLocaleString() ?? '—'}
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>{description}</Typography>
      {footer}
    </Stack>
  );
}
