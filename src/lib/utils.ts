export { cn } from "cn";

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function calculateWorkHours(
  punchIn: Date | string,
  punchOut: Date | string
): number {
  const start = typeof punchIn === "string" ? new Date(punchIn) : punchIn;
  const end = typeof punchOut === "string" ? new Date(punchOut) : punchOut;
  const ms = end.getTime() - start.getTime();
  if (!Number.isFinite(ms) || ms < 0) return 0;
  const hours = ms / (1000 * 60 * 60);
  return Math.round(hours * 100) / 100;
}
