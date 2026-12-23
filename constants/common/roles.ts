import type { Role, RoleId } from '@/types/roles';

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

export const DEFAULT_ROLE_ID: RoleId = 'manager';

export const ROLE_IDS = Object.keys(ROLES) as RoleId[];
