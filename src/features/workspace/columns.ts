import { localDate, type Column } from './ReadDirectory';

export const organizationColumn: Column = { label: 'Organization', value: (r) => r.organization, to: (r) => r.organizationId && '/organizations/' + r.organizationId };
const event: Column = { label: 'Event', value: (r) => r.event, to: (r) => r.eventId && '/events/' + r.eventId };
const eventOrganization: Column = { ...event, label: 'Event / Organizer', secondary: (r) => r.organization };
const customer: Column = { label: 'Customer', value: (r) => r.customer?.name, to: (r) => r.customer && '/customers/' + r.customer.id || undefined };
const quantity: Column = { label: 'Qty', value: (r) => r.quantity };
const booking: Column = { label: 'Booking Ref', value: (r) => r.bookingReference, to: (r) => r.bookingId ? '/bookings/' + r.bookingId : undefined };
const zone: Column = { label: 'Zone / Category', value: (r) => [r.zone, r.category].filter(Boolean).join(' / ') || r.name };
const bookedDate: Column = { label: 'Booking Date', value: (r) => localDate(r.createdAt) };

export const bookingColumns: Column[] = [
  { label: 'Booking Ref', value: (r) => r.reference ?? 'View booking', to: (r) => '/bookings/' + r.id },
  { ...customer, secondary: (r) => r.customer?.email }, eventOrganization, quantity, { label: 'Gross Amount', value: (r) => r.amount },
  { label: 'Collection Model', value: () => null },
  { label: 'Payment Status', value: (r) => r.paymentStatus, status: true },
  { label: 'Booking Status', value: (r) => r.bookingStatus, status: true }, bookedDate,
];
export const customerColumns: Column[] = [
  { label: 'Customer', value: (r) => r.name ?? 'View customer', to: (r) => '/customers/' + r.id },
  { label: 'Email', value: (r) => r.customer?.email ?? r.email }, { label: 'Phone', value: (r) => r.customer?.phone ?? r.phone },
  { label: 'City / Country', value: () => null },
  { label: 'Bookings', value: (r) => r.bookings }, { label: 'Tickets', value: (r) => r.tickets },
  { label: 'Qualifying Spend', value: () => null },
  { label: 'Last Booking', value: (r) => localDate(r.lastBookingAt) },
  { label: 'Status', value: () => null },
];
export const zoneColumns: Column[] = [
  eventOrganization, { label: 'Zone', value: (r) => r.name },
  { label: 'Category', value: (r) => r.types?.map((type) => type.name).filter(Boolean).join(', ') || null },
  { label: 'Capacity', value: (r) => r.capacity }, { label: 'Sold', value: (r) => r.sold },
  { label: 'Reserved', value: (r) => r.held }, { label: 'Available', value: (r) => r.available },
  { label: 'Free', value: () => null }, { label: 'Sell-Through', value: () => null },
  { label: 'Status', value: (r) => r.status, status: true },
];
export const ticketColumns: Column[] = [
  { label: 'Ticket Ref', value: (r) => r.reference }, booking, customer, event, zone,
  { label: 'Price', value: () => null },
  { label: 'Issued Date', value: (r) => localDate(r.createdAt) },
  { label: 'Ticket Status', value: (r) => r.status, status: true }, { label: 'Check-in Status', value: (r) => r.scanStatus, status: true },
  { label: 'Issue Type', value: (r) => r.parentTicketId ? 'Split' : r.free ? 'Complimentary' : 'Original' },
];
export const checkInColumns: Column[] = [
  { label: 'Scan Ref', value: () => null }, { label: 'Ticket Ref', value: (r) => r.reference }, booking,
  { ...event, label: 'Event / Zone', secondary: (r) => r.zone },
  { label: 'Gate / Operator', value: (r) => r.operator }, { label: 'Result', value: (r) => r.scanStatus, status: true },
  { label: 'Timestamp', value: (r) => localDate(r.scannedAt) },
];
export const staffColumns: Column[] = [
  { label: 'Name', value: (r) => r.name }, { label: 'Legacy Role', value: (r) => r.legacyRole },
  { label: 'Account Status', value: (r) => typeof r.active === 'boolean' ? r.active ? 'Active' : 'Disabled' : null },
];
export const assignmentColumns: Column[] = [...staffColumns, event, organizationColumn,
  { label: 'Assigned On', value: (r) => localDate(r.createdAt) },
];
export const quotaColumns: Column[] = [
  event, zone, { label: 'Recipient', value: (r) => r.holder }, { label: 'Action', value: (r) => r.action },
  { label: 'Current Quota', value: (r) => r.quantity }, { label: 'Previous Quota', value: (r) => r.previous },
  { label: 'New Quota', value: (r) => r.next }, { label: 'Date', value: (r) => localDate(r.createdAt) },
];
