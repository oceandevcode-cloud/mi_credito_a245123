import type { Metadata } from 'next';
import { ClientDetailView } from '@/components/clients/ClientDetailView';
import { SAMPLE_CREDITS } from '@/data/sampleCredits';
import { buildDirectorySearch, parseDirectoryFilters } from '@/utils/clients/clientDirectory';

interface ClientDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function toSearchString(searchParams: Record<string, string | string[] | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (typeof value === 'string') params.set(key, value);
    else if (Array.isArray(value) && typeof value[0] === 'string') params.set(key, value[0]);
  }
  return params.toString();
}

export async function generateMetadata({ params }: Pick<ClientDetailPageProps, 'params'>): Promise<Metadata> {
  const { id } = await params;
  const client = SAMPLE_CREDITS.find(credit => credit.id === id);

  return {
    title: client ? client.name : 'Cliente no encontrado',
  };
}

export default async function ClientDetailPage({ params, searchParams }: ClientDetailPageProps) {
  const { id } = await params;
  const resolvedSearch = await searchParams;
  // Normalize the directory query so prev/next/back links only carry known filters.
  const directorySearch = buildDirectorySearch(
    parseDirectoryFilters(new URLSearchParams(toSearchString(resolvedSearch))),
  );

  return <ClientDetailView clientId={id} directorySearch={directorySearch} />;
}
