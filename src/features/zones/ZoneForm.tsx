import {
  Alert, Box, Button, FormControlLabel, IconButton, LinearProgress, MenuItem, Paper,
  Stack, Switch, TextField, Tooltip, Typography,
} from '@mui/material';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AdminIcon } from '../../components/admin/AdminIcon';
import { RightDrawer } from '../../components/admin/RightDrawer';
import { eventImageUrl, IMAGE_LIMIT, IMAGE_TYPES, istInput, type EventRecord } from '../events/api';
import { useManagementError, useManagementRequest } from '../management/hooks/useManagementRequest';
import { localDate, RecordFields } from '../workspace/ReadDirectory';
import { activeMasterOptions, saveZone, type Master, type Zone, type ZoneStatus, type ZoneTicket, zoneStatuses } from './api';

type BookingField = 'starts' | 'ends';
type BookingWindow = Record<BookingField, string>;
type BookingErrors = Partial<Record<BookingField, string>>;

type TicketDraft = {
  key: string; original?: ZoneTicket; master: string; name: string; description: string; type: string;
  price: string; people: string; quantity: string; starts: string; ends: string; enabled: boolean; active: boolean;
  season: boolean; passEnabled: boolean; validFrom: string; validUntil: string;
  invalidBookingInput?: Partial<Record<BookingField, boolean>>;
};

function ticketDraft(bookingWindow: BookingWindow, row?: ZoneTicket): TicketDraft {
  return {
    key: row?.id ?? crypto.randomUUID(), original: row, master: row?.masterCategoryId ?? '', name: row?.name ?? '',
    description: row?.description ?? '', type: row?.type ?? '', price: row?.price?.toString() ?? '',
    people: row?.personsPerTicket?.toString() ?? '', quantity: row?.totalQuantity?.toString() ?? '',
    starts: istInput(row ? row.bookingStart ?? undefined : bookingWindow.starts),
    ends: istInput(row ? row.bookingEnd ?? undefined : bookingWindow.ends),
    enabled: row?.isEnabled ?? true, active: row?.isActive ?? true, season: row?.isSeasonPass ?? false,
    passEnabled: row?.seasonPass?.enabled ?? false, validFrom: istInput(row?.seasonPass?.validFrom ?? undefined),
    validUntil: istInput(row?.seasonPass?.validUntil ?? undefined),
  };
}

const inputDate = (value: string, original?: string | null) =>
  value ? (value === istInput(original ?? undefined) ? original : value + '+05:30') : null;

function bookingDates(row: TicketDraft, window: BookingWindow) {
  const defaults = row.original ? { starts: row.original.bookingStart, ends: row.original.bookingEnd } : window;
  return {
    defaults,
    starts: inputDate(row.starts, defaults.starts),
    ends: inputDate(row.ends, defaults.ends),
  };
}

function validateBooking(row: TicketDraft, window: BookingWindow, status: string): BookingErrors {
  const dates = bookingDates(row, window);
  const minimum = Date.parse(window.starts);
  const maximum = Date.parse(window.ends);
  const starts = Date.parse(dates.starts ?? dates.defaults.starts ?? '');
  const ends = Date.parse(dates.ends ?? dates.defaults.ends ?? '');
  const required = status === 'ACTIVE' && row.active && row.enabled;
  const errors: BookingErrors = {};
  for (const [field, time] of [['starts', starts], ['ends', ends]] as const) {
    const label = field === 'starts' ? 'Booking Start' : 'Booking End';
    if (row.invalidBookingInput?.[field] || (dates[field] && !Number.isFinite(time))) {
      errors[field] = 'Enter a valid ' + label + ' date and time.';
    } else if (required && !Number.isFinite(time)) {
      errors[field] = label + ' is required for an active, enabled ticket.';
    } else if (dates[field] && time < minimum) {
      errors[field] = label + ' cannot be before the Event Booking Start.';
    } else if (dates[field] && time > maximum) {
      errors[field] = label + ' cannot be after the Event Booking End.';
    }
  }
  if (!errors.starts && !errors.ends && starts >= ends) {
    errors.starts = 'Booking Start must be before Booking End.';
    errors.ends = 'Booking End must be after Booking Start.';
  }
  return errors;
}

const bookingInputId = (row: TicketDraft, field: BookingField) => 'zone-booking-' + row.key + '-' + field;

