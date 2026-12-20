import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { BrowserRouter } from 'react-router';
import { AuthProvider } from './features/auth/hooks/useAuth';
import { AppRoutes } from './routes/AppRoutes';
import { adminThemeStorageKey, theme } from './theme/theme';

export function App() {
  return (
    <ThemeProvider theme={theme} defaultMode="light" modeStorageKey={adminThemeStorageKey} noSsr>
      <CssBaseline enableColorScheme />
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
