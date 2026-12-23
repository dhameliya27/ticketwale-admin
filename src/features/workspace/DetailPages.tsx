import {
  Box,
  Button,
  Grid,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { useCallback, useState } from "react";
import {
  Link,
  useNavigate,
  useOutletContext,
  useParams,
  useSearchParams,
} from "react-router";
import { WEBSITE_ROLES } from "../../constants/roles";
import { canVisit, hasPermission } from "../../constants/permissions";
import { ActivityRecords, FinancialRecords, FinanceSummary, GateAssignmentActions } from "./OperationsPages";
import { StaffPage } from "./StaffPage";
import { AdminIcon } from "../../components/admin/AdminIcon";
import { StatusBadge } from "../../components/admin/StatusBadge";
import type { AdminScope } from "../../layouts/AdminLayout";
import { useAuth } from "../auth/hooks/useAuth";
import { eventImageUrl, getEvent, type EventRecord } from "../events/api";
import { useManagementRequest } from "../management/hooks/useManagementRequest";
import { getOrganizer } from "../management/services/managementApi";
import { STATUS_LABELS, type OrganizerRow } from "../management/types";
import { OrganizationsPage } from "../organizations/OrganizationsPage";
import { OrganizerDeleteDrawer } from "../organizations/OrganizerDeleteDrawer";
import { OrganizerLogo } from "../organizations/OrganizerLogo";
import { EventZones } from "../zones/EventZones";
import { getWorkspace, type Metrics, type RecordRow } from "./api";
import {
  bookingColumns,
  checkInColumns,
  staffColumns,
  ticketColumns,
} from "./columns";
import { bookingFigures, MetricsPanel } from "./MetricsPanel";
import {
  localDate,
  ReadDirectory,
  RecordFields,
  type Cell,
  type Column,
} from "./ReadDirectory";
import { LoadingError, WorkspaceLayout } from "./WorkspaceLayout";

const bookingBack = { to: "/bookings", label: "All Bookings & Orders" };
const customerBack = { to: "/customers", label: "All Customers" };
const eventBack = { to: "/events", label: "All Events" };
const orgBack = { to: "/organizations", label: "All Organizations" };
const organizationEventColumns: Column[] = [
  { label: "Event", value: (r) => r.name, to: (r) => "/events/" + r.id },
  { label: "Category", value: (r) => r.category },
  { label: "Event Date", value: (r) => localDate(r.startsAt) },
  { label: "Status", value: (r) => r.status },
];

function Profile({
  children,
  heading,
}: {
  children: React.ReactNode;
  heading?: string;
}) {
  return (
    <Paper elevation={0} sx={{ p: { xs: 4, md: 5 }, height: "100%", minWidth: 0 }}>
      {heading && (
        <Typography
          component="h2"
          variant="subtitle1"
          sx={{ mb: 4 }}
        >
          {heading}
        </Typography>
      )}
      {children}
    </Paper>
  );
}

type OrganizationProfile = OrganizerRow & {
  reference?: string | null;
  createdAt?: string | null;
  address?: string | null;
  description?: string | null;
};

function OrganizationOverview({ record }: { record: OrganizationProfile }) {
  const request = useCallback(
    (signal: AbortSignal) =>
      getWorkspace<Metrics>(
        "/dashboard/summary",
        { organizationId: record.id },
        signal,
      ),
    [record],
  );
  const metrics = useManagementRequest(request);
  return (
    <Stack spacing={3}>
      <Grid container spacing={4}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Profile heading="Organization Profile">
            {record.logo && <Box sx={{ mb: 3 }}><OrganizerLogo reference={record.logo} alt={record.organizationName + " logo"} /></Box>}
            <RecordFields
              boxed
              entries={[
                ["Reference", record.reference],
                ["Account Status", STATUS_LABELS[record.status]],
                ["Contact Person", record.contact_person],
                ["Contact Email", record.contact_email],
                ["Contact Phone", record.contact_phone],
                ["Event Name", record.eventName],
                ["Registered", localDate(record.registration?.registeredAt ?? record.createdAt)],
                ...(record.registration ? [
                  ["Email Verification", record.registration.emailVerified ? "Verified" : "Not verified"] as [string, Cell],
                  ["Mobile Verification", record.registration.phoneVerified ? "Verified" : "Not verified"] as [string, Cell],
                ] : []),
                ["Terms & Conditions", record.t_c],
                ["Notes", record.notes],
                ...(record.address
                  ? [["Address", record.address] as [string, Cell]]
                  : []),
                ...(record.description
                  ? [["Description", record.description] as [string, Cell]]
                  : []),
              ]}
            />
          </Profile>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Profile heading="Activity & Scale Summary">
            <RecordFields
              boxed
              entries={[
                ["Total Events", metrics.loading ? null : metrics.data?.events],
                [
                  "Published Events",
                  metrics.loading ? null : metrics.data?.published,
                ],
                ["Bookings", metrics.loading ? null : metrics.data?.bookings],
                ["GMV", null],
              ]}
            />
          </Profile>
        </Grid>
      </Grid>
      <LoadingError
        loading={metrics.loading}
        error={metrics.error}
        retry={metrics.refresh}
      />
    </Stack>
  );
}

function OrganizationDetails() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const { selected, setSelected, refreshOrganizations } = useOutletContext<AdminScope>();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const outside = Boolean(selected && selected.id !== id);
  const request = useCallback(
    (signal: AbortSignal) =>
      outside
        ? Promise.resolve(null)
        : (getOrganizer(id, signal) as Promise<OrganizationProfile>),
    [id, outside],
  );
  const result = useManagementRequest(request);
  const record = result.data;
  return (
    <WorkspaceLayout
      title={record?.organizationName ?? "Organization"}
      description={record?.reference ?? undefined}
      back={orgBack}
      actions={
        record && (
          <>
            <Button
              onClick={result.refresh}
              color="secondary"
              variant="outlined"
              loading={result.loading}
              startIcon={<AdminIcon name="refresh" />}
            >
              Refresh
            </Button>
            <Button
              component={Link}
              to={"/organizations?view=" + id}
              color="secondary"
              variant="outlined"
            >
              View Organizer
            </Button>
            {user?.role === WEBSITE_ROLES.SUPER_ADMIN && (
              <><Button
                component={Link}
                to={"/organizations?edit=" + id}
                variant="contained"
              >
                Edit Organizer
              </Button>
              <Button color="error" variant="outlined" startIcon={<AdminIcon name="delete" />} onClick={() => setDeleting(true)}>Delete Organizer</Button></>
            )}
          </>
        )
      }
      sections={
        (record && [
          {
            id: "overview",
            label: "Overview",
            content: <OrganizationOverview record={record} />,
          },
          {
            id: "events",
            label: "Events",
            content: (
              <ReadDirectory
                title="Organization events"
                path="/events"
                columns={organizationEventColumns}
                fixed={{ organizationId: id }}
              />
            ),
          },
          { id: "financials", label: "Financials", content: <Stack spacing={4}><FinanceSummary fixed={{ organizationId: id }} />
            <FinancialRecords fixed={{ organizationId: id }} /></Stack> },
          {
            id: "team",
            label: "Team",
            content: (
              <Stack spacing={4}><StaffPage mode="members" organizationId={id} /><ReadDirectory
                title="Organization staff"
                path={"/organizers/" + id + "/team"}
                columns={staffColumns}
                fixed={{ organizationId: id }}
              /></Stack>
            ),
          },
          {
            id: "bookings",
            label: "Bookings",
            content: (
              <ReadDirectory
                title="Organization bookings"
                path="/bookings"
                columns={bookingColumns}
                filters="bookings"
                fixed={{ organizationId: id }}
              />
            ),
          },
          { id: "activity", label: "Activity", content: <ActivityRecords fixed={{ organizationId: id }} /> },
          { id: "configuration", label: "Configuration", content: <OrganizationOverview record={record} /> },
        ].filter(section => !user?.delegated || section.id === "overview" || hasPermission(user, ({
          events: "events.view", financials: "finance.view", bookings: "bookings.view", activity: "activity.view",
        } as Record<string, string>)[section.id]))) ||
        undefined
      }
    >
      <LoadingError
        loading={result.loading}
        error={
          outside ? "Organization unavailable in this selection." : result.error
        }
        retry={result.refresh}
      />
      {deleting && user?.role === WEBSITE_ROLES.SUPER_ADMIN && <OrganizerDeleteDrawer id={id} onClose={() => setDeleting(false)} onDeleted={() => {
        if (selected?.id === id) setSelected(null);
        refreshOrganizations();
        navigate("/organizations", { replace: true, state: { organizerDeleted: true } });
      }} />}
    </WorkspaceLayout>
  );
}

