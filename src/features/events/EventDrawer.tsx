import { Alert, Box, Button, LinearProgress, Stack, TextField, Typography } from '@mui/material';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { RightDrawer } from '../../components/admin/RightDrawer';
import type { Organization } from '../auth/types';
import { useManagementError } from '../management/hooks/useManagementRequest';
import {
  EVENT_STATUS, EVENT_STATUS_LABELS, IMAGE_LIMIT, IMAGE_RATIOS, IMAGE_TYPES, REFUND_POLICY, REFUND_POLICY_LABELS,
  eventImageUrl, istInput, saveEvent,
  type Category, type EventInput, type EventRecord, type ImageSlot,
} from './api';

const schedule = [
  ['startsAt', 'Event Starts'], ['endsAt', 'Event Ends'], ['bookingStartsAt', 'Booking Starts'], ['bookingEndsAt', 'Booking Ends'],
] as const;
const venue = [['venueName', 'Venue Name'], ['city', 'City'], ['state', 'State'], ['locationLink', 'Location HTTPS Link'], ['address', 'Address']] as const;
const formId = 'website-event-form';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <Stack component="section" spacing={3}>
    <Typography variant="subtitle1" sx={{ fontWeight: 650 }}>{title}</Typography>{children}
  </Stack>;
}

function ImageField({ slot, current, file, onChange, readOnly, required }: {
  slot: ImageSlot; current: string | null; file?: File; onChange: (file?: File) => void; readOnly: boolean; required: boolean;
}) {
  const [preview, setPreview] = useState<string>();
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const selection = useRef(0);
  const title = slot === 'main' ? 'Main Event Image' : 'Gallery Image';
  const [width, height] = IMAGE_RATIOS[slot];
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function select(candidate: File) {
    const attempt = ++selection.current;
    setError('');
    try {
      if (!IMAGE_TYPES.includes(candidate.type)) throw new Error('Select a JPG, JPEG, PNG, or WebP image.');
      if (candidate.size > IMAGE_LIMIT) throw new Error('Select an image no larger than 5 MB.');
      const bytes = new Uint8Array(await candidate.slice(0, 12).arrayBuffer());
      const signature = String.fromCharCode(...bytes);
      const matchesType = candidate.type === 'image/jpeg' ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 :
        candidate.type === 'image/png' ? signature.startsWith('\x89PNG\r\n\x1a\n') :
        signature.startsWith('RIFF') && signature.slice(8) === 'WEBP';
      if (!matchesType) throw new Error('The file content does not match the selected image format.');
      const bitmap = await createImageBitmap(candidate);
      const matches = bitmap.width * height === bitmap.height * width;
      bitmap.close();
      if (!matches) throw new Error('Select an image with a ' + width + ':' + height + ' aspect ratio.');
      if (attempt === selection.current) onChange(candidate);
    } catch (cause) {
      if (attempt === selection.current) setError(cause instanceof Error && cause.constructor === Error
        ? cause.message : 'Could not read this image.');
    }
  }

  const source = file ? preview : eventImageUrl(current);
  return <Stack spacing={1.5}>
    <Typography variant="body2" sx={{ fontWeight: 600 }}>{title}{required ? ' *' : ''}</Typography>
    {source && <Box component="img" src={source} alt={title} sx={{ width: slot === 'main' ? 120 : 200, maxWidth: '100%',
      aspectRatio: width + '/' + height, objectFit: 'cover', borderRadius: 2 }} />}
    {!readOnly && <>
      <Stack direction="row" spacing={2}>
        <Button variant="outlined" onClick={() => input.current?.click()} aria-label={'Select ' + title}>{source ? 'Replace image' : 'Select image'}</Button>
        {file && <Button onClick={() => { selection.current++; setError(''); onChange(); }}>Remove selected</Button>}
        <input ref={input} type="file" hidden aria-label={title} accept={IMAGE_TYPES.join(',')}
          onChange={(event) => { const candidate = event.target.files?.[0]; if (candidate) void select(candidate); event.target.value = ''; }} />
      </Stack>
      <Typography variant="caption" color="text.secondary">{width}:{height} · JPG, PNG or WebP · Up to 5 MB</Typography>
      {error && <Alert severity="error">{error}</Alert>}
    </>}
  </Stack>;
}

