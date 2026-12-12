// Shared French formats for the /energie page.
// The server runs in UTC (Vercel), so the time zone must be explicit.
const parisDateTime = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  dateStyle: "long",
  timeStyle: "short",
});
const parisTime = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  timeStyle: "short",
});
const oneDecimal = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const integer = new Intl.NumberFormat("fr-FR");
const percentFormat = new Intl.NumberFormat("fr-FR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatParisDateTime(isoDate: string) {
  return parisDateTime.format(new Date(isoDate));
}

export function formatParisTime(isoDate: string) {
  return parisTime.format(new Date(isoDate));
}

export function formatInteger(value: number) {
  return integer.format(value);
}

// The non-breaking space keeps the unit on the same line as the number.
export function formatGigawatts(megawatts: number) {
  return `${oneDecimal.format(megawatts / 1000)} GW`;
}

// Shares are stored as 0-100, but the "percent" style expects a fraction (0-1).
export function formatPercent(value: number) {
  return percentFormat.format(value / 100);
}
