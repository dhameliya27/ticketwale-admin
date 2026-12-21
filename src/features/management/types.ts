import type { WEBSITE_ROLES } from '../../constants/roles';
import type { Organization } from '../auth/types';

export const ORGANIZER_STATUS = {
  ACTIVE: 'active',
  DISABLED: 'disabled',
  PENDING_APPROVAL: 'pending_approval',
} as const;

export type OrganizerStatus = (typeof ORGANIZER_STATUS)[keyof typeof ORGANIZER_STATUS];
export type OrganizerAccessStatus = Exclude<OrganizerStatus, typeof ORGANIZER_STATUS.PENDING_APPROVAL>;

export const STATUS_LABELS = {
  [ORGANIZER_STATUS.ACTIVE]: 'Active',
  [ORGANIZER_STATUS.DISABLED]: 'Disabled',
  [ORGANIZER_STATUS.PENDING_APPROVAL]: 'Pending Approval',
} as const satisfies Record<OrganizerStatus, string>;

export interface AccountFields {
  name: string;
  phone: string;
  email: string;
  password: string;
}

export interface OrganizerProfileFields {
  logo?: string | null;
  t_c?: string | null;
  notes?: string | null;
}

export interface OrganizerContactFields {
  contact_person: string;
  contact_email: string;
  contact_phone: string;
}

export interface OrganizerInput extends OrganizerContactFields, OrganizerProfileFields {
  password: string;
  eventName: string;
  status: OrganizerAccessStatus;
}

export interface OrganizerDeletePreview {
  organizationName: string;
  previewRef: string;
  blockers: string[];
  canDelete: boolean;
  truncated: boolean;
  phase: 'review' | 'checking' | 'approved' | 'files';
  deleted: { label: string; count: number }[];
  retained: { label: string; count: number }[];
  special: { label: string; count: number }[];
  uploads: number;
}

export interface UserInput extends AccountFields {
  organizationId?: string;
}

export type OrganizerEdit = Partial<OrganizerInput>;

export interface OrganizerQuery extends DirectoryQuery {
  status?: OrganizerStatus;
}

export interface OrganizerDirectory extends DirectoryPage<OrganizerRow> {
  summary: { total: number; active: number; disabled: number; pendingApproval?: number };
}

export interface OrganizerRow extends Omit<OrganizerInput, 'password' | 'eventName' | 'status'> {
  id: string;
  organizationName: string;
  contactSyncPending?: boolean;
  eventName: string | null;
  status: OrganizerStatus;
  role: typeof WEBSITE_ROLES.ORGANIZER;
  createdAt?: string | null;
  description?: string | null;
  registration?: { registeredAt: string; emailVerified: boolean; phoneVerified: boolean };
  activationNotification?: 'sent' | 'failed' | 'unconfigured';
}

export interface UserRow extends Omit<AccountFields, 'password'> {
  id: string;
  organization: Organization;
  role: typeof WEBSITE_ROLES.USER;
}

export interface DirectoryQuery {
  q: string;
  page: number;
  pageSize: number;
  organizationId?: string;
}

export interface DirectoryPage<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}
