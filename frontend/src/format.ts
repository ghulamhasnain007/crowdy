export const money = (amount: number | null, currency: string | null = "USD") =>
  amount === null || amount === undefined
    ? "—"
    : `${currency ?? "USD"} ${Math.round(amount).toLocaleString("en-US")}`.trim();

export const dateTime = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

export const dateOnly = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

export const EVENT_LABELS: Record<string, string> = {
  query_received: "Inquiry received",
  query_ai_triaged: "AI summary ready",
  query_replied: "Reply sent",
  lead_created: "New lead added",
  lead_ai_scored: "Lead scored by AI",
  lead_converted: "Lead converted to deal",
  stage_changed: "Stage updated",
  task_completed: "Task completed",
};
