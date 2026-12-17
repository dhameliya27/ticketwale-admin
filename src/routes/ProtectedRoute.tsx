import { Box, CircularProgress } from "@mui/material";
import { Navigate, Outlet } from "react-router";
import { useAuth } from "../features/auth/hooks/useAuth";

export function ProtectedRoute() {
  const { checking, user } = useAuth();

  if (checking) {
    return (
      <Box
        component="main"
        sx={{ minHeight: "100dvh", display: "grid", placeItems: "center" }}
      >
        <CircularProgress aria-label="Checking your session" />
      </Box>
    );
  }

  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