function serialize(row: TicketDraft, window: BookingWindow) {
  const dates = bookingDates(row, window);
  return {
    id: row.original?.id, masterCategoryId: row.master || undefined, name: row.name, description: row.description,
    price: Number(row.price), personsPerTicket: Number(row.people),
    totalQuantity: Number(row.quantity), bookingStart: dates.starts, bookingEnd: dates.ends,
    isEnabled: row.enabled, isActive: row.active, isSeasonPass: row.season,
    seasonPass: row.season ? {
      enabled: row.passEnabled, validFrom: inputDate(row.validFrom, row.original?.seasonPass?.validFrom),
      validUntil: inputDate(row.validUntil, row.original?.seasonPass?.validUntil),
    } : undefined,
  };
}

function TicketCard({ row, masters, readOnly, quantityLocked, removable, limits, bookingErrors, submitted, onUpdate, onRemove }: {
  row: TicketDraft; masters: Master[]; readOnly: boolean; quantityLocked: boolean; removable: boolean;
  limits: BookingWindow; bookingErrors: BookingErrors; submitted: boolean;
  onUpdate: (value: TicketDraft) => void; onRemove: () => void;
}) {
  const [bookingEdited, setBookingEdited] = useState(false);
  const locked = readOnly || row.original?.identityLocked === true;
  const oldMaster = row.master && !masters.some(master => master.id === row.master);
  const update = <K extends keyof TicketDraft,>(key: K, value: TicketDraft[K]) => onUpdate({ ...row, [key]: value });
  function choose(id: string) {
    const master = masters.find(item => item.id === id);
    if (master) onUpdate({ ...row, master: id, name: master.name, description: master.description,
      type: master.legacyType, people: String(master.personsPerTicket), season: master.isSeasonPass, passEnabled: master.isSeasonPass,
      validFrom: '', validUntil: '' });
  }
  const dates = (label: string, key: 'validFrom' | 'validUntil', disabled: boolean) =>
    <TextField fullWidth type="datetime-local" label={label + ' (IST)'} value={row[key]} disabled={disabled}
      slotProps={{ inputLabel: { shrink: true }, htmlInput: { step: 1 } }} onChange={e => update(key, e.target.value)} />;
  const bookingDate = (label: string, field: BookingField) => {
    const error = (submitted || bookingEdited) ? bookingErrors[field] : undefined;
    return <TextField id={bookingInputId(row, field)} fullWidth type="datetime-local" label={label + ' (IST)'}
      value={row[field]} disabled={readOnly} error={Boolean(error)} helperText={error}
      slotProps={{
        inputLabel: { shrink: true },
        htmlInput: { min: limits.starts || undefined, max: limits.ends || undefined, step: 'any', 'data-zone-booking': field },
        formHelperText: { role: 'alert' },
      }}
      onChange={e => {
        const input = e.target as HTMLInputElement;
        setBookingEdited(true);
        onUpdate({ ...row, [field]: input.value, invalidBookingInput: { ...row.invalidBookingInput, [field]: input.validity.badInput } });
      }} />;
  };
  return <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, minWidth: 0 }}>
    <Stack spacing={3}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }} spacing={1}>
        <Typography variant="subtitle2">{row.name || 'New ticket category'}</Typography>
        {!readOnly && removable && <Tooltip title="Remove ticket category"><IconButton aria-label={'Remove ' + (row.name || 'ticket category')}
          onClick={onRemove}><AdminIcon name="delete" /></IconButton></Tooltip>}
      </Stack>
      <TextField select required={!row.original} label="Ticket Category Master" value={row.master} disabled={locked}
        onChange={e => choose(e.target.value)}>
        {row.original && !row.master && <MenuItem value="">Legacy configuration</MenuItem>}
        {oldMaster && <MenuItem value={row.master}>Existing category ({row.type || row.name})</MenuItem>}
        {masters.map(master => <MenuItem key={master.id} value={master.id}>
          {master.name}{master.code !== master.legacyType && ' (' + master.code + ')'}
        </MenuItem>)}
      </TextField>
      <TextField label="Ticket Name" value={row.name} disabled={locked} required slotProps={{ htmlInput: { minLength: 2, maxLength: 100 } }}
        onChange={e => update('name', e.target.value)} />
      <TextField label="Ticket Description" value={row.description} disabled={readOnly} multiline
        slotProps={{ htmlInput: { maxLength: 1000 } }} onChange={e => update('description', e.target.value)} />
      <TextField label="Type" value={row.type || '—'} slotProps={{ input: { readOnly: true } }} />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField fullWidth label="Price (INR)" type="number" required value={row.price} disabled={readOnly}
          slotProps={{ htmlInput: { min: 0, step: 0.01 } }} onChange={e => update('price', e.target.value)} />
        <TextField fullWidth label="Persons Per Ticket" type="number" required value={row.people} disabled={locked}
          slotProps={{ htmlInput: { min: 1, step: 1 } }} onChange={e => update('people', e.target.value)} />
        <TextField fullWidth label="Total Quantity" type="number" required value={row.quantity} disabled={readOnly || quantityLocked}
          slotProps={{ htmlInput: { min: row.original?.identityLocked ? row.original.totalQuantity ?? 0 : 0, step: 1 } }}
          onChange={e => update('quantity', e.target.value)} />
      </Stack>
      {row.original && <RecordFields entries={[['Sold', row.original.soldQuantity], ['Held', row.original.holdQuantity],
        ['Available', row.original.availableQuantity]]} />}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        {bookingDate('Booking Start', 'starts')}{bookingDate('Booking End', 'ends')}
      </Stack>
      <Stack direction="row" sx={{ flexWrap: 'wrap' }}>
        <FormControlLabel label="Is Enabled" control={<Switch checked={row.enabled} disabled={readOnly} onChange={e => update('enabled', e.target.checked)} />} />
        <FormControlLabel label="Is Active" control={<Switch checked={row.active} disabled={readOnly} onChange={e => update('active', e.target.checked)} />} />
      </Stack>
      {row.season && <>
        <FormControlLabel label="Season Pass Enabled" control={<Switch checked={row.passEnabled} disabled={locked}
          onChange={e => update('passEnabled', e.target.checked)} />} />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          {dates('Valid From', 'validFrom', locked)}{dates('Valid Until', 'validUntil', locked)}
        </Stack>
      </>}
      {!readOnly && row.original?.identityLocked && <Typography variant="caption" color="text.secondary">
        Ticket identity and Season Pass terms are locked. Disable the option to retire it.
      </Typography>}
    </Stack>
  </Paper>;
}