export function EventDrawer({ mode, record, categories, organizations, selected, platform, onClose, onEdit, onSaved, canEdit = true }: {
  mode: 'create' | 'view' | 'edit'; record?: EventRecord; categories: Category[]; organizations: Organization[];
  selected?: string; platform: boolean; onClose: () => void; onEdit: () => void; onSaved: () => void; canEdit?: boolean;
}) {
  const readOnly = mode === 'view';
  const creating = mode === 'create';
  const getError = useManagementError();
  const [values, setValues] = useState({
    name: record?.name ?? '', description: record?.description ?? '', categoryId: record?.categoryId ??
      categories.find((category) => category.name.toLowerCase() === record?.category?.toLowerCase())?.id ?? '',
    venueName: record?.venueName ?? '', city: record?.city ?? '', state: record?.state ?? '', address: record?.address ?? '',
    locationLink: record?.locationLink ?? '', startsAt: istInput(record?.startsAt), endsAt: istInput(record?.endsAt),
    bookingStartsAt: istInput(record?.bookingStartsAt), bookingEndsAt: istInput(record?.bookingEndsAt),
    status: record?.status ?? (creating ? EVENT_STATUS.DRAFT : ''),
    refundPolicy: record?.refundPolicy ?? (creating ? REFUND_POLICY.NON_REFUNDABLE : ''),
    organizationId: record?.organizationId ?? selected ?? '',
  });
  const [files, setFiles] = useState<Partial<Record<ImageSlot, File>>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const field = (key: keyof typeof values) => ({
    fullWidth: true, required: !readOnly, value: values[key], disabled: readOnly || busy,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues({ ...values, [key]: event.target.value }),
  });
  const pick = (key: keyof typeof values, label: string, options: [string, string][]) =>
    <TextField {...field(key)} select label={label} slotProps={{ inputLabel: { shrink: true }, select: { native: true } }}>
      <option value="" disabled>Select {label.toLowerCase()}</option>
      {options.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
    </TextField>;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (creating && (!files.main || !files.gallery)) { setError('Select both a main image and a gallery image.'); return; }
    if (!(Object.hasOwn(EVENT_STATUS_LABELS, values.status) && Object.hasOwn(REFUND_POLICY_LABELS, values.refundPolicy))) {
      setError('Select a valid status and refund policy.'); return;
    }
    if (values.endsAt <= values.startsAt || values.bookingEndsAt <= values.bookingStartsAt) {
      setError('Event end and booking end must each be after their respective start.'); return;
    }
    const { organizationId, ...input } = values;
    const payload = {
      ...input, ...(creating && platform ? { organizationId } : {}),
      ...Object.fromEntries(schedule.map(([key]) => [key, values[key] + '+05:30'])),
    } as EventInput;
    setBusy(true);
    setProgress(0);
    try {
      await saveEvent(payload, files, setProgress, record?.id);
      onSaved();
    } catch (cause) {
      setError(getError(cause));
    } finally {
      setBusy(false);
    }
  }

  return <RightDrawer title={creating ? 'Create Event' : readOnly ? 'View Event' : 'Edit Event'} onClose={onClose} busy={busy}
    footer={<><Button onClick={onClose} disabled={busy}>{readOnly ? 'Close' : 'Cancel'}</Button>
      {readOnly ? canEdit && <Button variant="contained" onClick={onEdit}>Edit Event</Button> :
        <Button type="submit" variant="contained" form={formId} disabled={busy || categories.length === 0}>
          {creating ? 'Create Event' : 'Save Changes'}
        </Button>}</>}>
    <Stack id={formId} component="form" onSubmit={submit} spacing={5}>
      {error && <Alert severity="error">{error}</Alert>}
      {busy && <LinearProgress aria-label="Event upload progress" variant={progress < 100 ? 'determinate' : 'indeterminate'} value={progress} />}
      {!readOnly && !categories.length && <Alert severity="info">Create an event category before saving an event.</Alert>}
      <Section title="Event Information">
        {platform && (creating ? pick('organizationId', 'Organization', organizations.map(({ id, name }) => [id, name])) :
          <TextField label="Organization" disabled value={record?.organization ?? 'Unavailable'} />)}
        <TextField {...field('name')} label="Event Name" />
        <TextField {...field('description')} label="Description" multiline minRows={3} />
        {readOnly ? <TextField label="Event Category" disabled value={record?.category ?? '—'} /> :
          pick('categoryId', 'Event Category', categories.map(({ id, name }) => [id, name]))}
        {(['main', 'gallery'] as const).map((slot) => <ImageField key={slot} slot={slot} file={files[slot]} readOnly={readOnly}
          required={creating} current={(slot === 'main' ? record?.mainImage : record?.galleryImage) ?? null}
          onChange={(file) => { if (!busy) setFiles((previous) => ({ ...previous, [slot]: file })); }} />)}
      </Section>
      <Section title="Venue">{venue.map(([key, label]) => <TextField key={key} {...field(key)} label={label}
        multiline={key === 'address'} type={key === 'locationLink' ? 'url' : undefined} />)}</Section>
      <Section title="Schedule (IST)">{schedule.map(([key, label]) => <TextField key={key} {...field(key)} type="datetime-local"
        label={label} slotProps={{ inputLabel: { shrink: true }, htmlInput: { step: 'any' } }} />)}</Section>
      <Section title="Event Settings">
        {readOnly ? <TextField label="Status" disabled value={EVENT_STATUS_LABELS[values.status as EventInput['status']] ?? (values.status || '—')} /> :
          pick('status', 'Status', Object.entries(EVENT_STATUS_LABELS))}
        {readOnly ? <TextField label="Ticket Refund Policy" disabled value={REFUND_POLICY_LABELS[values.refundPolicy as EventInput['refundPolicy']] ?? '—'} /> :
          pick('refundPolicy', 'Ticket Refund Policy', Object.entries(REFUND_POLICY_LABELS))}
      </Section>
    </Stack>
  </RightDrawer>;
}
