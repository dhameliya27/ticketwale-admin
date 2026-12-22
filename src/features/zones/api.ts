import { websiteApiPath } from '../../config/api';
import { request } from '../../services/apiClient';
import type { DirectoryPage } from '../management/types';
import { getWorkspace, type Page, type Search } from '../workspace/api';

export type MasterInput = {
  code: string; name: string; description: string;
  personsPerTicket: number; isSeasonPass: boolean; isActive: boolean;
};
export type Master = MasterInput & { id: string; legacyType: string; canEditCode?: boolean };
export const zoneStatuses = { DRAFT: 'Draft', ACTIVE: 'Active', INACTIVE: 'Inactive', SOLD_OUT: 'Sold out' } as const;
export type ZoneStatus = keyof typeof zoneStatuses;
export type SeasonPass = { enabled: boolean; validFrom: string | null; validUntil: string | null };
export type ZoneTicket = {
  id: string; masterCategoryId: string | null; type: string | null; name: string; description: string;
  price: number | null; personsPerTicket: number | null; totalQuantity: number | null;
  soldQuantity: number | null; holdQuantity: number | null; availableQuantity: number | null;
  bookingStart: string | null; bookingEnd: string | null; isEnabled: boolean; isActive: boolean; isSeasonPass: boolean;
  seasonPass: SeasonPass | null; canRemove: boolean; identityLocked: boolean;
};
export type Zone = {
  id: string; zoneName: string; description: string; status: ZoneStatus | string | null;
  totalCapacity: number | null; availableSeats: number | null; soldSeats: number | null; holdQuantity: number | null;
  price: number | null; main_image: string | null; g_images: string[]; revision: string | null;
  canEditCapacity: boolean; syncPending: boolean; ticketCategories: ZoneTicket[];
};
export type DeletionPreview = Pick<Zone, 'zoneName' | 'totalCapacity' | 'availableSeats' | 'soldSeats' | 'holdQuantity'> & {
  eventName: string; categoryCount: number; canDelete: boolean;
  related: { bookings: number; tickets: number; quotas: number; quotaHistory: number };
};

const masters = '/ticket-categories';
const zones = (eventId: string) => '/events/' + eventId + '/zones';
const scoped = (path: string, organizationId?: string) =>
  websiteApiPath + path + (organizationId ? '?' + new URLSearchParams({ organizationId }) : '');
const json = (method: string, value: unknown): RequestInit =>
  ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });

export const listMasters = (query: Search, signal: AbortSignal) => getWorkspace<DirectoryPage<Master>>(masters, query, signal);
export const getMaster = (id: string, signal: AbortSignal) => getWorkspace<Master>(masters + '/' + id, {}, signal);
export const saveMaster = (value: Omit<MasterInput, 'code'> & { code?: string }, id?: string) =>
  request<Master>(scoped(masters + (id ? '/' + id : '')), json(id ? 'PUT' : 'POST', value));
export async function activeMasterOptions(signal: AbortSignal) {
  const options = new Map<string, Master>();
  for (let page = 1; ; page++) {
    const result = await listMasters({ status: 'active', page, pageSize: 50 }, signal);
    for (const item of result.items) options.set(item.id, item);
    if (!result.items.length || page * result.pageSize >= result.total) return [...options.values()];
  }
}
export const deleteMaster = (id: string) => request(scoped(masters + '/' + id), { method: 'DELETE' });
export const listZones = (eventId: string, query: Search, signal: AbortSignal) => getWorkspace<Page>(zones(eventId), query, signal);
export const getZone = (eventId: string, id: string, organizationId: string, signal: AbortSignal) =>
  getWorkspace<{ configuration: Zone }>(zones(eventId) + '/' + id, { organizationId }, signal).then(data => data.configuration);
export const previewZone = (eventId: string, id: string, organizationId: string, signal: AbortSignal) =>
  getWorkspace<DeletionPreview>(zones(eventId) + '/' + id + '/delete-preview', { organizationId }, signal);
export const deleteZone = (eventId: string, id: string, organizationId: string, password: string) =>
  request(scoped(zones(eventId) + '/' + id, organizationId), json('DELETE', { password }));

export function saveZone(eventId: string, organizationId: string, value: object, files: { main?: File; gallery: File[] }, id?: string) {
  const body = new FormData();
  body.append('zone', JSON.stringify(value));
  if (files.main) body.append('main', files.main);
  for (const file of files.gallery) body.append('gallery', file);
  return request<Zone>(scoped(zones(eventId) + (id ? '/' + id : ''), organizationId), { method: id ? 'PUT' : 'POST', body });
}
