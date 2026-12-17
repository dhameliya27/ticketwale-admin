import { Route, Routes } from 'react-router';
import { AdminLayout } from '../layouts/AdminLayout';
import { OverviewPage } from '../pages/OverviewPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<OverviewPage />} />
      </Route>
    </Routes>
  );
}
