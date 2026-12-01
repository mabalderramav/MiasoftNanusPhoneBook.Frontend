/** Converts an empty / whitespace-only string to null (for nullable backend fields). */
export function emptyToNull(value: string | null | undefined): string | null {
  const trimmed = (value ?? '').trim();
  return trimmed ? trimmed : null;
}

/** Converts null / undefined to an empty string (form models never hold null). */
export function nullToEmpty(value: string | null | undefined): string {
  return value ?? '';
}

/** Up to two initials from a full name ("Ana Gutiérrez" → "AG"). */
export function initials(name: string | null | undefined): string {
  return (name ?? '')
    .split(/\s+/)
    .filter((word) => !!word)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

/** Capitalises the first letter ("work area" → "Work area"). */
export function capitalize(value: string): string {
  return value ? value[0].toUpperCase() + value.slice(1) : value;
}
