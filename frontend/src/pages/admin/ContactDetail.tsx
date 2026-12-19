import { FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ApiError, api } from "../../api";
import { dateTime, money } from "../../format";
import type { Contact360 } from "../../types";

export default function ContactDetail() {
  const { id = "" } = useParams();
  const [data, setData] = useState<Contact360 | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);

  // New activity form
  const [actType, setActType] = useState("note");
  const [actSummary, setActSummary] = useState("");
  const [actDetail, setActDetail] = useState("");

  const load = () => {
    setLoading(true);
    api.contact360(id)
      .then(setData)
      .catch((err) => setError((err as ApiError).message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  async function handleAddActivity(e: FormEvent) {
    e.preventDefault();
    if (!actSummary.trim()) return;
    setBusy(true);
    try {
      await api.createActivity({
        contact_id: id,
        type: actType,
        summary: actSummary,
        detail: actDetail,
      });
      setActSummary("");
      setActDetail("");
      setToast("Activity logged");
      load();
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="muted">Loading Customer 360 profile...</p>;
  if (!data) return <div className="notice bad">{error || "Contact not found"}</div>;

  const { contact, queries, leads, deals, activities } = data;

  return (
    <div>
      <p className="small" style={{ marginBottom: "0.8rem" }}>
        <Link to="/admin/contacts">&larr; Back to Contacts</Link>
      </p>

      {toast && <div className="notice ok" style={{ marginBottom: "1rem" }}>{toast}</div>}
      {error && <div className="notice bad" style={{ marginBottom: "1rem" }}>{error}</div>}

      {/* Customer 360 Profile Header */}
      <div className="panel" style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "1.5rem", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <h1 style={{ fontSize: "1.8rem", margin: 0 }}>{contact.full_name}</h1>
            <p className="muted" style={{ margin: "0.4rem 0" }}>
              {contact.job_title ? `${contact.job_title} at ` : ""}
              <strong>{contact.company_name || "Independent"}</strong>
            </p>
            <p className="small muted" style={{ margin: 0 }}>
              Email: <strong>{contact.email}</strong> &middot; Phone: <strong>{contact.phone}</strong> &middot; Source: <strong>{contact.source}</strong>
            </p>
          </div>
          <span className="pill ok" style={{ fontSize: "0.9rem", textTransform: "capitalize" }}>{contact.status}</span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "1.5rem" }}>
        {/* Support Inquiries */}
        <div className="panel" style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "1.2rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.8rem" }}>
            <h2 style={{ fontSize: "1.2rem", margin: 0 }}>Inquiries & Tickets ({queries.length})</h2>
          </div>
          {queries.length === 0 ? (
            <p className="muted small">No inquiries submitted.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              {queries.map((q) => (
                <Link
                  key={q.id}
                  to={`/admin/inbox?selected=${q.id}`}
                  style={{ textDecoration: "none", color: "inherit", padding: "0.6rem", border: "1px solid #edf2f7", borderRadius: "6px" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontWeight: 600 }}>{q.subject}</span>
                    <span className="pill ok">{q.status_label}</span>
                  </div>
                  <span className="small muted">{q.ticket_number} &middot; {dateTime(q.created_at)}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Sales Leads */}
        <div className="panel" style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "1.2rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.8rem" }}>
            <h2 style={{ fontSize: "1.2rem", margin: 0 }}>Sales Leads ({leads.length})</h2>
          </div>
          {leads.length === 0 ? (
            <p className="muted small">No leads registered.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              {leads.map((l) => (
                <Link
                  key={l.id}
                  to={`/admin/leads/${l.id}`}
                  style={{ textDecoration: "none", color: "inherit", padding: "0.6rem", border: "1px solid #edf2f7", borderRadius: "6px" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontWeight: 600 }}>{l.title}</span>
                    <span className="pill">{l.stage_label}</span>
                  </div>
                  <span className="small muted">{l.lead_number} &middot; {money(l.estimated_value, l.currency)}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Deals & Pipeline */}
      <div className="panel" style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "1.2rem", marginBottom: "1.5rem" }}>
        <h2 style={{ fontSize: "1.2rem", marginBottom: "0.8rem" }}>Deals & Revenue ({deals.length})</h2>
        {deals.length === 0 ? (
          <p className="muted small">No deals linked.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            {deals.map((d) => (
              <div key={d.id} style={{ display: "flex", justifyContent: "space-between", padding: "0.6rem", border: "1px solid #edf2f7", borderRadius: "6px" }}>
                <div>
                  <span style={{ fontWeight: 600 }}>{d.title}</span>
                  <p className="muted small" style={{ margin: "0.2rem 0 0 0" }}>Stage: {d.stage_label}</p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span style={{ fontWeight: 700 }}>{money(d.amount, d.currency)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Customer Activity Timeline */}
      <div className="panel" style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "1.2rem" }}>
        <h2 style={{ fontSize: "1.2rem", marginBottom: "1rem" }}>Activity & Communications Timeline</h2>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem", marginBottom: "1.5rem" }}>
          {activities.length === 0 ? (
            <p className="muted small">No interactions logged yet.</p>
          ) : (
            activities.map((a) => (
              <div key={a.id} style={{ borderLeft: "3px solid #0b6b52", paddingLeft: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem" }} className="muted">
                  <strong style={{ textTransform: "capitalize" }}>{a.type}</strong>
                  <span>{dateTime(a.created_at)}</span>
                </div>
                <p style={{ margin: "0.2rem 0", fontWeight: 600 }}>{a.summary}</p>
                {a.detail && <p className="muted small" style={{ margin: 0 }}>{a.detail}</p>}
              </div>
            ))
          )}
        </div>

        {/* Log Activity Form */}
        <form onSubmit={handleAddActivity} style={{ borderTop: "1px solid #edf2f7", paddingTop: "1rem" }}>
          <h3 style={{ fontSize: "1rem", marginBottom: "0.8rem" }}>Log Note, Call, or Meeting</h3>
          <div className="row" style={{ marginBottom: "0.6rem" }}>
            <select value={actType} onChange={(e) => setActType(e.target.value)} style={{ width: "120px" }}>
              <option value="note">Note</option>
              <option value="call">Call Log</option>
              <option value="email">Email</option>
              <option value="meeting">Meeting</option>
              <option value="task">Task</option>
            </select>
            <input
              type="text"
              placeholder="Summary of interaction..."
              value={actSummary}
              onChange={(e) => setActSummary(e.target.value)}
              style={{ flex: 1 }}
            />
          </div>
          <textarea
            rows={2}
            placeholder="Details or notes..."
            value={actDetail}
            onChange={(e) => setActDetail(e.target.value)}
            style={{ width: "100%", padding: "0.5rem", borderRadius: "6px", border: "1px solid #cbd5e1", marginBottom: "0.6rem" }}
          />
          <button className="secondary small" type="submit" disabled={busy}>
            Log Activity
          </button>
        </form>
      </div>
    </div>
  );
}
