import { Box, Chip } from '@mui/material';
import type { ReactNode } from 'react';

export function StatusBadge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'positive' | 'negative' | 'neutral' }) {
  const color = tone === 'positive' ? 'workspace.positiveText' : tone === 'negative' ? 'workspace.negativeText' : 'text.secondary';
  const surface = tone === 'positive' ? 'workspace.positiveSurface' : tone === 'negative' ? 'workspace.negativeSurface' : 'workspace.subtle';
  return <Chip size="small" label={children} icon={<Box component="span" aria-hidden sx={{ width: 7, height: 7, borderRadius: '50%' }} />}
    sx={{ height: 24, bgcolor: surface, color, fontSize: 12, fontWeight: 500, whiteSpace: 'nowrap',
      '& .MuiChip-icon': { bgcolor: color, ml: 2, mr: -0.5 } }} />;
}
