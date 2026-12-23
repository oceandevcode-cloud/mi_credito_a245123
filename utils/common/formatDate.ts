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

export function formatShortDate(date: string): string {
  return shortDateFormatter.format(new Date(date));
}

export function formatMediumDate(date: string): string {
  return mediumDateFormatter.format(new Date(date));
}

export function formatLongDate(date: string): string {
  return longDateFormatter.format(new Date(date));
}

export function formatNumericDate(date: string): string {
  return numericDateFormatter.format(new Date(date));
}
