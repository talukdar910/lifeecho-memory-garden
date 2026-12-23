export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  // Date-only values are calendar dates: read them at local noon so no timezone shifts the day.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00`) : new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
}

export function lifeYears(birth: string | null, death: string | null): string {
  const year = (value: string | null) => (value ? value.slice(0, 4) : "");
  const from = year(birth);
  const to = year(death);
  if (from && to) return `${from} – ${to}`;
  return from || to;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "")).toUpperCase() || "?";
}

export const PRIVACY_LABEL: Record<string, string> = { private: "Only me", legacy: "Legacy", public: "Public" };
