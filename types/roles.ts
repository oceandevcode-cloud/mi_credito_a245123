import type { IconName } from '@/types/icon';

export type RoleId = 'manager' | 'promoter';

export type ScopeType = 'all' | 'promoter' | 'bank';

export interface RoleScope {
  type: ScopeType;
  promoterName?: string;
  bank?: string;
}

export interface RolePermissions {
  activateCredits: boolean;
  createPromoter: boolean;
}

export type SectionKey =
  | 'portfolio'
  | 'clients'
  | 'requests'
  | 'payments'
  | 'promoters'
  | 'products'
  | 'banks';

export interface Role {
  name: string;
  scopeLabel: string;
  scope: RoleScope;
  sections: SectionKey[];
  can: RolePermissions;
}

export interface NavigationItem {
  key: SectionKey;
  path: string;
  icon: IconName;
  label: string;
}