export function OrganizationsWorkspace() {
  const { user } = useAuth();
  const { id } = useParams();
  const [params] = useSearchParams();
  if (user?.delegated && !id) return <ReadDirectory title="Organizations" path="/organizers" columns={[
    { label: "Organization", value: row => row.name, to: row => "/organizations/" + row.id },
    { label: "Status", value: row => row.status, status: true },
  ]} linkedAction={{ label: "View", base: "/organizations/" }} pageHeader={{ title: "Organizations", exportLabel: "Export Organizations" }} />;
  return id && !params.has("edit") && !params.has("view") ? (
    <OrganizationDetails />
  ) : (
    <OrganizationsPage />
  );
}

function EventOverview({ event }: { event: EventRecord }) {
  const image = eventImageUrl(event.mainImage);
  const gallery = eventImageUrl(event.galleryImage);
  return (
    <Grid container spacing={4}>
      <Grid size={{ xs: 12, md: 7 }}>
        <Profile heading="Event Overview">
          {(image || gallery) && (
          <Stack direction="row" spacing={2} sx={{ flexWrap: "wrap", mb: 4 }}>
            {image && (
              <Box
                component="img"
                src={image}
                alt={event.name}
                sx={{
                  width: 120,
                  aspectRatio: "4/5",
                  objectFit: "cover",
                  borderRadius: "8px",
                }}
              />
            )}
            {gallery && (
              <Box
                component="img"
                src={gallery}
                alt={event.name + " gallery image"}
                sx={{
                  width: { xs: "100%", sm: 240 },
                  aspectRatio: "16/9",
                  objectFit: "cover",
                  borderRadius: "8px",
                }}
              />
            )}
          </Stack>
        )}
        <RecordFields boxed
          entries={[
            ["Event", event.name],
            ["Category", event.category],
            ["Organization", event.organization],
            ["Status", event.status],
            ["Venue", event.venueName],
            ["City", event.city],
            ["State", event.state],
            ["Address", event.address],
            ["Location", event.locationLink],
          ]}
        />
        <Typography
          variant="body2"
          sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", mt: 3 }}
        >
          {event.description}
        </Typography>
        </Profile>
      </Grid>
      <Grid size={{ xs: 12, md: 5 }}>
        <Profile heading="Schedule & Booking">
          <RecordFields boxed entries={[
            ["Event Starts (IST)", localDate(event.startsAt)],
            ["Event Ends (IST)", localDate(event.endsAt)],
            ["Booking Starts (IST)", localDate(event.bookingStartsAt)],
            ["Booking Ends (IST)", localDate(event.bookingEndsAt)],
            ["Refund Policy", event.refundPolicy],
          ]} />
        </Profile>
      </Grid>
    </Grid>
  );
}

