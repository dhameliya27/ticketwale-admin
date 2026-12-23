import { LinearProgress } from "@mui/material";
import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";
import { AdminLayout } from "../layouts/AdminLayout";
import { dashboardPath, organizationsPath, usersPath } from "../layouts/navigation";
import { LoginPage } from "../pages/auth/Login";
import { ProtectedRoute } from "./ProtectedRoute";

const DashboardPage = lazy(() =>
  import("../pages/DashboardPage").then((module) => ({
    default: module.DashboardPage,
  })),
);
const OrganizationsPage = lazy(() => import("../features/workspace/DetailPages").then((m) => ({ default: m.OrganizationsWorkspace })));
const EventDetails = lazy(() => import("../features/workspace/DetailPages").then((m) => ({ default: m.EventDetailsPage })));
const BookingDetails = lazy(() => import("../features/workspace/DetailPages").then((m) => ({ default: m.BookingDetailsPage })));
const CustomerDetails = lazy(() => import("../features/workspace/DetailPages").then((m) => ({ default: m.CustomerDetailsPage })));
const BookingsPage = lazy(() => import("../features/workspace/WorkspacePages").then((m) => ({ default: m.BookingsPage })));
const CustomersPage = lazy(() => import("../features/workspace/WorkspacePages").then((m) => ({ default: m.CustomersPage })));
const InventoryPage = lazy(() => import("../features/workspace/WorkspacePages").then((m) => ({ default: m.InventoryPage })));
const GatesPage = lazy(() => import("../features/workspace/WorkspacePages").then((m) => ({ default: m.GatesPage })));
const AnalyticsPage = lazy(() => import("../features/workspace/WorkspacePages").then((m) => ({ default: m.AnalyticsPage })));
const operationsPages = () => import("../features/workspace/OperationsPages");
const FinancePage = lazy(() => operationsPages().then(m => ({ default: m.FinancePage })));
const LiveActivityPage = lazy(() => operationsPages().then(m => ({ default: m.ActivityPage })));
const AlertsPage = lazy(() => operationsPages().then(m => ({ default: () => <m.ActivityPage alerts /> })));
const ReportsPage = lazy(() => operationsPages().then(m => ({ default: m.ReportsPage })));
const TicketDetails = lazy(() => operationsPages().then(m => ({ default: m.TicketDetailsPage })));
const RolesPage = lazy(() => import("../features/workspace/StaffPage").then(m => ({ default: () => <m.StaffPage mode="roles" /> })));
const TeamPage = lazy(() => import("../features/workspace/StaffPage").then(m => ({ default: () => <m.StaffPage mode="members" /> })));
const SupportPage = lazy(() => import("../features/workspace/InboxPage").then(m => ({ default: m.InboxPage })));
const NotificationsPage = lazy(() => import("../features/workspace/InboxPage").then(m => ({ default: () => <m.InboxPage notifications /> })));
const UsersPage = lazy(() =>
  import("../features/management/pages/UsersPage").then((module) => ({
    default: module.UsersPage,
  })),
);
const EventsPage = lazy(() => import("../features/events/EventsPage").then(({ EventsPage }) => ({ default: EventsPage })));
const CategoriesPage = lazy(() => import("../features/events/CategoriesPage").then(({ CategoriesPage }) => ({ default: CategoriesPage })));
const TicketCategoriesPage = lazy(() => import("../features/zones/TicketCategoriesPage").then(({ TicketCategoriesPage }) => ({ default: TicketCategoriesPage })));
const PromoCodesPage = lazy(() => import("../features/promoCodes/PromoCodesPage").then(({ PromoCodesPage }) => ({ default: PromoCodesPage })));
const workspaceRoutes = [
  ["events/:id", EventDetails], ["bookings", BookingsPage], ["bookings/:id", BookingDetails],
  ["customers", CustomersPage], ["customers/:id", CustomerDetails], ["tickets", InventoryPage],
  ["gate-operations", GatesPage], ["platform-analytics", AnalyticsPage],
  ["financial-management", FinancePage], ["live-activity", LiveActivityPage], ["alerts", AlertsPage], ["reports", ReportsPage],
  ["tickets/:id", TicketDetails], ["roles-permissions", RolesPage], ["platform-team", TeamPage],
  ["support", SupportPage], ["notifications", NotificationsPage],
] as const;
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route
            path={dashboardPath.slice(1)}
            element={
              <Suspense fallback={<LinearProgress />}>
                <DashboardPage />
              </Suspense>
            }
          />
          <Route
            path={organizationsPath.slice(1) + "/:id?"}
            element={
              <Suspense fallback={<LinearProgress />}>
                <OrganizationsPage />
              </Suspense>
            }
          />
          <Route
            path={usersPath.slice(1)}
            element={
              <Suspense fallback={<LinearProgress />}>
                <UsersPage />
              </Suspense>
            }
          />
          <Route path="events" element={<Suspense fallback={<LinearProgress />}><EventsPage /></Suspense>} />
          <Route path="master/event-categories" element={<Suspense fallback={<LinearProgress />}><CategoriesPage /></Suspense>} />
          <Route path="master/ticket-categories" element={<Suspense fallback={<LinearProgress />}><TicketCategoriesPage /></Suspense>} />
          <Route path="master/promo-codes" element={<Suspense fallback={<LinearProgress />}><PromoCodesPage /></Suspense>} />
          {workspaceRoutes.map(([path, Component]) => (
            <Route key={path} path={path} element={<Suspense fallback={<LinearProgress />}><Component /></Suspense>} />
          ))}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}
