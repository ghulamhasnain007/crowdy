import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import { dateTime, money } from "../../format";
import type { CRMSummary, LeadItem, QueryItem } from "../../types";

export default function Dashboard() {
  const [summary, setSummary] = useState<CRMSummary | null>(null);
  const [recentQueries, setRecentQueries] = useState<QueryItem[]>([]);
  const [hotLeads, setHotLeads] = useState<LeadItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.summary(),
      api.queries({ limit: 5 } as any),
      api.leads({ limit: 5 } as any),
    ])
      .then(([s, q, l]) => {
        setSummary(s);
        setRecentQueries(q.items);
        setHotLeads(l.items);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="muted" style={{ padding: "2rem 0" }}>Loading overview...</p>;

  const openQueries = summary ? (summary.queries["new"] || 0) + (summary.queries["open"] || 0) : 0;
  const newLeads = summary ? summary.leads["new"] || 0 : 0;
  const wonDeals = summary ? summary.deals["won"] || 0 : 0;
  const mkt = summary?.marketing;

  return (
    <div>
      <div className="page-head" style={{ marginBottom: "1.75rem" }}>
        <div>
          <h1>Overview</h1>
          <p className="muted">Customer inquiries, sales leads, won deals, and campaign performance</p>
        </div>
        <div style={{ display: "flex", gap: "0.6rem" }}>
          <Link to="/admin/inbox" className="btn primary small">Inquiries</Link>
          <Link to="/admin/leads" className="btn secondary small">Leads</Link>
          <Link to="/admin/campaigns" className="btn secondary small">Campaigns</Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="metric-grid">
        <div className="metric-card">
          <span className="title">Open Inquiries</span>
          <span className="value">{openQueries}</span>
          <span className="subtext" style={{ color: "#065f46", fontWeight: 600 }}>Waiting for a reply</span>
        </div>
        <div className="metric-card">
          <span className="title">New Leads</span>
          <span className="value">{newLeads}</span>
          <span className="subtext">From forms &amp; campaigns</span>
        </div>
        <div className="metric-card">
          <span className="title">Won Deals</span>
          <span className="value" style={{ color: "#065f46" }}>{wonDeals}</span>
          <span className="subtext">Closed sales</span>
        </div>
        <div className="metric-card">
          <span className="title">Campaign ROI</span>
          <span className="value" style={{ color: "#0f766e" }}>{mkt?.overall_roi || 0}%</span>
          <span className="subtext">{money(mkt?.total_attributed_revenue || 0)} attributed</span>
        </div>
      </div>

      {/* Two columns: Recent Inquiries & Top Leads */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        {/* Left: Recent Inquiries */}
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 style={{ fontSize: "1.15rem" }}>Recent Inquiries</h2>
              <span className="small muted">Latest customer messages</span>
            </div>
            <Link to="/admin/inbox" className="small" style={{ fontWeight: 600 }}>View all &rarr;</Link>
          </div>
          <div className="panel-body">
            {recentQueries.length === 0 ? (
              <p className="muted small">No inquiries received yet.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
                {recentQueries.map((q) => (
                  <Link
                    key={q.id}
                    to={`/admin/inbox?selected=${q.id}`}
                    style={{
                      textDecoration: "none",
                      color: "inherit",
                      padding: "0.75rem 1rem",
                      border: "1px solid #e2e8f0",
                      borderRadius: "6px",
                      display: "block",
                      background: "#ffffff",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontWeight: 600, fontSize: "0.92rem" }}>{q.subject}</span>
                      <span className={`pill ${q.priority === "urgent" ? "bad" : q.priority === "high" ? "warn" : "neutral"}`}>
                        {q.priority_label}
                      </span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: "0.4rem", fontSize: "0.8rem" }} className="muted">
                      <span>{q.ticket_number} &middot; {q.category_label}</span>
                      <span>{dateTime(q.created_at)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Top Qualified Leads */}
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 style={{ fontSize: "1.15rem" }}>Top Leads</h2>
              <span className="small muted">Scored by interest and fit</span>
            </div>
            <Link to="/admin/leads" className="small" style={{ fontWeight: 600 }}>View all &rarr;</Link>
          </div>
          <div className="panel-body">
            {hotLeads.length === 0 ? (
              <p className="muted small">No leads registered yet.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
                {hotLeads.map((l) => {
                  const isHot = l.score_grade === "hot";
                  const isCold = l.score_grade === "cold";
                  return (
                    <Link
                      key={l.id}
                      to={`/admin/leads/${l.id}`}
                      style={{
                        textDecoration: "none",
                        color: "inherit",
                        padding: "0.75rem 1rem",
                        border: "1px solid #e2e8f0",
                        borderRadius: "6px",
                        display: "block",
                        background: "#ffffff",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontWeight: 600, fontSize: "0.92rem" }}>{l.title}</span>
                        <span className={`pill ${isHot ? "grade-a" : isCold ? "grade-c" : "grade-b"}`}>
                          {isHot ? "Grade A" : isCold ? "Grade C" : "Grade B"} &middot; {l.ai_score}/100
                        </span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "0.4rem", fontSize: "0.8rem" }} className="muted">
                        <span>{l.lead_number} &middot; {l.stage_label}</span>
                        <span style={{ fontWeight: 600, color: "#0f172a" }}>{money(l.estimated_value, l.currency)}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
