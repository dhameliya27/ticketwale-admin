import { Box, Button, Container, Stack, Typography } from '@mui/material';
import { NavLink, Outlet } from 'react-router';
import { appConfig } from '../config/app';

export function AdminLayout() {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '15rem minmax(0, 1fr)' },
        gridTemplateRows: { xs: 'auto 1fr', md: '1fr' },
        minHeight: '100dvh',
      }}
    >
      <Stack
        component="aside"
        direction={{ xs: 'row', md: 'column' }}
        sx={{ bgcolor: 'secondary.main', color: 'secondary.contrastText', p: 4, gap: 4, flexWrap: 'wrap' }}
      >
        <Typography variant="subtitle1" sx={{ alignSelf: { xs: 'center', md: 'start' }, fontWeight: 700 }}>
          {appConfig.name}
        </Typography>
        <Stack component="nav" aria-label="Admin navigation">
          <Button component={NavLink} to="/" end variant="contained" sx={{ justifyContent: 'flex-start' }}>
            Overview
          </Button>
        </Stack>
      </Stack>
      <Stack sx={{ minWidth: 0 }}>
        <Box
          component="header"
          sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider', px: { xs: 4, md: 8 }, py: 3 }}
        >
          <Typography variant="subtitle2">Workspace</Typography>
        </Box>
        <Container component="main" maxWidth="lg" sx={{ px: { xs: 4, md: 8 }, py: { xs: 6, md: 10 } }}>
          <Outlet />
        </Container>
      </Stack>
    </Box>
  );
}
