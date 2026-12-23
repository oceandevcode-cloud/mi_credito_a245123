import type { Role, RoleId } from '@/types/roles';

/** Canonical role codes shared by the UI and Supabase RLS queries. */
export const ROLE_CODES = {
  MANAGER: 'manager',
  EXECUTIVE: 'executive',
  PROMOTER: 'promoter',
} as const;

/*
 * Roles define which records a role can see (scope), which sections appear in
 * its menu and which actions are allowed. Real enforcement will live in the
 * database (RLS); this configuration only drives the demo UI.
 */
export const ROLES: Record<RoleId, Role> = {
  manager: {
    name: 'Gerente',
    scopeLabel: 'Toda la cartera',
    scope: { type: 'all' },
    sections: ['portfolio', 'clients', 'requests', 'payments', 'promoters', 'products', 'banks'],
    can: { activateCredits: true, createPromoter: true },
  },
  promoter: {
    name: 'Ejecutivo',
    scopeLabel: 'Mi cartera',
    scope: { type: 'promoter', promoterName: 'Ana Ruiz', bank: 'Choapas' },
    sections: ['portfolio', 'requests', 'payments', 'products'],
    can: { activateCredits: false, createPromoter: false },
  },
};

export const DEFAULT_ROLE_ID: RoleId = ROLE_CODES.MANAGER;

export const ROLE_IDS = Object.keys(ROLES) as RoleId[];
