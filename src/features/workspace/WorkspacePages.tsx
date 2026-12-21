import { Button, Grid, Paper, Stack, Typography } from '@mui/material';
import { AdminIcon } from '../../components/admin/AdminIcon';
import { Link, Navigate } from 'react-router';
import { WEBSITE_ROLES } from '../../constants/roles';
import { useAuth } from '../auth/hooks/useAuth';
import { assignmentColumns, bookingColumns, checkInColumns, customerColumns, quotaColumns, ticketColumns, zoneColumns } from './columns';
import { bookingFigures, gateFigures, MetricsPanel } from './MetricsPanel';
import { ReadDirectory } from './ReadDirectory';
import { Unavailable, WorkspaceLayout } from './WorkspaceLayout';

export function BookingsPage() {
  return <ReadDirectory title="Bookings" pageHeader={{ title: 'Bookings & Orders', exportLabel: 'Export Bookings' }} path="/bookings" columns={bookingColumns}
    filters="bookings" linkedAction={{ label: 'Details', base: '/bookings/' }}
    figures={[[ 'Total Bookings', 'total' ], [ 'Stored Paid', 'paid' ], [ 'Initialisation', 'initialising' ], [ 'Processing', 'processing' ],
      ['Cancelled'], ['Refunded'], ['Partially Refunded'], ['Qualifying Value']]} />;
}

export function CustomersPage() {
  return <ReadDirectory title="Customers" pageHeader={{ title: 'Customers', exportLabel: 'Export Customers' }} path="/customers" columns={customerColumns}
    filters="dates" linkedAction={{ label: 'Profile', base: '/customers/' }}
    figures={[[ 'Linked Customers', 'total' ], [ 'New Customers — Last 7 Days' ], [ 'Active Customers' ], [ 'Repeat Customer Rate' ]]} />;
}

export function InventoryPage() {
  return <WorkspaceLayout title="Tickets & Inventory" sections={[
    { id: 'inventory', label: 'Inventory by Event & Zone', content: <ReadDirectory title="Inventory" path="/inventory" columns={zoneColumns}
      detail="zone" filters="relations" figures={[[ 'Total Capacity', 'capacity' ], [ 'Tickets Sold', 'sold' ],
        [ 'Available Tickets', 'available' ], [ 'Reserved / Hold', 'held' ]]} /> },
    { id: 'tickets', label: 'Issued Tickets', content: <ReadDirectory title="Issued tickets" path="/tickets" columns={ticketColumns} filters="scans" detail="ticket" /> },
    { id: 'complimentary', label: 'Complimentary Allocations', content: <WorkspaceLayout title="Complimentary Allocations" sectionKey="dataset" sections={[
      { id: 'issued', label: 'Issued Tickets', content: <ReadDirectory title="Complimentary tickets" path="/complimentary-allocations" columns={ticketColumns} fixed={{ dataset: 'issued' }} filters="dates" detail="ticket" /> },
      { id: 'balance', label: 'Quota Balances', content: <ReadDirectory title="Quota balances" path="/complimentary-allocations" columns={quotaColumns} fixed={{ dataset: 'balance' }} filters="dates" /> },
      { id: 'history', label: 'Quota History', content: <ReadDirectory title="Quota history" path="/complimentary-allocations" columns={quotaColumns} fixed={{ dataset: 'history' }} filters="dates" /> },
    ]} /> },
    { id: 'alerts', label: 'Inventory Alerts' },
  ]} />;
}

export function GatesPage() {
  return <WorkspaceLayout title="Gate Operations" sections={[
    { id: 'overview', label: 'Overview & Check-in Charts', content: <MetricsPanel path="/gates/summary" figures={gateFigures} /> },
    { id: 'scans', label: 'Scan History', content: <ReadDirectory title="Scan history" path="/gates/check-ins" columns={checkInColumns} filters="scans"
      hint="Latest recorded state per ticket." /> },
    { id: 'staff', label: 'Gate Staff', content: <ReadDirectory title="Event assignments" path="/gates/staff" columns={assignmentColumns} /> },
  ]} />;
}

export function AnalyticsPage() {
  const { user } = useAuth();
  if (user?.role !== WEBSITE_ROLES.SUPER_ADMIN) return <Navigate to="/dashboard" replace />;
  return <WorkspaceLayout title="Platform Analytics" sections={[
    { id: 'business', label: 'Business Overview', content: <MetricsPanel path="/analytics/business" figures={bookingFigures} /> },
    { id: 'financial', label: 'Financial Analytics' },
    { id: 'bookings', label: 'Booking Analytics', content: <MetricsPanel path="/analytics/bookings" figures={bookingFigures} /> },
    { id: 'events', label: 'Event Analytics', content: <MetricsPanel path="/analytics/events" figures={[
      ['Total Events', 'events', '/events'], ['Published Events', 'published', '/events?status=published'],
      ['Draft Events', 'draft', '/events?status=draft'], ['Upcoming Events', 'upcoming'], ['Ongoing Events', 'ongoing'],
    ]} /> },
    { id: 'organizations', label: 'Organization Analytics', content: <MetricsPanel path="/analytics/organizations" dates={false} figures={[
      ['Total Organizations', 'organizations', '/organizations'], ['Active Organizations', 'activeOrganizations', '/organizations?status=active'],
    ]} /> },
    { id: 'customers', label: 'Customer Analytics', content: <MetricsPanel path="/analytics/customers" figures={[['Unique Paid Buyers', 'uniqueCustomers']]} /> },
    { id: 'gates', label: 'Gate Analytics', content: <MetricsPanel path="/analytics/gates" figures={gateFigures} /> },
  ]} />;
}

const unavailableTabs: Record<string, string[]> = {
  'Live Activity': ['Activity Table', 'Chronological Feed'],
  'Financial Management': ['Overview', 'Transactions', 'Collection Models', 'Commissions & Fees', 'Organizer Balances', 'Refunds', 'Payouts',
    'Settlements', 'Reconciliation', 'Financial Settings'],
  'Platform Team': ['Profile', 'Role & Permissions', 'Login History', 'Activity History', 'Security'],
  'Roles & Permissions': ['Overview', 'Permission Matrix', 'Assigned Members', 'Change History'],
  'Support & Chats': ['Inbox', 'Thread'],
};

export function UnavailableModule({ title }: { title: string }) {
  const tabs = unavailableTabs[title];
  if (title === 'Reports & Exports') return <WorkspaceLayout title={title}>
    <Grid container spacing={4}>
      {([['Organizations', '/organizations', 'Organization exports'], ['Bookings & Orders', '/bookings', 'Booking exports'],
        ['Main Dashboard', '/dashboard', 'Dashboard snapshot']] as const).map(([module, path, action]) =>
          <Grid key={path} size={{ xs: 12, sm: 6, lg: 4 }}>
            <Stack component={Paper} elevation={0} spacing={3} sx={{ p: 5, height: '100%' }}>
              <Typography component="h2" variant="subtitle1">{module}</Typography>
              <Button component={Link} to={path} color="secondary" variant="outlined" startIcon={<AdminIcon name="file" />}
                sx={{ alignSelf: 'flex-start' }}>{action}</Button>
            </Stack>
          </Grid>)}
    </Grid>
    <Unavailable />
  </WorkspaceLayout>;
  return <WorkspaceLayout title={title} sections={tabs?.map((label, index) => ({ id: String(index + 1), label }))}>
    {!tabs && <Unavailable />}
  </WorkspaceLayout>;
}
