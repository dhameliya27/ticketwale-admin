import type { WEBSITE_ROLES } from '../../constants/roles';

export interface Organization {
  id: string;
  name: string;
}

export type AdminUser =
  | { name: string; role: typeof WEBSITE_ROLES.SUPER_ADMIN; organization: null }
  | { name: string; role: typeof WEBSITE_ROLES.ORGANIZER; organization: Organization };

export interface Credentials {
  email: string;
  password: string;
  rememberMe: boolean;
}
