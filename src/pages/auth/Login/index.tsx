import { Box, Stack, Typography } from '@mui/material';
import { useColorScheme } from '@mui/material/styles';
import { Navigate } from 'react-router';
import darkLogo from '../../../assets/brand/ticketwale-logo-dark.png';
import lightLogo from '../../../assets/brand/ticketwale-logo-light.png';
import { LoginForm } from '../../../features/auth/components/LoginForm';
import { useAuth } from '../../../features/auth/hooks/useAuth';

export function LoginPage() {
  const { checking, user } = useAuth();
  const { mode } = useColorScheme();
  if (user) return <Navigate to="/" replace />;

  return (
    <Box
      component="main"
      sx={{ minHeight: '100dvh', display: 'grid', alignItems: { xs: 'start', sm: 'center' }, justifyItems: 'center',
        px: 4, py: 'clamp(32px, 6vh, 56px)' }}
    >
      <Stack sx={{ width: '100%', maxWidth: 440, alignItems: 'center', gap: { xs: 5, sm: 6 } }}>
        <Stack component="header" spacing={4} sx={{ alignItems: 'center', textAlign: 'center' }}>
          <Box component="img" src={mode === 'dark' ? lightLogo : darkLogo} alt="Ticketwale"
            sx={{ height: 32, maxWidth: 180, objectFit: 'contain' }} />
          <Stack spacing={1}>
            <Typography variant="h1" sx={{ fontSize: 24, fontWeight: 600, lineHeight: 1.25, letterSpacing: '-0.02em' }}>
              Welcome back
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Sign in to continue to your Ticketwale workspace.
            </Typography>
          </Stack>
        </Stack>
        {checking ? <Typography role="status">Checking your session…</Typography> : <LoginForm />}
        <Typography variant="caption" color="text.secondary">Authorized Ticketwale organizers and staff</Typography>
      </Stack>
    </Box>
  );
}
