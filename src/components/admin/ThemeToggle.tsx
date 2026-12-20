import { IconButton, SvgIcon, Tooltip } from '@mui/material';
import { useColorScheme, type SxProps, type Theme } from '@mui/material/styles';

export function ThemeToggle({ sx }: { sx?: SxProps<Theme> }) {
  const { mode, setMode } = useColorScheme();
  const dark = mode === 'dark';
  const label = dark ? 'Switch to Light Mode' : 'Switch to Dark Mode';

  return <Tooltip title={label}>
    <IconButton aria-label={label} onClick={() => setMode(dark ? 'light' : 'dark')} sx={sx}>
      <SvgIcon fontSize="small" data-testid={dark ? 'LightModeIcon' : 'DarkModeIcon'}>
        {dark ? (
          <path d="M6.76 4.84l-1.8-1.79-1.41 1.41 1.79 1.79zm-4.74 6.15h2.95v2H2.02zM11 2h2v2.95h-2zm7.66 4.25 1.79-1.79-1.41-1.41-1.8 1.79zM17.24 19.16l1.8 1.79 1.41-1.41-1.79-1.79zm1.79-8.17h2.95v2h-2.95zM12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm-1 13.05h2V22h-2zm-7.45.49 1.41 1.41 1.79-1.8-1.41-1.41z" />
        ) : (
          <path d="M12 2a10 10 0 1 0 10 10A8 8 0 0 1 12 2Z" />
        )}
      </SvgIcon>
    </IconButton>
  </Tooltip>;
}
