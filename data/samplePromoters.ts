import type { Promoter } from '@/types/credit';

/**
 * Demo executives. Ana Ruiz and Luis Vega match the promoters referenced by
 * sample credits; the rest give the directory enough variety to try filters.
 */
export const SAMPLE_PROMOTERS: Promoter[] = [
  {
    id: 'PR-001',
    employeeNumber: 'EMP-001',
    name: 'Ana Ruiz',
    birthDate: '1990-03-14',
    curp: 'RUMA900314MVZZRN05',
    phone: '9231234567',
    street: 'Av. Juárez 120',
    neighborhood: 'Centro',
    municipality: 'Minatitlán',
    postalCode: '96700',
    branch: 'Choapas',
    product: 'Semanal',
  },
  {
    id: 'PR-002',
    employeeNumber: 'EMP-002',
    name: 'Luis Vega',
    birthDate: '1985-06-22',
    curp: 'VEGL850622HVZGRS09',
    phone: '9232345678',
    street: 'Calle Hidalgo 45',
    neighborhood: 'La Piña',
    municipality: 'Agua Dulce',
    postalCode: '96600',
    branch: 'Agua Dulce',
    product: 'Diario',
  },
  {
    id: 'PR-003',
    employeeNumber: 'EMP-003',
    name: 'Mariana Solís',
    birthDate: '1992-11-08',
    curp: 'SOLM921108MVZLPS08',
    phone: '9223456789',
    street: 'Prol. Palma 310',
    neighborhood: 'Petrolera',
    municipality: 'Coatzacoalcos',
    postalCode: '96400',
    branch: 'Choapas',
    product: 'Bisemanal',
  },
  {
    id: 'PR-004',
    employeeNumber: 'EMP-004',
    name: 'Pedro Cárdenas',
    birthDate: '1978-12-05',
    curp: 'CARP781205HVZRDR03',
    phone: '9214567890',
    street: 'Calle Lerdo 78',
    neighborhood: 'Obrera',
    municipality: 'Minatitlán',
    postalCode: '96760',
    branch: 'Agua Dulce',
    product: 'Semanal',
  },
];
