import {
  Alert,
  Button,
  IconButton,
  LinearProgress,
  MenuItem,
  Snackbar,
  Stack,
  Switch,
  FormControlLabel,
  TableCell,
  TableRow,
  TextField,
  Tooltip,
} from "@mui/material";
import { useCallback, useState, type FormEvent } from "react";
import { AdminIcon } from "../../components/admin/AdminIcon";
import { PageHeader } from "../../components/admin/PageHeader";
import { RightDrawer } from "../../components/admin/RightDrawer";
import { StatusBadge } from "../../components/admin/StatusBadge";
import { websiteApiPath } from "../../config/api";
import { WEBSITE_ROLES } from "../../constants/roles";
import { request } from "../../services/apiClient";
import { useAuth } from "../auth/hooks/useAuth";
import {
  istInput,
  istDisplay,
  listEvents,
  organizationOptions,
} from "../events/api";
import { DirectoryTable } from "../management/components/DirectoryTable";
import {
  useManagementError,
  useManagementRequest,
} from "../management/hooks/useManagementRequest";
import { getWorkspace, type Page } from "../workspace/api";
import { activeMasterOptions } from "../zones/api";

type Discount = "PERCENTAGE" | "FIXED_AMOUNT";
type Promo = {
  id: string;
  code: string;
  description: string;
  discountType: Discount;
  discountValue: number;
  maxDiscount?: number;
  minSubtotal?: number;
  validFrom: string;
  validUntil: string;
  organizationId?: string;
  eventId?: string;
  zoneId?: string;
  categoryId?: string;
  maxUses?: number;
  maxUsesPerUser?: number;
  isActive: boolean;
  used: number;
};
type Directory = { items: Promo[]; total: number };
type DrawerState =
  | { mode: "create"; id?: never }
  | { mode: "edit" | "view" | "delete"; id: string };
type Mode = DrawerState["mode"];
const path = "/promo-codes";
const price = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});
const types = {
  PERCENTAGE: "Percentage",
  FIXED_AMOUNT: "Fixed amount",
} as const;
const nullableNumber = (value: string, scale = 1) =>
  value ? Math.round(Number(value) * scale) : null;

