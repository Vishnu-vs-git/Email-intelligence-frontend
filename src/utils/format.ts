export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(dt);
}

export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info";

export function getStatusTone(status: string | null | undefined): BadgeTone {
  switch ((status ?? "").toUpperCase()) {
    case "COMPLETED":
    case "CLEAN":
    case "APPROVED":
      return "success";
    case "PROCESSING":
    case "SCANNING":
    case "RUNNING":
    case "QUEUED":
      return "info";
    case "UPLOADED":
    case "PENDING":
      return "warning";
    case "FAILED":
    case "INFECTED":
    case "ERROR":
    case "REJECTED":
      return "danger";
    default:
      return "neutral";
  }
}