function ImagePreview({ value, alt }: { value: string | File; alt: string }) {
  const [preview, setPreview] = useState<string>();
  useEffect(() => {
    if (typeof value !== 'string') {
      const src = URL.createObjectURL(value);
      setPreview(src);
      return () => URL.revokeObjectURL(src);
    }
  }, [value]);
  const src = typeof value === 'string' ? eventImageUrl(value) : preview;
  return src && <Box component="img" src={src} alt={alt} sx={{ width: 68, height: 52, objectFit: 'cover', borderRadius: 1 }} />;
}

export function ZoneForm({ mode, zone, event, onClose, onEdit, onSaved }: {
  mode: 'create' | 'view' | 'edit'; zone?: Zone; event: EventRecord; onClose: () => void; onEdit: () => void; onSaved: (message: string) => void;
}) {
  const [name, setName] = useState(zone?.zoneName ?? '');
  const [description, setDescription] = useState(zone?.description ?? '');
  const rawStatus = zone?.status?.toUpperCase() ?? 'DRAFT';
  const [status, setStatus] = useState(rawStatus);
  const bookingWindow = { starts: event.bookingStartsAt, ends: event.bookingEndsAt };
  const limits = { starts: istInput(bookingWindow.starts), ends: istInput(bookingWindow.ends) };
  const [tickets, setTickets] = useState(() => zone?.ticketCategories.map(row => ticketDraft(bookingWindow, row)) ?? []);
  const [ticketChanges, setTicketChanges] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [main, setMain] = useState<File>();
  const [removeMain, setRemoveMain] = useState(false);
  const [kept, setKept] = useState(zone?.g_images ?? []);
  const [gallery, setGallery] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const getError = useManagementError();
  const view = mode === 'view';
  const disabled = view || busy;
  const includeTickets = ticketChanges || !zone;
  const readMasters = useCallback((signal: AbortSignal) =>
    mode === 'view' ? Promise.resolve(undefined) : activeMasterOptions(signal), [mode]);
  const masters = useManagementRequest(readMasters);
  const canChangeTickets = !zone || zone.canEditCapacity || (tickets.length > 0 &&
    tickets.every(row => row.original?.personsPerTicket && row.original.price !== null && row.original.totalQuantity !== null));
  const canChangeQuantity = !zone || zone.canEditCapacity;
  const capacity = canChangeQuantity ? tickets.reduce((sum, row) => sum + Number(row.quantity), 0) : zone?.totalCapacity ?? '';
  const effectiveCapacity = zone && !ticketChanges ? zone.totalCapacity ?? '' : capacity;
  const currentMain = main ?? (!removeMain ? zone?.main_image : undefined);
  const picker = (label: string, multiple: boolean, onFiles: (files: File[]) => void) =>
    <Button component="label" variant="outlined" color="secondary" disabled={disabled}>
      {label}<input hidden type="file" multiple={multiple} accept={IMAGE_TYPES.join(',')} onChange={e => {
        const files = Array.from(e.currentTarget.files ?? []);
        e.currentTarget.value = '';
        if (files.some(file => !IMAGE_TYPES.includes(file.type) || file.size > IMAGE_LIMIT)) setError('Choose JPG, PNG or WebP images up to 5 MB.');
        else { setError(''); if (files.length) onFiles(files); }
      }} />
    </Button>;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    if (view || busy) return;
    if (includeTickets) {
      const dateInputs = e.currentTarget.querySelectorAll<HTMLInputElement>('input[data-zone-booking]:invalid');
      const incomplete = new Set(Array.from(dateInputs).filter(input => input.validity.badInput).map(input => input.id));
      const checkedTickets = tickets.map(row => ({ ...row, invalidBookingInput: {
        starts: incomplete.has(bookingInputId(row, 'starts')),
        ends: incomplete.has(bookingInputId(row, 'ends')),
      } }));
      setTickets(checkedTickets);
      setSubmitted(true);
      for (const row of checkedTickets) {
        const errors = validateBooking(row, bookingWindow, status);
        if (errors.starts || errors.ends) {
          document.getElementById(bookingInputId(row, errors.starts ? 'starts' : 'ends'))?.focus();
          return;
        }
      }
    }
    // Booking dates use inline checks. Keep native validation for every other field.
    const invalid = e.currentTarget.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
      'input:invalid:not([data-zone-booking]), textarea:invalid, select:invalid',
    );
    if (invalid && !invalid.reportValidity()) return;
    if (includeTickets) {
      if (canChangeQuantity && (!Number.isSafeInteger(capacity) || Number(capacity) < 1)) {
        setError('Add a ticket category and enter at least one ticket across the Zone.'); return;
      }
      if (tickets.some(row => !row.master && !row.original)) {
        setError('Choose a Ticket Category Master for each new ticket.'); return;
      }
      if (new Set(tickets.map(row => row.name.trim().toLowerCase())).size !== tickets.length) {
        setError('Ticket names must be unique within this Zone.'); return;
      }
    }
    setBusy(true);
    try {
      const payload = {
        zoneName: name, description, ...(status in zoneStatuses && (!zone || status !== rawStatus) && { status }),
        ...(zone && { revision: zone.revision, removeMain, ...(kept.length !== zone.g_images.length && { keepGallery: kept }) }),
        ...(includeTickets && {
          ticketCategories: tickets.map(row => serialize(row, bookingWindow)), ...(canChangeQuantity && { totalCapacity: capacity }),
        }),
      };
      await saveZone(event.id, event.organizationId ?? '', payload, { main, gallery }, zone?.id);
      onSaved(zone ? 'Zone updated.' : 'Zone created.');
    } catch (cause) {
      setError(getError(cause));
    } finally {
      setBusy(false);
    }
  }

  return <RightDrawer title={{ create: 'Create Zone', view: 'View Zone', edit: 'Edit Zone' }[mode]} onClose={onClose} busy={busy}
    footer={<>
      <Button onClick={onClose} disabled={busy}>{view ? 'Close' : 'Cancel'}</Button>
      {view ? <Button variant="contained" onClick={onEdit}>Edit</Button> : <Button variant="contained" type="submit" form="zone-form"
        disabled={busy}>{zone ? 'Save Changes' : 'Create Zone'}</Button>}
    </>}>
    <Stack spacing={3} component="form" id="zone-form" noValidate onSubmit={submit}>
      {busy && <LinearProgress />}
      {error && <Alert severity="error">{error}</Alert>}
      {zone?.syncPending && <Alert severity="warning">Event inventory synchronization is pending. Refresh after retrying the pending operation.</Alert>}
      <Typography variant="subtitle1">Zone Information</Typography>
      <TextField label="Event" value={event.name} slotProps={{ input: { readOnly: true } }} />
      <TextField label="Zone Name" value={name} disabled={disabled} required
        slotProps={{ htmlInput: { minLength: 2, maxLength: 100 } }} onChange={e => setName(e.target.value)} />
      <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
        <Typography variant="body2">Main Image</Typography>
        {currentMain && <Stack direction="row" sx={{ alignItems: 'center' }} spacing={2}>
          <ImagePreview value={currentMain} alt="Zone main image" />
          {!disabled && <Button onClick={() => { setMain(undefined); setRemoveMain(true); }}>Remove</Button>}
        </Stack>}
        {!view && picker(currentMain ? 'Replace Main Image' : 'Upload Main Image', false, files => { setMain(files[0]); setRemoveMain(false); })}
      </Stack>
      <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
        <Typography variant="body2">Gallery Images</Typography>
        {[...kept, ...gallery].map((image, i) => <Stack direction="row" key={i} sx={{ alignItems: 'center' }} spacing={2}>
          <ImagePreview value={image} alt={'Zone gallery image ' + (i + 1)} />
          {!disabled && <Button aria-label={'Remove gallery image ' + (i + 1)} onClick={() => {
            if (typeof image === 'string') setKept(kept.filter((_, index) => index !== i));
            else setGallery(gallery.filter((_, index) => index !== i - kept.length));
          }}>Remove</Button>}
        </Stack>)}
        {!view && picker('Upload Gallery Images', true, files => {
          if (gallery.length + files.length > 6 || kept.length + gallery.length + files.length > 12) {
            setError('Upload up to six new gallery images and keep up to twelve in total.'); return;
          }
          setGallery([...gallery, ...files]);
        })}
      </Stack>
      <TextField label="Description" value={description} disabled={disabled} multiline minRows={2}
        slotProps={{ htmlInput: { maxLength: 1000 } }} onChange={e => setDescription(e.target.value)} />
      <TextField label="Total Capacity" value={effectiveCapacity} slotProps={{ input: { readOnly: true } }}
        helperText={canChangeQuantity ? 'Total number of tickets across these categories.' : 'Stored legacy capacity.'} />
      <TextField select label="Status" value={status} disabled={disabled} onChange={e => setStatus(e.target.value)}>
        {!(status in zoneStatuses) && <MenuItem value={status}>{status}</MenuItem>}
        {Object.entries(zoneStatuses).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
      </TextField>
      {!view && status !== 'ACTIVE' && <Typography variant="caption" color="text.secondary">
        Saving this status disables booking for all ticket options in the Zone.
      </Typography>}
      {zone && <RecordFields entries={[['Sold', zone.soldSeats], ['Held', zone.holdQuantity], ['Available', zone.availableSeats]]} />}
      <RecordFields entries={[
        ['Event Booking Start (IST)', localDate(bookingWindow.starts)],
        ['Event Booking End (IST)', localDate(bookingWindow.ends)],
      ]} />
      <Typography variant="subtitle1">Ticket Categories</Typography>
      {zone && !canChangeTickets && <Alert severity="info">
        {zone.price !== null ? 'Legacy flat price: ₹' + zone.price + '. ' : ''}Ticket configuration remains read-only for this legacy Zone.
      </Alert>}
      {masters.error && <Alert severity="error" action={<Button onClick={masters.refresh}>Retry</Button>}>{masters.error}</Alert>}
      {!view && masters.loading && <LinearProgress aria-label="Loading ticket category defaults" />}
      {tickets.map(row => <TicketCard key={row.key} row={row} masters={masters.data ?? []}
        readOnly={disabled || !canChangeTickets} quantityLocked={!canChangeQuantity} submitted={submitted}
        limits={limits} bookingErrors={validateBooking(row, bookingWindow, status)}
        removable={!row.original || (row.original.canRemove && event.status === 'draft')}
        onUpdate={value => { setTicketChanges(true); setTickets(tickets.map(item => item.key === row.key ? value : item)); }}
        onRemove={() => { setTicketChanges(true); setTickets(tickets.filter(item => item.key !== row.key)); }} />)}
      {!view && canChangeQuantity && <>
        <Button variant="outlined" color="secondary" startIcon={<AdminIcon name="plus" />}
          disabled={busy || !masters.data?.length || tickets.length >= 30}
          onClick={() => { setTicketChanges(true); setTickets([...tickets, ticketDraft(bookingWindow)]); }}>Add Ticket Category</Button>
        {!masters.loading && masters.data?.length === 0 && <Alert severity="info">An active Ticket Category Master is required.</Alert>}
      </>}
      {view && tickets.length === 0 && <Typography color="text.secondary">No categorized ticket options.</Typography>}
    </Stack>
  </RightDrawer>;
}