function PromoFields({
  mode,
  item,
  organizationId,
  platform,
  onClose,
  onEdit,
  onSaved,
}: {
  mode: Mode;
  item?: Promo;
  organizationId: string;
  platform: boolean;
  onClose: () => void;
  onEdit: () => void;
  onSaved: (message: string) => void;
}) {
  const [form, setForm] = useState({
    code: item?.code ?? "",
    description: item?.description ?? "",
    discountType: item?.discountType ?? "PERCENTAGE",
    discountValue: item ? String(item.discountValue / 100) : "",
    maxDiscount:
      item?.maxDiscount == null ? "" : String(item.maxDiscount / 100),
    minSubtotal:
      item?.minSubtotal == null ? "" : String(item.minSubtotal / 100),
    validFrom: istInput(item?.validFrom),
    validUntil: istInput(item?.validUntil),
    organizationId: item?.organizationId ?? organizationId,
    eventId: item?.eventId ?? "",
    zoneId: item?.zoneId ?? "",
    categoryId: item?.categoryId ?? "",
    maxUses: item?.maxUses?.toString() ?? "",
    maxUsesPerUser: item?.maxUsesPerUser?.toString() ?? "",
    isActive: item?.isActive ?? true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const getError = useManagementError();
  const editable = mode === "create" || mode === "edit";
  const disabled = busy || !editable;
  const orgs = useManagementRequest(
    useCallback(
      (signal: AbortSignal) =>
        platform ? organizationOptions(signal) : Promise.resolve([]),
      [platform],
    ),
  );
  const eventOrg = form.organizationId;
  const events = useManagementRequest(
    useCallback(
      async (signal: AbortSignal) => {
        const items = [];
        for (let page = 1; ; page++) {
          const data = await listEvents(
            {
              organizationId: eventOrg || undefined,
              q: "",
              page,
              pageSize: 50,
            },
            signal,
          );
          items.push(...data.items);
          if (!data.items.length || items.length >= data.total) return items;
        }
      },
      [eventOrg],
    ),
  );
  const pickedEventId = form.eventId;
  const zones = useManagementRequest(
    useCallback(
      async (signal: AbortSignal) => {
        if (!pickedEventId) return [];
        const items = [];
        for (let page = 1; ; page++) {
          const data = await getWorkspace<Page>(
            "/events/" + pickedEventId + "/zones",
            { page, pageSize: 50, organizationId: eventOrg || undefined },
            signal,
          );
          items.push(...data.items);
          if (!data.items.length || items.length >= data.total) return items;
        }
      },
      [pickedEventId, eventOrg],
    ),
  );
  const categories = useManagementRequest(activeMasterOptions);
  const update = <K extends keyof typeof form>(
    field: K,
    value: (typeof form)[K],
  ) => setForm((previous) => ({ ...previous, [field]: value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || mode === "view") return;
    setError("");
    if (
      editable &&
      (!form.validFrom || !form.validUntil || form.validFrom >= form.validUntil)
    ) {
      setError("The promo code must end after it starts.");
      return;
    }
    setBusy(true);
    try {
      const payload = {
        ...(mode === "create" && {
          code: form.code,
          organizationId: form.organizationId || null,
        }),
        description: form.description,
        discountType: form.discountType,
        discountValue: nullableNumber(form.discountValue, 100),
        minSubtotal: nullableNumber(form.minSubtotal, 100),
        maxDiscount: nullableNumber(form.maxDiscount, 100),
        validFrom: form.validFrom + "+05:30",
        validUntil: form.validUntil + "+05:30",
        eventId: form.eventId || null,
        zoneId: form.zoneId || null,
        categoryId: form.categoryId || null,
        maxUses: nullableNumber(form.maxUses),
        maxUsesPerUser: nullableNumber(form.maxUsesPerUser),
        isActive: form.isActive,
      };
      const method = mode === "delete" ? "DELETE" : item ? "PUT" : "POST";
      await request(websiteApiPath + path + (item ? "/" + item.id : ""), {
        method,
        ...(method !== "DELETE" && {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }),
      });
      onSaved(
        mode === "delete"
          ? "Promo code archived."
          : item
            ? "Promo code updated."
            : "Promo code created.",
      );
    } catch (cause) {
      setError(getError(cause));
    } finally {
      setBusy(false);
    }
  }

  const select = (
    label: string,
    value: string,
    options: { id: string; name?: string | null }[],
    change: (id: string) => void,
    empty: string,
    blocked = false,
  ) => (
    <TextField
      select
      fullWidth
      label={label}
      value={value}
      disabled={disabled || blocked}
      onChange={(e) => change(e.target.value)}
      slotProps={{
        inputLabel: { shrink: true },
        select: { displayEmpty: true },
      }}
    >
      <MenuItem value="">{empty}</MenuItem>
      {value && !options.some((option) => option.id === value) && (
        <MenuItem value={value}>Current selection</MenuItem>
      )}
      {options.map((option) => (
        <MenuItem key={option.id} value={option.id}>
          {option.name || option.id}
        </MenuItem>
      ))}
    </TextField>
  );
  const number = (
    label: string,
    field:
      | "discountValue"
      | "minSubtotal"
      | "maxDiscount"
      | "maxUses"
      | "maxUsesPerUser",
    integer = false,
  ) => (
    <TextField
      fullWidth
      label={label}
      type="number"
      value={form[field]}
      disabled={disabled}
      required={field === "discountValue"}
      onChange={(e) => update(field, e.target.value)}
      slotProps={{
        htmlInput: {
          min: integer
            ? 1
            : field === "minSubtotal" ||
                (field === "discountValue" &&
                  form.discountType === "FIXED_AMOUNT")
              ? 0
              : 0.01,
          step: integer ? 1 : 0.01,
          max:
            field === "discountValue" && form.discountType === "PERCENTAGE"
              ? 100
              : undefined,
        },
      }}
    />
  );
  return (
    <RightDrawer
      title={
        {
          create: "Add Promo Code",
          view: "View Promo Code",
          edit: "Edit Promo Code",
          delete: "Archive Promo Code",
        }[mode]
      }
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            {mode === "view" ? "Close" : "Cancel"}
          </Button>
          {mode === "view" ? (
            <Button onClick={onEdit} variant="contained">
              Edit
            </Button>
          ) : (
            <Button
              type="submit"
              form="promo-form"
              color={mode === "delete" ? "error" : "primary"}
              variant="contained"
              disabled={busy}
            >
              {mode === "delete"
                ? "Archive"
                : mode === "create"
                  ? "Create"
                  : "Save Changes"}
            </Button>
          )}
        </>
      }
    >
      <Stack component="form" id="promo-form" spacing={3} onSubmit={submit}>
        {busy && <LinearProgress />}
        {(error ||
          orgs.error ||
          events.error ||
          zones.error ||
          categories.error) && (
          <Alert severity="error">
            {error ||
              orgs.error ||
              events.error ||
              zones.error ||
              categories.error}
          </Alert>
        )}
        {mode === "delete" && (
          <Alert severity="warning">
            Archive {item?.code}? Existing redemption records will remain
            available.
          </Alert>
        )}
        <TextField
          label="Promo Code"
          value={form.code}
          onChange={(e) => update("code", e.target.value.toUpperCase())}
          disabled={mode !== "create" || busy}
          required
          slotProps={{ htmlInput: { maxLength: 32 } }}
        />
        <TextField
          label="Description"
          disabled={disabled}
          multiline
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
          slotProps={{ htmlInput: { maxLength: 1000 } }}
        />
        {select(
          "Discount Type",
          form.discountType,
          Object.entries(types).map(([id, name]) => ({ id, name })),
          (value) => {
            if (value) update("discountType", value as Discount);
          },
          "Select discount type",
        )}
        {number(
          form.discountType === "PERCENTAGE"
            ? "Discount (%)"
            : "Discount (INR)",
          "discountValue",
        )}
        {number("Maximum Discount (INR)", "maxDiscount")}
        {number("Minimum Ticket Subtotal (INR)", "minSubtotal")}
        {(["validFrom", "validUntil"] as const).map((field, index) => (
          <TextField
            key={field}
            type="datetime-local"
            required
            label={index === 0 ? "Valid From (IST)" : "Valid Until (IST)"}
            value={form[field]}
            disabled={disabled}
            slotProps={{ inputLabel: { shrink: true } }}
            onChange={(e) => update(field, e.target.value)}
          />
        ))}
        {platform &&
          select(
            "Organization",
            form.organizationId,
            orgs.data ?? [],
            (value) =>
              setForm((previous) => ({
                ...previous,
                organizationId: value,
                eventId: "",
                zoneId: "",
              })),
            "Platform-wide",
            mode !== "create",
          )}
        {select(
          "Event",
          form.eventId,
          events.data ?? [],
          (value) =>
            setForm((previous) => ({
              ...previous,
              eventId: value,
              zoneId: "",
            })),
          "All events",
        )}
        {select(
          "Zone",
          form.zoneId,
          zones.data ?? [],
          (value) => update("zoneId", value),
          "All zones",
          !form.eventId,
        )}
        {select(
          "Ticket Category",
          form.categoryId,
          categories.data ?? [],
          (value) => update("categoryId", value),
          "All categories",
        )}
        {number("Maximum Total Uses", "maxUses", true)}
        {number("Maximum Uses Per User", "maxUsesPerUser", true)}
        {item && (
          <TextField
            label="Completed Uses"
            value={item.used}
            slotProps={{ input: { readOnly: true } }}
          />
        )}
        <FormControlLabel
          label="Active"
          control={
            <Switch
              disabled={disabled}
              checked={form.isActive}
              onChange={(e) => update("isActive", e.target.checked)}
            />
          }
        />
      </Stack>
    </RightDrawer>
  );
}

function OpenPromo({
  drawer,
  platform,
  organizationId,
  onClose,
  onEdit,
  onSaved,
}: {
  drawer: DrawerState;
  platform: boolean;
  organizationId: string;
  onClose: () => void;
  onEdit: () => void;
  onSaved: (message: string) => void;
}) {
  const id = drawer.id;
  const load = useCallback(
    (signal: AbortSignal) =>
      id
        ? getWorkspace<Promo>(path + "/" + id, {}, signal)
        : Promise.resolve(undefined),
    [id],
  );
  const result = useManagementRequest(load);
  if (id && (result.loading || result.error))
    return (
      <RightDrawer title="Promo Code" onClose={onClose}>
        {result.error ? (
          <Alert
            severity="error"
            action={<Button onClick={result.refresh}>Retry</Button>}
          >
            {result.error}
          </Alert>
        ) : (
          <LinearProgress />
        )}
      </RightDrawer>
    );
  return (
    <PromoFields
      key={drawer.mode + (id ?? "")}
      mode={drawer.mode}
      item={result.data}
      platform={platform}
      organizationId={organizationId}
      onClose={onClose}
      onEdit={onEdit}
      onSaved={onSaved}
    />
  );
}

export function PromoCodesPage() {
  const { user } = useAuth();
  const platform = user?.role === WEBSITE_ROLES.SUPER_ADMIN;
  const ownId =
    user?.role === WEBSITE_ROLES.ORGANIZER ? user.organization?.id ?? "" : "";
  const [organization, setOrganization] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [discountType, setDiscountType] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [drawer, setDrawer] = useState<DrawerState>();
  const [notice, setNotice] = useState("");
  const orgs = useManagementRequest(
    useCallback(
      (signal: AbortSignal) =>
        platform ? organizationOptions(signal) : Promise.resolve([]),
      [platform],
    ),
  );
  const load = useCallback(
    (signal: AbortSignal) =>
      getWorkspace<Directory>(
        path,
        {
          organizationId: organization || ownId || undefined,
          q,
          status,
          discountType,
          page: page + 1,
          pageSize,
        },
        signal,
      ),
    [organization, ownId, q, status, discountType, page, pageSize],
  );
  const result = useManagementRequest(load);
  const items = result.data?.items ?? [];
  return (
    <Stack spacing={4}>
      <PageHeader
        title="Promo Codes"
        description="Manage checkout discounts and usage limits."
        actions={
          <Button
            variant="contained"
            startIcon={<AdminIcon name="plus" />}
            onClick={() => setDrawer({ mode: "create" })}
          >
            Add Promo Code
          </Button>
        }
      />
      <DirectoryTable
        label="Promo codes"
        columns={["Code", "Discount", "Validity", "Used", "Status", "Actions"]}
        loading={result.loading}
        error={result.error}
        empty={!items.length}
        total={result.data?.total ?? -1}
        page={page}
        pageSize={pageSize}
        onPage={setPage}
        onRetry={result.refresh}
        onPageSize={(value) => {
          setPageSize(value);
          setPage(0);
        }}
        toolbar={
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={2}
            sx={{ mb: 3 }}
          >
            <TextField
              size="small"
              label="Search promo codes"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
            />
            <TextField
              select
              size="small"
              label="Status"
              value={status}
              sx={{ minWidth: 135 }}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
            </TextField>
            <TextField
              select
              size="small"
              label="Discount Type"
              value={discountType}
              sx={{ minWidth: 155 }}
              onChange={(e) => {
                setDiscountType(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="">All</MenuItem>
              {Object.entries(types).map(([id, label]) => (
                <MenuItem key={id} value={id}>
                  {label}
                </MenuItem>
              ))}
            </TextField>
            {platform && (
              <TextField
                select
                size="small"
                label="Organization"
                value={organization}
                sx={{ minWidth: 155 }}
                onChange={(e) => {
                  setOrganization(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="">All organizations</MenuItem>
                {orgs.data?.map((org) => (
                  <MenuItem key={org.id} value={org.id}>
                    {org.name}
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Stack>
        }
      >
        {items.map((item) => (
          <TableRow hover key={item.id}>
            <TableCell sx={{ fontWeight: 650 }}>{item.code}</TableCell>
            <TableCell>
              {item.discountType === "PERCENTAGE"
                ? item.discountValue / 100 + "%"
                : price.format(item.discountValue / 100)}
            </TableCell>
            <TableCell>
              {istDisplay(item.validFrom)} – {istDisplay(item.validUntil)} IST
            </TableCell>
            <TableCell>
              {item.used}
              {item.maxUses ? " / " + item.maxUses : ""}
            </TableCell>
            <TableCell>
              <StatusBadge tone={item.isActive ? "positive" : "neutral"}>
                {item.isActive ? "Active" : "Inactive"}
              </StatusBadge>
            </TableCell>
            <TableCell>
              <Stack direction="row">
                {(
                  [
                    ["view", "eye", "View"],
                    ["edit", "edit", "Edit"],
                    ["delete", "delete", "Archive"],
                  ] as const
                ).map(([mode, icon, label]) => (
                  <Tooltip key={mode} title={label}>
                    <IconButton
                      aria-label={label + " " + item.code}
                      onClick={() => setDrawer({ mode, id: item.id })}
                    >
                      <AdminIcon name={icon} />
                    </IconButton>
                  </Tooltip>
                ))}
              </Stack>
            </TableCell>
          </TableRow>
        ))}
      </DirectoryTable>
      {drawer && (
        <OpenPromo
          drawer={drawer}
          platform={platform}
          organizationId={organization || ownId}
          onClose={() => setDrawer(undefined)}
          onEdit={() => {
            if (drawer.id) setDrawer({ mode: "edit", id: drawer.id });
          }}
          onSaved={(message) => {
            setDrawer(undefined);
            setPage(0);
            result.refresh();
            setNotice(message);
          }}
        />
      )}
      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={4000}
        onClose={() => setNotice("")}
      >
        <Alert severity="success" onClose={() => setNotice("")}>
          {notice}
        </Alert>
      </Snackbar>
    </Stack>
  );
}