function EventTypes({
  id,
  organizationId,
}: {
  id: string;
  organizationId?: string;
}) {
  const [params, setParams] = useSearchParams();
  const rawPage = Number(params.get("typePage") ?? "1");
  const page =
    Number.isInteger(rawPage) && rawPage > 0 && rawPage <= 100000 ? rawPage : 1;
  const load = useCallback(
    (signal: AbortSignal) =>
      getWorkspace<{ items: RecordRow[]; total: number }>(
        "/events/" + id + "/zones",
        { page, pageSize: 10, organizationId },
        signal,
      ),
    [id, organizationId, page],
  );
  const data = useManagementRequest(load);
  const change = (step: number) => {
    const next = new URLSearchParams(params);
    next.set("typePage", String(page + step));
    setParams(next, { replace: true });
  };
  return (
    <Stack spacing={3}>
      <LoadingError
        loading={data.loading}
        error={data.error}
        retry={data.refresh}
      />
      {data.data?.items.map((zone) => (
        <Profile key={zone.id}>
          <Typography variant="h6">{zone.name}</Typography>
          {zone.types?.length ? (
            <Stack spacing={3} sx={{ mt: 2 }}>
              {zone.types.map((type) => (
                <Box
                  key={type.id}
                  sx={{ borderTop: 1, borderColor: "divider", pt: 3 }}
                >
                  <Typography variant="subtitle2" sx={{ mb: 2 }}>
                    {type.name}
                  </Typography>
                  <RecordFields
                    entries={[
                      ["Ticket Type", type.type],
                      ["Stored Price", type.price],
                      ["Capacity", type.capacity],
                      ["Sold", type.sold],
                      ["Reserved", type.held],
                      ["Available", type.available],
                      ["Sale Starts", localDate(type.bookingStart)],
                      ["Sale Ends", localDate(type.bookingEnd)],
                      ["Persons per Ticket", type.personsPerTicket],
                      ["Enabled", type.enabled == null ? null : type.enabled ? "Yes" : "No"],
                      ["Active", type.active == null ? null : type.active ? "Yes" : "No"],
                      ...(type.seasonWindow ? [
                        ["Season Starts", localDate(type.seasonWindow.validFrom)],
                        ["Season Ends", localDate(type.seasonWindow.validUntil)],
                      ] as [string, Cell][] : []),
                    ]}
                  />
                </Box>
              ))}
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No matching records.
            </Typography>
          )}
        </Profile>
      ))}
      {data.data && (
        <>
          {!data.data.items.length && (
            <Typography variant="body2">No matching records.</Typography>
          )}
          <Stack
            direction="row"
            spacing={1}
            sx={{ justifyContent: "flex-end" }}
          >
            <Button disabled={page <= 1} onClick={() => change(-1)}>
              Previous zones
            </Button>
            <Button
              disabled={page * 10 >= data.data.total}
              onClick={() => change(1)}
            >
              Next zones
            </Button>
          </Stack>
        </>
      )}
    </Stack>
  );
}

