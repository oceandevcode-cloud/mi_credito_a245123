const shortDateFormatter = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

const longDateFormatter = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const mediumDateFormatter = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const numericDateFormatter = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: '2-digit',
  year: '2-digit',
  timeZone: 'UTC',
});

function safeDate(value: string): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatShortDate(date: string): string {
  const parsed = safeDate(date);
  return parsed ? shortDateFormatter.format(parsed) : '—';
}

export function formatMediumDate(date: string): string {
  const parsed = safeDate(date);
  return parsed ? mediumDateFormatter.format(parsed) : '—';
}

export function formatLongDate(date: string): string {
  const parsed = safeDate(date);
  return parsed ? longDateFormatter.format(parsed) : '—';
}

export function formatNumericDate(date: string): string {
  const parsed = safeDate(date);
  return parsed ? numericDateFormatter.format(parsed) : '—';
}
