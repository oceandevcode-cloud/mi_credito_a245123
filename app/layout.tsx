import type { Metadata, Viewport } from 'next';
import { Gabarito, Instrument_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import '@/app/globals.css';

const gabarito = Gabarito({
  subsets: ['latin'],
  variable: '--font-gabarito',
  display: 'swap',
});

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-instrument-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'MiCrédito, panel administrativo',
    template: '%s · MiCrédito',
  },
  description:
    'Gestión de cartera de crédito: clientes, solicitudes, cobros, ejecutivos, productos y sucursales.',
};

export const viewport: Viewport = {
  themeColor: '#f3f2e9',
  colorScheme: 'light',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="es-MX" className={`${gabarito.variable} ${instrumentSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
