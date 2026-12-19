import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../api";
import { TasksIcon } from "../../components/Icons";
import { EVENT_LABELS, dateTime } from "../../format";

const tone = (o: string) =>
  o === "sent" || o === "ok" || o === "received"
    ? "ok"
    : o === "needs_review"
    ? "warn"
    : o === "error" || o === "rejected"
    ? "bad"
    : "neutral";

const OUTCOME_LABELS: Record<string, string> = {
  ok: "Completed",
  received: "Received",
  sent: "Sent",
  needs_review: "Needs Review",
  error: "Failed",
  rejected: "Blocked",
};

export default function Activity() {
  const [rows, setRows] = useState<Record<string, any>[] | null>(null);
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    api.audit(type || undefined)
      .then((r) => setRows(r.items))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [type]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredRows = useMemo(() => {
    if (!rows) return [];
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      const text = `${r.event_type ?? ""} ${EVENT_LABELS[r.event_type] ?? ""} ${r.email ?? ""} ${r.detail ?? ""} ${r.error_text ?? ""}`.toLowerCase();
      return text.includes(q);
    });
  }, [rows, search]);

  return (
    <div>
      <div
        className="page-head"
        style={{ marginBottom: "1.25rem", gap: "1rem", flexWrap: "wrap", alignItems: "center" }}
      >
        <div>
          <h1 style={{ fontSize: "1.8rem" }}>Activity Log</h1>
          <p className="muted">Recent customer inquiries, lead updates, AI actions, and team activity</p>
        </div>

        <div style={{ display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap" }}>
          <input
            type="search"
            aria-label="Filter activity"
            placeholder="Filter by contact or details..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: "220px" }}
          />
          <select
            aria-label="Filter by event"
            value={type}
            onChange={(e) => setType(e.target.value)}
            style={{ width: "210px" }}
          >
            <option value="">All activity types</option>
            {Object.entries(EVENT_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <button type="button" className="secondary small" onClick={load} disabled={loading}>
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {error && <div className="notice bad" role="alert" style={{ marginBottom: "1rem" }}>{error}</div>}

      <div className="table-wrap">
        {loading && !rows ? (
          <div style={{ padding: "3rem 1.5rem", textAlign: "center" }}>
            <p className="muted">Loading activity...</p>
          </div>
        ) : filteredRows.length === 0 ? (
          <div style={{ padding: "3.25rem 1.5rem", textAlign: "center" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "50%",
                background: "#f1f5f9",
                color: "#64748b",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "0.75rem",
              }}
            >
              <TasksIcon size={20} />
            </div>
            <h3 style={{ fontSize: "1.05rem", marginBottom: "0.35rem" }}>
              {search || type ? "No matching activity" : "No activity yet"}
            </h3>
            <p className="muted small" style={{ maxWidth: "420px", margin: "0 auto 1rem" }}>
              {search || type
                ? "Try clearing your search or selecting a different activity type."
                : "Events will appear here automatically when customers submit inquiries, leads are scored, or your team sends replies."}
            </p>
            {(search || type) && (
              <button
                type="button"
                className="secondary small"
                onClick={() => {
                  setSearch("");
                  setType("");
                }}
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Activity</th>
                <th>Contact</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((r) => (
                <tr key={r.id}>
                  <td className="num" style={{ whiteSpace: "nowrap" }}>{dateTime(r.logged_at)}</td>
                  <td style={{ fontWeight: 600 }}>{EVENT_LABELS[r.event_type] ?? r.event_type}</td>
                  <td>{r.email ?? "—"}</td>
                  <td>
                    <span className={`pill ${tone(r.outcome)}`}>
                      {OUTCOME_LABELS[r.outcome] ?? r.outcome?.replace("_", " ") ?? "—"}
                    </span>
                  </td>
                  <td className="small">
                    <span>{r.error_text ?? r.detail ?? "—"}</span>
                    {r.duration_sec != null && (
                      <span className="muted" style={{ marginLeft: "0.5rem" }}>
                        ({Number(r.duration_sec).toFixed(2)}s)
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