export function EventDetailsPage() {
  const { user } = useAuth();
  const { id = "" } = useParams();
  const { selected } = useOutletContext<AdminScope>();
  const request = useCallback(
    (signal: AbortSignal) => getEvent(id, signal),
    [id],
  );
  const result = useManagementRequest(request);
  const outside = Boolean(
    selected && result.data && selected.id !== result.data.organizationId,
  );
  const event = outside ? undefined : result.data;
  const filter = { eventId: id };
  return (
    <WorkspaceLayout
      title={event?.name ?? "Event"}
      back={eventBack}
      actions={
        event && hasPermission(user, "events.edit") && (
          <Button
            component={Link}
            to={"/events?edit=" + id}
            variant="contained"
          >
            Edit Event
          </Button>
        )
      }
      sections={
        event && [
          {
            id: "overview",
            label: "Overview",
            content: <EventOverview event={event} />,
          },
          {
            id: "zones",
            label: "Zones & Inventory",
            content: <EventZones key={event.id} event={event} onChanged={result.refresh} />,
          },
          {
            id: "categories",
            label: "Ticket Categories",
            content: <EventTypes id={id} organizationId={selected?.id} />,
          },
          {
            id: "bookings",
            label: "Bookings",
            content: (
              <ReadDirectory
                title="Event bookings"
                path="/bookings"
                columns={bookingColumns}
                filters="bookings"
                fixed={filter}
              />
            ),
          },
          {
            id: "analytics",
            label: "Sales Analytics",
            content: (
              <MetricsPanel
                path={"/events/" + id + "/metrics"}
                figures={bookingFigures}
                fixed={filter}
              />
            ),
          },
          { id: "financials", label: "Financial Overview", content: <Stack spacing={4}><FinanceSummary fixed={filter} />
            <FinancialRecords fixed={filter} /></Stack> },
          {
            id: "checkins",
            label: "Gate & Check-ins",
            content: (
              <Stack spacing={4}>
                <ReadDirectory
                  title="Recorded check-ins"
                  path="/gates/check-ins"
                  columns={checkInColumns}
                  fixed={filter}
                  filters="scans"
                  hint="Latest recorded state per ticket."
                />
                {event.organizationId && <GateAssignmentActions eventId={id} organizationId={event.organizationId} />}
              </Stack>
            ),
          },
          { id: "activity", label: "Activity", content: <ActivityRecords fixed={filter} /> },
        ].filter(section => section.id === "overview" || hasPermission(user, ({
          zones: "zones.view", categories: "zones.view", bookings: "bookings.view", analytics: "analytics.view",
          financials: "finance.view", checkins: "gates.view", activity: "activity.view",
        } as Record<string, string>)[section.id]))
      }
    >
      <LoadingError
        loading={result.loading}
        error={
          outside
            ? "Event unavailable in this organization selection."
            : result.error
        }
        retry={result.refresh}
      />
    </WorkspaceLayout>
  );
}

