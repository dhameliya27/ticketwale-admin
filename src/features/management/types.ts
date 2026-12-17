import type { WEBSITE_ROLES } from '../../constants/roles';
import type { Organization } from '../auth/types';

export const ORGANIZER_STATUS = {
  ACTIVE: 'active',
  DISABLED: 'disabled',
} as const;

export type OrganizerStatus = (typeof ORGANIZER_STATUS)[keyof typeof ORGANIZER_STATUS];

export const STATUS_LABELS = {
  [ORGANIZER_STATUS.ACTIVE]: 'Active',
  [ORGANIZER_STATUS.DISABLED]: 'Disabled',
} as const satisfies Record<OrganizerStatus, string>;

export interface AccountFields {
  name: string;
  phone: string;
  email: string;
  password: string;
}

export interface OrganizerInput extends AccountFields {
  eventName: string;
  status: OrganizerStatus;
}

export interface UserInput extends AccountFields {
  organizationId?: string;
}

export type OrganizerEdit = Partial<OrganizerInput>;

export interface OrganizerQuery extends DirectoryQuery {
  status?: OrganizerStatus;
}

export interface OrganizerDirectory extends DirectoryPage<OrganizerRow> {
  summary: { total: number; active: number; disabled: number };
}

export interface OrganizerRow extends Omit<OrganizerInput, 'password' | 'eventName'> {
  id: string;
  organizationName: string;
  eventName: string | null;
  role: typeof WEBSITE_ROLES.ORGANIZER;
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
