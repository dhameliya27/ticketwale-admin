import { Drawer, IconButton, Stack, Typography, useMediaQuery } from '@mui/material';
import { useId, type ReactNode } from 'react';
import { AdminIcon } from './AdminIcon';

interface Props {
  open?: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  busy?: boolean;
}

export function RightDrawer({ open = true, title, description, onClose, children, footer, busy }: Props) {
  const titleId = useId();
  const descriptionId = useId();
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  return (
    <Drawer anchor="right" open={open} onClose={busy ? undefined : onClose} transitionDuration={reduceMotion ? 0 : { enter: 225, exit: 180 }}
      slotProps={{
        backdrop: { sx: { bgcolor: 'workspace.backdrop' } },
        paper: {
          role: 'dialog', 'aria-modal': true, 'aria-labelledby': titleId, 'aria-describedby': description ? descriptionId : undefined,
          sx: { width: 'min(520px, 100vw)', maxHeight: '100dvh', overflow: 'hidden', borderRadius: 0,
            boxShadow: 4 },
        },
      }}>
      <Stack direction="row" sx={{ px: { xs: 4, sm: 6 }, pt: 5, pb: 4, alignItems: 'flex-start', justifyContent: 'space-between',
        borderBottom: 1, borderColor: 'divider', gap: 3, flexShrink: 0 }}>
        <Stack spacing={1}>
          <Typography id={titleId} component="h2" variant="h6" sx={{ fontWeight: 650 }}>{title}</Typography>
          {description && <Typography id={descriptionId} variant="caption" color="text.secondary">{description}</Typography>}
        </Stack>
        <IconButton aria-label="Close drawer" onClick={onClose} disabled={busy} size="small"
          sx={{ width: 36, height: 36, border: 1, borderColor: 'divider', borderRadius: '8px' }}><AdminIcon name="close" /></IconButton>
      </Stack>
      <Stack data-drawer-body sx={{ px: { xs: 4, sm: 6 }, py: 5, flex: '1 1 auto', minHeight: 0, overflowY: 'auto', gap: 4 }}>{children}</Stack>
      {footer && <Stack direction="row" sx={{ px: { xs: 4, sm: 6 }, py: 4, justifyContent: 'flex-end', flexWrap: 'wrap', gap: 2, borderTop: 1,
        borderColor: 'divider', flexShrink: 0 }}>{footer}</Stack>}
    </Drawer>
  );
}
