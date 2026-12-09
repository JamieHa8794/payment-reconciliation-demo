export const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

export function formatDifference(cents: number | undefined): string {
  if (cents === undefined || cents === 0) return '—';
  const sign = cents > 0 ? '+' : '-';
  return `${sign}${currencyFormatter.format(Math.abs(cents) / 100)}`;
}
