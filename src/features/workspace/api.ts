import { websiteApiPath } from '../../config/api';
import { request } from '../../services/apiClient';

export type Search = Record<string, string | number | undefined>;
export type Party = { id: string; name: string | null; email: string | null; phone: string | null };
export type TicketType = {
  id: string; name?: string; type?: string | null; price?: number | null; capacity?: number | null; sold?: number | null;
  available?: number | null; held?: number | null; bookingStart?: string | null; bookingEnd?: string | null;
  personsPerTicket?: number | null; active?: boolean | null; enabled?: boolean | null; season?: boolean | null;
  seasonWindow?: { validFrom: string | null; validUntil: string | null } | null;
};
export type RecordRow = {
  id: string; reference?: string | null; name?: string; customer?: Party | null;
  email?: string | null; phone?: string | null;
  organizationId?: string; organization?: string | null; eventId?: string; event?: string; zoneId?: string; zone?: string;
  categoryId?: string | null; category?: string | null; createdAt?: string | null; eventDate?: string | null; lastBookingAt?: string | null;
  bookingId?: string | null; bookingReference?: string | null; parentTicketId?: string | null;
  quantity?: number | null; amount?: number | null; currency?: string | null; bookingStatus?: string | null; paymentStatus?: string | null; lines?: TicketTypeLine[];
  tickets?: number; bookings?: number; free?: boolean; status?: string | null; scanStatus?: string | null; scannedAt?: string | null;
  capacity?: number | null; sold?: number | null; available?: number | null; held?: number | null; types?: TicketType[];
  action?: string | null; holder?: string; previous?: number | null; next?: number | null;
  operator?: string | null; legacyRole?: string; active?: boolean; startsAt?: string; endsAt?: string;
  target?: string | null; verifiedAmount?: number | null; refundAmount?: number | null;
  paymentId?: string; orderId?: string; method?: string | null; paidAt?: string | null; refundedAt?: string | null;
  subtotal?: number | null; tax?: number | null; fees?: number | null; discount?: number | null;
};
export type TicketTypeLine = { categoryId: string | null; category: string | null; quantity: number | null;
  personsPerTicket?: number | null; price?: number | null };
export type Page = { items: RecordRow[]; page: number; pageSize: number; total: number; summary?: Record<string, number | null> };
export type MetricValues = {
  organizations?: number; activeOrganizations?: number; events?: number; published?: number; draft?: number; upcoming?: number; ongoing?: number; completed?: number;
  bookings?: number; paid?: number; purchasedUnits?: number | null; uniqueCustomers?: number; observedScans?: number; terminalScans?: number;
  grossBookingValue?: number | null; verifiedRevenue?: number; verifiedPayments?: number; payments?: number; recordedRefunds?: number;
  returningCustomers?: number;
};
export type Metrics = MetricValues & {
  trend: (MetricValues & { date: string })[]; coverage: { policy: string; completeness: string };
  topEvents?: { id: string; name: string; organization: string; purchasedUnits: number }[];
  statuses?: { _id: string | null; records: number }[];
  methods?: { _id: string | null; records: number; verifiedRevenue: number }[];
  financialEvents?: { _id: string; label: string; verifiedRevenue: number }[];
  financialOrganizations?: { _id: string; label: string; verifiedRevenue: number }[];
  zoneSales?: { _id: string; name: string; units: number }[];
  categorySales?: { _id: string; name: string; zone: string; units: number }[];
};

export function getWorkspace<T>(path: string, search: Search, signal?: AbortSignal) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  return request<T>(websiteApiPath + path + (params.size ? '?' + params : ''), { signal });
}
