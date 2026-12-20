import { createTheme } from "@mui/material/styles";

const sidebar = {
  background: "#151A16", border: "#28332B", text: "#C6CFC8", strongText: "#F4F5F3",
  groupText: "#A7B3A9", hover: "#222B24", ticket: "#F4F5F3",
  ticketText: "#18201A", icon: "#E9F3CE", iconBorder: "#D4E79E", perforation: "#141715",
};

type WorkspaceColors = {
  subtle: string;
  focus: string;
  positiveSurface: string;
  positiveText: string;
  negativeSurface: string;
  negativeText: string;
  backdrop: string;
};

declare module "@mui/material/styles" {
  interface CssThemeVariables { enabled: true }
  interface Palette {
    sidebar: typeof sidebar;
    workspace: WorkspaceColors;
  }
  interface PaletteOptions {
    sidebar?: typeof sidebar;
    workspace?: WorkspaceColors;
  }
}

export const adminThemeStorageKey = "tw_admin_theme";

const primary = { main: "#A5C94B", dark: "#94B83C", contrastText: "#18201A" };

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: "data" },
  colorSchemes: {
    light: {
      palette: {
        primary,
        secondary: { main: "#151A16", contrastText: "#FFFFFF" },
        background: { default: "#F2F4F3", paper: "#FFFFFF" },
        text: { primary: "#18201A", secondary: "#4F5B52" },
        divider: "#D9DEDB",
        sidebar,
        workspace: {
          subtle: "#EEF1EF", focus: "#5B7718", positiveSurface: "#E6F5EC", positiveText: "#14703A",
          negativeSurface: "#FDE9E7", negativeText: "#B42318", backdrop: "rgba(24, 32, 26, 0.45)",
        },
      },
    },
    dark: {
      palette: {
        primary,
        secondary: { main: "#D9E3DB", dark: "#BAC9BD", contrastText: "#18201A" },
        background: { default: "#1A201C", paper: "#242D27" },
        text: { primary: "#EFF4EF", secondary: "#BAC8BD" },
        divider: "#415046",
        sidebar: { ...sidebar, background: "#131814", border: "#313B33" },
        workspace: {
          subtle: "#303D34", focus: "#BBD971", positiveSurface: "#1C3D2A", positiveText: "#A8E2B8",
          negativeSurface: "#492B2A", negativeText: "#FFC4BD", backdrop: "rgba(4, 8, 5, 0.68)",
        },
      },
    },
  },
  typography: {
    fontFamily: '"Google Sans Flex Variable", system-ui, sans-serif',
    h1: {
      fontSize: "1.875rem",
      fontWeight: 650,
      lineHeight: 1.2,
      letterSpacing: "-.025em",
    },
    body2: { fontSize: "0.875rem" },
    button: { fontWeight: 650, textTransform: "none" },
  },
  shape: { borderRadius: 12 },
  spacing: 4,
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        "@media (prefers-reduced-motion: no-preference)": {
          "body, #root header, .MuiPaper-root, .MuiTableCell-root, .MuiTooltip-tooltip, .MuiOutlinedInput-notchedOutline": {
            transition: "background-color 180ms ease, color 180ms ease, border-color 180ms ease",
          },
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 8, minHeight: 36 } },
    },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 8 } } },
    MuiTooltip: {
      styleOverrides: {
        tooltip: ({ theme }) => ({
          backgroundColor: theme.vars.palette.text.primary,
          color: theme.vars.palette.background.paper,
        }),
      },
    },
  },
});
