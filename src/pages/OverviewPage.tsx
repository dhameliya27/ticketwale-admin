import { Paper, Stack, Typography } from '@mui/material';

export function OverviewPage() {
  return (
    <Stack component={Paper} elevation={0} spacing={2} sx={{ p: { xs: 4, sm: 6 } }}>
      <Typography variant="h1">Overview</Typography>
      <Typography color="text.secondary">The admin workspace is ready for setup review.</Typography>
    </Stack>
  );
}
