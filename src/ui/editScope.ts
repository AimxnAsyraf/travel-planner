import { ms } from '../i18n/ms';

/** Each main page edits only its own part of the trip, at /edit/<scope>. */
export const EDIT_SCOPES = ['perjalanan', 'tempahan', 'bajet', 'senarai', 'panduan'] as const;
export type EditScope = (typeof EDIT_SCOPES)[number];

export const SCOPE_PAGE: Record<EditScope, { href: string; label: string }> = {
  perjalanan: { href: '/', label: ms.nav.trip },
  tempahan: { href: '/tempahan', label: ms.nav.bookings },
  bajet: { href: '/bajet', label: ms.nav.budget },
  senarai: { href: '/senarai', label: ms.nav.lists },
  panduan: { href: '/panduan', label: ms.nav.guide },
};

/** An unknown or missing scope (plain /edit) opens the trip editor. */
export const toScope = (s: string | undefined): EditScope =>
  (EDIT_SCOPES as readonly string[]).includes(s ?? '') ? (s as EditScope) : 'perjalanan';

export const editHref = (scope: EditScope) => `/edit/${scope}`;