export function BookingDetailsPage() {
  const { user } = useAuth();
  const { id = "" } = useParams();
  const { selected } = useOutletContext<AdminScope>();
  const request = useCallback(
    (signal: AbortSignal) =>
      getWorkspace<RecordRow>(
        "/bookings/" + id,
        { organizationId: selected?.id },
        signal,
      ),
    [id, selected?.id],
  );
  const result = useManagementRequest(request);
  const record = result.data;
  return (
    <WorkspaceLayout
      title={record?.reference ?? "Booking Details"}
      back={bookingBack}
      actions={record?.paymentStatus && <StatusBadge tone={record.paymentStatus === "paid" ? "positive" : "neutral"}>{record.paymentStatus}</StatusBadge>}
    >
      <LoadingError
        loading={result.loading}
        error={result.error}
        retry={result.refresh}
      />
      {record && (
        <>
          <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 7 }}><Profile heading="Summary">
            <Stack spacing={3}>
              <RecordFields
                boxed
                entries={[
                  ["Booking Ref", record.reference],
                  ["Customer", record.customer?.name],
                  ["Email", record.customer?.email],
                  ["Phone", record.customer?.phone],
                  ["Organization", record.organization],
                  ["Event", record.event],
                  ["Zone", record.zone],
                  ["Ticket Qty", record.quantity],
                  ["Booking Date", localDate(record.createdAt)],
                  ["Booking Status", record.bookingStatus],
                  ["Stored Payment Status", record.paymentStatus],
                ]}
              />
              <Stack direction="row" spacing={2} sx={{ flexWrap: "wrap" }}>
                {canVisit(user, "/events/" + record.eventId) && <Button component={Link} to={"/events/" + record.eventId}>
                  Open Event
                </Button>}
                {record.customer && canVisit(user, "/customers/" + record.customer.id) && (
                  <Button
                    component={Link}
                    to={"/customers/" + record.customer.id}
                  >
                    Open Customer
                  </Button>
                )}
              </Stack>
            </Stack>
          </Profile></Grid>
          <Grid size={{ xs: 12, md: 5 }}><Profile heading="Price Breakdown & Collection">
            <Stack spacing={2}>
              <RecordFields
                boxed
                entries={[
                  ["Gross Amount", record.amount],
                  ["Currency", record.currency],
                  ["Subtotal", record.subtotal],
                  ["Convenience Fee", record.fees],
                  ["Tax", record.tax],
                  ["Discount", record.discount],
                ]}
              />
              {record.lines?.map((line, index) => (
                <RecordFields
                  key={index}
                  entries={[
                    ["Ticket Type", line.category],
                    ["Ordered Quantity", line.quantity],
                    ["Persons per Ticket", line.personsPerTicket],
                    ["Stored Unit Price", line.price],
                  ]}
                />
              ))}
            </Stack>
          </Profile></Grid>
          {hasPermission(user, "finance.view") && <Grid size={12}><Profile heading="Payment Records">
            <FinancialRecords fixed={{ bookingId: id, eventId: record.eventId }} />
          </Profile></Grid>}
          </Grid>
          {hasPermission(user, "tickets.view") && <ReadDirectory
            title="Issued tickets and entry"
            path={"/bookings/" + id + "/tickets"}
            columns={ticketColumns}
            detail="ticket"
            hint="Latest recorded entry state for linked tickets."
          />}
        </>
      )}
    </WorkspaceLayout>
  );
}

export function CustomerDetailsPage() {
  const { id = "" } = useParams();
  const { selected } = useOutletContext<AdminScope>();
  const path = "/customers/" + id;
  const request = useCallback(
    (signal: AbortSignal) =>
      getWorkspace<RecordRow>(path, { organizationId: selected?.id }, signal),
    [path, selected?.id],
  );
  const result = useManagementRequest(request);
  const record = result.data;
  return (
    <WorkspaceLayout
      title={record?.name ?? "Customer Profile"}
      back={customerBack}
      sections={
        record && [
          {
            id: "profile",
            label: "Profile",
            content: (
              <Profile heading="Customer Profile">
                <RecordFields
                  boxed
                  entries={[
                    ["Customer", record.name],
                    ["Email", record.email],
                    ["Phone", record.phone],
                    ["Bookings", record.bookings],
                    ["Tickets", record.tickets],
                    ["Last Booking", localDate(record.lastBookingAt)],
                  ]}
                />
              </Profile>
            ),
          },
          {
            id: "bookings",
            label: "Bookings",
            content: (
              <ReadDirectory
                title="Customer bookings"
                path={path + "/bookings"}
                columns={bookingColumns}
                filters="bookings"
              />
            ),
          },
          {
            id: "tickets",
            label: "Tickets",
            content: (
              <ReadDirectory
                title="Customer tickets"
                path={path + "/tickets"}
                columns={ticketColumns}
                detail="ticket"
                filters="scans"
              />
            ),
          },
          { id: "financials", label: "Financial History" },
          { id: "activity", label: "Activity" },
        ]
      }
    >
      <LoadingError
        loading={result.loading}
        error={result.error}
        retry={result.refresh}
      />
    </WorkspaceLayout>
  );
}
