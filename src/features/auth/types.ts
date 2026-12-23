import type { WEBSITE_ROLES } from '../../constants/roles';

export interface Organization {
  id: string;
  name: string;
}

export type AdminUser =
  | { name: string; role: typeof WEBSITE_ROLES.SUPER_ADMIN; organization: null; delegated?: never }
  | { name: string; role: typeof WEBSITE_ROLES.ORGANIZER; organization: Organization; delegated?: never }
  | { name: string; role: typeof WEBSITE_ROLES.ORGANIZER; organization: Organization;
      delegated: { name: string; permissions: string[]; events: Organization[] | null } };

export interface Credentials {
  email: string;
  password: string;
  rememberMe: boolean;
}
