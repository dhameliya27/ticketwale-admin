import { websiteApiPath, uploadApiPath } from '../../config/api';
import { getOrganizations } from '../auth/services/authApi';
import type { Organization } from '../auth/types';
import type { DirectoryPage, DirectoryQuery } from '../management/types';
import { ApiError, request } from '../../services/apiClient';

export const EVENT_STATUS = { DRAFT: 'draft', PUBLISHED: 'published' } as const;
export const REFUND_POLICY = { REFUNDABLE: 'refundable', NON_REFUNDABLE: 'non-refundable' } as const;
export const EVENT_STATUS_LABELS = { [EVENT_STATUS.DRAFT]: 'Draft', [EVENT_STATUS.PUBLISHED]: 'Published' } as const;
export const REFUND_POLICY_LABELS = {
  [REFUND_POLICY.REFUNDABLE]: 'Refundable',
  [REFUND_POLICY.NON_REFUNDABLE]: 'Non-refundable',
} as const;
export const IMAGE_LIMIT = 5 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const IMAGE_RATIOS = { main: [4, 5], gallery: [16, 9] } as const;
export type ImageSlot = keyof typeof IMAGE_RATIOS;
export type Category = { id: string; name: string };
export type EventInput = {
  organizationId?: string; categoryId: string; name: string; description: string;
  venueName: string; city: string; state: string; locationLink: string; address: string;
  startsAt: string; endsAt: string; bookingStartsAt: string; bookingEndsAt: string;
  status: keyof typeof EVENT_STATUS_LABELS; refundPolicy: keyof typeof REFUND_POLICY_LABELS;
};
export type EventRecord = Omit<EventInput, 'status' | 'refundPolicy' | 'categoryId'> & {
  inventory?: { capacity: number; sold: number; available: number } | null;
  id: string; categoryId: string | null; category: string | null; organization: string | null;
  status: string | null; refundPolicy: EventInput['refundPolicy'] | null;
  mainImage: string | null; galleryImage: string | null;
};
type EventQuery = DirectoryQuery & { organizationId?: string; categoryId?: string; status?: string };
const categories = websiteApiPath + '/master/event-categories';
const events = websiteApiPath + '/events';

function list<T>(path: string, query: EventQuery, signal: AbortSignal) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value) params.set(key, String(value));
  return request<T>(path + '?' + params, { signal });
}

export const listCategories = (query: DirectoryQuery, signal: AbortSignal) => list<DirectoryPage<Category>>(categories, query, signal);
type EventDirectory = DirectoryPage<EventRecord> & { summary: { total: number; draft: number; published: number } };
export const listEvents = (query: EventQuery, signal: AbortSignal) => list<EventDirectory>(events, query, signal);
export const getEvent = (id: string, signal: AbortSignal) => request<EventRecord>(events + '/' + id, { signal });
export const getCategory = (id: string, signal: AbortSignal) => request<Category>(categories + '/' + id, { signal });
export const deleteCategory = (id: string) => request<{ id: string }>(categories + '/' + id, { method: 'DELETE' });

export function saveCategory(name: string, id?: string) {
  return request<Category>(categories + (id ? '/' + id : ''), {
    method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }),
  });
}

export async function categoryOptions(signal: AbortSignal) {
  const items: Category[] = [];
  for (let page = 1; ; page++) {
    const result = await listCategories({ q: '', page, pageSize: 50 }, signal);
    items.push(...result.items);
    if (!result.items.length || items.length >= result.total) return items;
  }
}

export async function organizationOptions(signal: AbortSignal) {
  const items: Organization[] = [];
  let cursor: string | null = null;
  do {
    const result = await getOrganizations(cursor, signal);
    items.push(...result.items);
    cursor = result.nextCursor;
  } while (cursor);
  return items;
}

export function saveEvent(input: EventInput, files: Partial<Record<ImageSlot, File>>, progress: (value: number) => void, id?: string) {
  const form = new FormData();
  form.append('event', JSON.stringify(input));
  for (const [slot, file] of Object.entries(files)) if (file) form.append(slot, file);
  return new Promise<EventRecord>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(id ? 'PUT' : 'POST', events + (id ? '/' + id : ''));
    xhr.responseType = 'json';
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) progress(Math.round(100 * event.loaded / event.total));
    };
    xhr.onerror = () => reject(new ApiError('Could not reach the backend. Try again.', 503));
    xhr.onload = () => {
      const body = xhr.response;
      if (xhr.status >= 200 && xhr.status < 300 && body?.success === true) resolve(body.data as EventRecord);
      else reject(new ApiError(typeof body?.message === 'string' ? body.message : 'Could not save the event.', xhr.status));
    };
    xhr.send(form);
  });
}

export function eventImageUrl(value: string | null) {
  if (!value) return undefined;
  const relative = /^(?:\/api\/|\/)?uploads\/((?:[\w-]+\/)*[\w.-]+)$/.exec(value);
  if (relative && relative[1] !== '.' && relative[1] !== '..') return uploadApiPath + '/' + relative[1];
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch { /* An unsupported legacy reference has no preview. */ }
}

const istOffset = 330 * 60_000;
export function istInput(value: string | undefined) {
  const time = value ? Date.parse(value) : NaN;
  return Number.isFinite(time) ? new Date(time + istOffset).toISOString().slice(0, -1).replace(/:00\.000$/, '').replace(/\.000$/, '') : '';
}
const formatter = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
export function istDisplay(value: string) {
  return Number.isFinite(Date.parse(value)) ? formatter.format(new Date(value)) : '—';
}
