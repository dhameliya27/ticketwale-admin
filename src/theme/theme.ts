import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    primary: { main: '#A5C94B', dark: '#94B83C', contrastText: '#18201A' },
    secondary: { main: '#151A16', contrastText: '#FFFFFF' },
    background: { default: '#F2F4F3', paper: '#FFFFFF' },
    text: { primary: '#18201A', secondary: '#4F5B52' },
    divider: '#D9DEDB',
  },
  typography: {
    fontFamily: '"Google Sans Flex Variable", system-ui, sans-serif',
    h1: { fontSize: '2rem', fontWeight: 650, lineHeight: 1.2 },
    button: { fontWeight: 650, textTransform: 'none' },
  },
  shape: { borderRadius: 12 },
  spacing: 4,
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
  },
});
