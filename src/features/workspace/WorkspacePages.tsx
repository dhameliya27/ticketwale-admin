import { assignmentColumns, bookingColumns, checkInColumns, customerColumns, quotaColumns, ticketColumns, zoneColumns } from './columns';
import { bookingFigures, gateFigures, MetricsPanel } from './MetricsPanel';
import { ReadDirectory } from './ReadDirectory';
import { WorkspaceLayout } from './WorkspaceLayout';
import { ActivityRecords, FinanceSummary } from './OperationsPages';
import { hasPermission } from '../../constants/permissions';
import { useAuth } from '../auth/hooks/useAuth';

export function BookingsPage() {
  return <ReadDirectory title="Bookings" pageHeader={{ title: 'Bookings & Orders', exportLabel: 'Export Bookings' }} path="/bookings" columns={bookingColumns}
    filters="bookings" linkedAction={{ label: 'Details', base: '/bookings/' }}
    figures={[[ 'Total Bookings', 'total' ], [ 'Stored Paid', 'paid' ], [ 'Initialisation', 'initialising' ], [ 'Processing', 'processing' ],
      ['Expired', 'expired'], ['Payment Under Review', 'review']]} />;
}

export function CustomersPage() {
  return <ReadDirectory title="Customers" pageHeader={{ title: 'Customers', exportLabel: 'Export Customers' }} path="/customers" columns={customerColumns}
    filters="dates" linkedAction={{ label: 'Profile', base: '/customers/' }}
    figures={[[ 'Linked Customers', 'total' ]]} />;
}

export function InventoryPage() {
  const { user } = useAuth();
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
    { id: 'alerts', label: 'Inventory Alerts', content: <ActivityRecords alerts fixed={{ kind: 'Inventory exhausted' }} /> },
  ].filter(item => item.id !== 'complimentary' || !user?.delegated)
    .filter(item => hasPermission(user, ({ inventory: 'inventory.view', tickets: 'tickets.view',
      complimentary: 'tickets.view', alerts: 'alerts.view' } as Record<string, string>)[item.id]))} />;
}

export function GatesPage() {
  const { user } = useAuth();
  return <WorkspaceLayout title="Gate Operations" sections={[
    { id: 'overview', label: 'Overview & Check-in Charts', content: <MetricsPanel path="/gates/summary" figures={gateFigures} /> },
    { id: 'scans', label: 'Scan History', content: <ReadDirectory title="Scan history" path="/gates/check-ins" columns={checkInColumns} filters="scans"
      hint="Latest recorded state per ticket." /> },
    { id: 'staff', label: 'Gate Staff', content: <ReadDirectory title="Event assignments" path="/gates/staff"
      columns={assignmentColumns} filters={user?.delegated?.events ? 'events' : undefined} /> },
  ]} />;
}

export function AnalyticsPage() {
  const { user } = useAuth();
  return <WorkspaceLayout title="Platform Analytics" sections={[
    { id: 'business', label: 'Business Overview', content: <MetricsPanel path="/analytics/business" figures={bookingFigures} /> },
    { id: 'financial', label: 'Financial Analytics', content: <FinanceSummary /> },
    { id: 'bookings', label: 'Booking Analytics', content: <MetricsPanel path="/analytics/bookings" figures={bookingFigures} /> },
    { id: 'events', label: 'Event Analytics', content: <MetricsPanel path="/analytics/events" figures={[
      ['Total Events', 'events', '/events'], ['Published Events', 'published', '/events?status=published'],
      ['Draft Events', 'draft', '/events?status=draft'], ['Upcoming Events', 'upcoming'], ['Ongoing Events', 'ongoing'], ['Completed Events', 'completed'],
    ]} /> },
    { id: 'organizations', label: 'Organization Analytics', content: <MetricsPanel path="/analytics/organizations" dates={false} figures={[
      ['Total Organizations', 'organizations', '/organizations'], ['Active Organizations', 'activeOrganizations', '/organizations?status=active'],
    ]} /> },
    { id: 'customers', label: 'Customer Analytics', content: <MetricsPanel path="/analytics/customers" figures={[
      ['Unique Paid Buyers', 'uniqueCustomers'], ['Returning Paid Buyers', 'returningCustomers'],
    ]} /> },
    { id: 'gates', label: 'Gate Analytics', content: <MetricsPanel path="/analytics/gates" figures={gateFigures} /> },
  ].filter(item => item.id !== 'financial' || hasPermission(user, 'finance.view'))} />;
}
