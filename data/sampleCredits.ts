import type { ClientReference, Credit } from '@/types/credit';
import { DEMO_TODAY } from '@/data/demoData';

interface SampleCreditRow {
  id: string;
  name: string;
  phone: string;
  birthDate: string;
  curp: string;
  street: string;
  houseNumber: string;
  postalCode: string;
  neighborhood: string;
  houseReferences: string;
  references: ClientReference[];
  promoter: string;
  product: string;
  principal: number;
  installment: number;
  term: number;
  balance: number;
  startDate: string;
  dueDate: string;
  paymentNumber: number;
}

const SAMPLE_CREDIT_ROWS: SampleCreditRow[] = [
  {
    id: 'MC-1048',
    name: 'Mariana Torres',
    phone: '9231234567',
    birthDate: '1990-03-14',
    curp: 'TORG900314MDFRRN05',
    street: 'Independencia',
    houseNumber: '214',
    postalCode: '96980',
    neighborhood: 'Centro',
    houseReferences: 'Casa propia, 6 años viviendo ahí.',
    references: [
      { name: 'Rosa Torres', phone: '9231234501' },
      { name: 'Miguel Torres', phone: '9231234502' },
    ],
    promoter: 'Ana Ruiz',
    product: 'Semanal',
    principal: 4000,
    installment: 620,
    term: 10,
    balance: 3720,
    startDate: '2026-11-06',
    dueDate: DEMO_TODAY,
    paymentNumber: 5,
  },
  {
    id: 'MC-1047',
    name: 'Jorge Méndez',
    phone: '9231234568',
    birthDate: '1988-07-22',
    curp: 'MENJ880722HVZRRN08',
    street: 'Reforma',
    houseNumber: '87',
    postalCode: '96680',
    neighborhood: 'Agua Dulce',
    houseReferences: 'Casa familiar, 12 años viviendo ahí.',
    references: [
      { name: 'Roberto Méndez', phone: '9231234511' },
      { name: 'Laura Méndez', phone: '9231234512' },
    ],
    promoter: 'Luis Vega',
    product: 'Diario',
    principal: 2500,
    installment: 125,
    term: 28,
    balance: 1875,
    startDate: '2026-11-23',
    dueDate: DEMO_TODAY,
    paymentNumber: 14,
  },
  {
    id: 'MC-1046',
    name: 'Elena Navarro',
    phone: '9231234569',
    birthDate: '1995-11-02',
    curp: 'NAVE951102MDFRVR04',
    street: 'Juárez',
    houseNumber: '45',
    postalCode: '96980',
    neighborhood: 'Centro',
    houseReferences: 'Casa rentada, 2 años viviendo ahí.',
    references: [
      { name: 'Patricia Navarro', phone: '9231234521' },
      { name: 'Hugo Navarro', phone: '9231234522' },
    ],
    promoter: 'Ana Ruiz',
    product: 'Bisemanal',
    principal: 5000,
    installment: 775,
    term: 10,
    balance: 4650,
    startDate: '2026-10-01',
    dueDate: '2026-12-10',
    paymentNumber: 5,
  },
  {
    id: 'MC-1045',
    name: 'Daniela Castro',
    phone: '9231234570',
    birthDate: '1992-05-30',
    curp: 'CASD920530MDFRRN09',
    street: 'Lerdo',
    houseNumber: '132',
    postalCode: '96680',
    neighborhood: 'Agua Dulce',
    houseReferences: 'Casa propia, 4 años viviendo ahí.',
    references: [
      { name: 'Carlos Castro', phone: '9231234531' },
      { name: 'Sofía Castro', phone: '9231234532' },
    ],
    promoter: 'Luis Vega',
    product: 'Semanal',
    principal: 3000,
    installment: 402,
    term: 10,
    balance: 2814,
    startDate: '2026-11-16',
    dueDate: '2026-12-14',
    paymentNumber: 4,
  },
  {
    id: 'MC-1044',
    name: 'Ricardo Salas',
    phone: '9231234571',
    birthDate: '1985-01-19',
    curp: 'SALR850119HDFLLN02',
    street: 'Morelos',
    houseNumber: '9',
    postalCode: '96980',
    neighborhood: 'Centro',
    houseReferences: 'Casa propia, 8 años viviendo ahí.',
    references: [
      { name: 'Andrés Salas', phone: '9231234541' },
      { name: 'Mónica Salas', phone: '9231234542' },
    ],
    promoter: 'Ana Ruiz',
    product: 'Diario',
    principal: 2000,
    installment: 100,
    term: 28,
    balance: 1400,
    startDate: '2026-11-23',
    dueDate: '2026-12-14',
    paymentNumber: 15,
  },
];

const BANK_BY_PROMOTER: Record<string, string> = {
  'Ana Ruiz': 'Choapas',
  'Luis Vega': 'Agua Dulce',
};

export const SAMPLE_CREDITS: Credit[] = SAMPLE_CREDIT_ROWS.map(row => ({
  ...row,
  bank: BANK_BY_PROMOTER[row.promoter] ?? null,
  dueDate: row.dueDate,
  pending: false,
}));
