import { LinearProgress } from "@mui/material";
import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";
import { PageHeader } from "../components/admin/PageHeader";
import { WEBSITE_ROLES } from "../constants/roles";
import { useAuth } from "../features/auth/hooks/useAuth";
import { AdminLayout } from "../layouts/AdminLayout";
import { navigation, type NavigationItem } from "../layouts/navigation";
import { LoginPage } from "../pages/auth/Login";
import { ProtectedRoute } from "./ProtectedRoute";

const DashboardPage = lazy(() =>
  import("../pages/DashboardPage").then((module) => ({
    default: module.DashboardPage,
  })),
);
const OrganizationsPage = lazy(() =>
  import("../features/organizations/OrganizationsPage").then((module) => ({
    default: module.OrganizationsPage,
  })),
);
const UsersPage = lazy(() =>
  import("../features/management/pages/UsersPage").then((module) => ({
    default: module.UsersPage,
  })),
);
const pendingPages = navigation
  .flatMap<NavigationItem>(({ items }) => items)
  .filter(({ path }) => path !== "/dashboard" && path !== "/organizations");

function ModuleTitle({
  title,
  platform,
}: {
  title: string;
  platform: boolean;
}) {
  const { user } = useAuth();
  return !platform || user?.role === WEBSITE_ROLES.SUPER_ADMIN ? (
    <PageHeader title={title} />
  ) : (
    <Navigate to="/dashboard" replace />
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route
            path="dashboard"
            element={
              <Suspense fallback={<LinearProgress />}>
                <DashboardPage />
              </Suspense>
            }
          />
          <Route
            path="organizations/:id?"
            element={
              <Suspense fallback={<LinearProgress />}>
                <OrganizationsPage />
              </Suspense>
            }
          />
          <Route
            path="users"
            element={
              <Suspense fallback={<LinearProgress />}>
                <UsersPage />
              </Suspense>
            }
          />
          {pendingPages.map((page) => (
            <Route
              key={page.path}
              path={page.path.slice(1)}
              element={
                <ModuleTitle title={page.label} platform={"platform" in page} />
              }
            />
          ))}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}
