export const WEBSITE_ROLES = {
  SUPER_ADMIN: 'super_admin',
  ORGANIZER: 'organizer',
  USER: 'user',
} as const;

export type WebsiteRole = (typeof WEBSITE_ROLES)[keyof typeof WEBSITE_ROLES];

export const WEBSITE_ROLE_LABELS = {
  [WEBSITE_ROLES.SUPER_ADMIN]: 'Super Admin',
  [WEBSITE_ROLES.ORGANIZER]: 'Organizer',
  [WEBSITE_ROLES.USER]: 'User',
} as const satisfies Record<WebsiteRole, string>;
