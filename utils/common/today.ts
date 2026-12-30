const mexicoDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Mexico_City',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function getMexicoToday(): string {
  const parts = Object.fromEntries(
    mexicoDateFormatter.formatToParts(new Date()).map(part => [part.type, part.value]),
  );

  return `${parts.year}-${parts.month}-${parts.day}`;
}
