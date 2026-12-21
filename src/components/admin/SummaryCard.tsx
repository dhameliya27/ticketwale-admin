import { Box, Paper, Stack, Tooltip, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { AdminIcon } from './AdminIcon';

export function SummaryCard({ title, value, description, footer, density = 'standard', icon }: {
  title: string; value?: number; description: string; footer?: ReactNode; density?: 'standard' | 'primary' | 'compact'; icon?: ReactNode;
}) {
  return (
    <Stack component={Paper} elevation={0} spacing={density === 'compact' ? 1.5 : 2} sx={{
      p: 5, height: '100%', borderRadius: '12px', minHeight: density === 'primary' ? 188 : 154 }}>
      <Typography component="h2" variant="body2" sx={{ display: 'flex', gap: 1.5, alignItems: 'center', fontSize: 13 }}>
        {icon}{title}<Tooltip title={description}><Box component="span" tabIndex={0} sx={{ display: 'inline-flex' }}>
          <AdminIcon name="help" sx={{ fontSize: 13 }} /></Box></Tooltip>
      </Typography>
      <Typography component="p" sx={{ fontSize: density === 'compact' ? 24 : 30, lineHeight: density === 'compact' ? 1.15 : 1.35,
        fontWeight: 650, fontVariantNumeric: 'tabular-nums' }}>
        {value?.toLocaleString('en-IN') ?? '—'}
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>{description}</Typography>
      {footer}
    </Stack>
  );
}
