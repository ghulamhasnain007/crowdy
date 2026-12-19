import { FormEvent, useEffect, useState } from "react";
import { ApiError, api } from "../../api";
import { dateTime, money } from "../../format";
import type { CampaignAnalytics, CampaignItem, MarketingOverview, SegmentItem } from "../../types";

export default function Campaigns() {
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [overview, setOverview] = useState<MarketingOverview | null>(null);
  const [segments, setSegments] = useState<SegmentItem[]>([]);
  const [selectedAnalytics, setSelectedAnalytics] = useState<CampaignAnalytics | null>(null);

  const [activeTab, setActiveTab] = useState<"campaigns" | "segments">("campaigns");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  // Create Campaign Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [campaignForm, setCampaignForm] = useState({
    name: "",
    code: "",
    type: "ppc",
    status: "active",
    budget: "",
    actual_cost: "",
    expected_revenue: "",
    utm_source: "",
    utm_medium: "",
    utm_campaign: "",
    description: "",
  });

  // Create Segment Modal State
  const [showSegmentModal, setShowSegmentModal] = useState(false);
  const [segmentForm, setSegmentForm] = useState({
    name: "",
    description: "",
    score_grade: "hot",
    min_value: "",
  });

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.campaigns({ status: statusFilter || undefined, q: search || undefined }),
      api.marketingOverview(),
      api.segments(),
    ])
      .then(([c, o, s]) => {
        setCampaigns(c.items);
        setOverview(o);
        setSegments(s.items);
      })
      .catch((err) => setError((err as ApiError).message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, search]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  async function handleCreateCampaign(e: FormEvent) {
    e.preventDefault();
    if (!campaignForm.name.trim() || !campaignForm.code.trim()) {
      setError("Campaign name and code are required");
      return;
    }
    try {
      await api.createCampaign({
        name: campaignForm.name,
        code: campaignForm.code,
        type: campaignForm.type as any,
        status: campaignForm.status as any,
        budget: campaignForm.budget ? parseFloat(campaignForm.budget) : 0,
        actual_cost: campaignForm.actual_cost ? parseFloat(campaignForm.actual_cost) : 0,
        expected_revenue: campaignForm.expected_revenue ? parseFloat(campaignForm.expected_revenue) : 0,
        utm_source: campaignForm.utm_source || undefined,
        utm_medium: campaignForm.utm_medium || undefined,
        utm_campaign: campaignForm.utm_campaign || campaignForm.code.toLowerCase(),
        description: campaignForm.description || undefined,
      });
      setShowCreateModal(false);
      setCampaignForm({
        name: "",
        code: "",
        type: "ppc",
        status: "active",
        budget: "",
        actual_cost: "",
        expected_revenue: "",
        utm_source: "",
        utm_medium: "",
        utm_campaign: "",
        description: "",
      });
      setToast("Campaign successfully created!");
      loadData();
    } catch (err) {
      setError((err as ApiError).message);
    }
  }

  async function handleCreateSegment(e: FormEvent) {
    e.preventDefault();
    if (!segmentForm.name.trim()) return;
    try {
      await api.createSegment({
        name: segmentForm.name,
        description: segmentForm.description || undefined,
        filter_criteria: {
          score_grade: segmentForm.score_grade,
          min_value: segmentForm.min_value ? parseFloat(segmentForm.min_value) : undefined,
        },
      });
      setShowSegmentModal(false);
      setSegmentForm({ name: "", description: "", score_grade: "hot", min_value: "" });
      setToast("Audience segment created!");
      loadData();
    } catch (err) {
      setError((err as ApiError).message);
    }
  }

  async function viewAnalytics(campaignId: string) {
    try {
      const data = await api.campaignAnalytics(campaignId);
      setSelectedAnalytics(data);
    } catch (err) {
      setError((err as ApiError).message);
    }
  }

  const statusBadge = (status: string, label: string) => {
    switch (status) {
      case "active":
        return <span className="pill grade-a">{label}</span>;
      case "planning":
        return <span className="pill info">{label}</span>;
      case "paused":
        return <span className="pill grade-b">{label}</span>;
      default:
        return <span className="pill grade-c">{label}</span>;
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="page-head" style={{ marginBottom: "1.5rem" }}>
        <div>
          <h1>Marketing & Campaigns</h1>
          <p className="muted">Track marketing campaigns, ad spend, revenue, and customer groups</p>
        </div>
        <div style={{ display: "flex", gap: "0.75rem" }}>
          <button className="secondary" onClick={() => setShowSegmentModal(true)}>
            + New Segment
          </button>
          <button className="primary" onClick={() => setShowCreateModal(true)}>
            + Create Campaign
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: "#fef2f2", color: "#b91c1c", border: "1px solid #fecaca", padding: "0.8rem 1rem", borderRadius: "6px", marginBottom: "1.25rem" }}>
          {error}
        </div>
      )}

      {/* KPI Overview Cards */}
      <div className="metric-grid">
        <div className="metric-card">
          <span className="title">Total Marketing Spend</span>
          <span className="value">{money(overview?.total_spend || 0)}</span>
          <span className="subtext">Budget: {money(overview?.total_budget || 0)}</span>
        </div>
        <div className="metric-card">
          <span className="title">Attributed Won Revenue</span>
          <span className="value" style={{ color: "#065f46" }}>{money(overview?.total_attributed_revenue || 0)}</span>
          <span className="subtext">Direct revenue conversion</span>
        </div>
        <div className="metric-card">
          <span className="title">Overall Marketing ROI</span>
          <span className="value" style={{ color: "#0f766e" }}>{overview?.overall_roi || 0}%</span>
          <span className="subtext">Net return on campaign investment</span>
        </div>
        <div className="metric-card">
          <span className="title">Leads Acquired</span>
          <span className="value">{overview?.total_leads_generated || 0}</span>
          <span className="subtext">Across {overview?.active_campaigns || 0} active campaigns</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", borderBottom: "1px solid #e2e8f0", marginBottom: "1.5rem" }}>
        <button
          className={activeTab === "campaigns" ? "btn primary small" : "btn secondary small"}
          onClick={() => setActiveTab("campaigns")}
          style={{ borderRadius: "6px 6px 0 0" }}
        >
          Campaigns Directory ({campaigns.length})
        </button>
        <button
          className={activeTab === "segments" ? "btn primary small" : "btn secondary small"}
          onClick={() => setActiveTab("segments")}
          style={{ borderRadius: "6px 6px 0 0" }}
        >
          Audience Segments ({segments.length})
        </button>
      </div>

      {activeTab === "campaigns" ? (
        <>
          {/* Filter Bar */}
          <div style={{ display: "flex", gap: "1rem", marginBottom: "1.25rem", alignItems: "center", flexWrap: "wrap" }}>
            <input
              type="search"
              placeholder="Search by name, code, or tracking tag..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: "280px" }}
            />
            <div style={{ display: "flex", gap: "0.5rem" }}>
              {["", "active", "planning", "paused", "completed"].map((st) => (
                <button
                  key={st}
                  className={statusFilter === st ? "primary small" : "secondary small"}
                  onClick={() => setStatusFilter(st)}
                  style={{ textTransform: "capitalize" }}
                >
                  {st || "All Statuses"}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="muted">Loading campaigns data...</p>
          ) : campaigns.length === 0 ? (
            <div className="panel" style={{ padding: "3rem", textAlign: "center" }}>
              <p className="muted">No marketing campaigns registered yet.</p>
              <button className="primary" style={{ marginTop: "1rem" }} onClick={() => setShowCreateModal(true)}>
                Create First Campaign
              </button>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Campaign Code & Name</th>
                    <th>Channel / Type</th>
                    <th>Status</th>
                    <th>Budget</th>
                    <th>Spend</th>
                    <th>Expected Rev.</th>
                    <th>Campaign Tag</th>
                    <th>Created</th>
                    <th>Performance</th>
                  </tr>
                </thead>
                <tbody>
                  {campaigns.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <span style={{ fontWeight: 700, display: "block" }}>{c.name}</span>
                        <span className="font-mono small muted">{c.code}</span>
                      </td>
                      <td>
                        <span className="pill info">{c.type_label}</span>
                      </td>
                      <td>{statusBadge(c.status, c.status_label)}</td>
                      <td>{money(c.budget)}</td>
                      <td>{money(c.actual_cost)}</td>
                      <td>{money(c.expected_revenue)}</td>
                      <td>
                        <span className="font-mono small muted" style={{ background: "#f1f5f9", padding: "2px 6px", borderRadius: "4px" }}>
                          {c.utm_campaign || "—"}
                        </span>
                      </td>
                      <td className="small muted">{dateTime(c.created_at)}</td>
                      <td>
                        <button className="secondary small" onClick={() => viewAnalytics(c.id)}>
                          View ROI &rarr;
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        /* Segments Tab */
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
            <p className="muted">Group contacts and leads by score or deal value for targeted outreach.</p>
            <button className="primary small" onClick={() => setShowSegmentModal(true)}>
              + Add Segment
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "1.25rem" }}>
            {segments.map((s) => (
              <div key={s.id} className="panel" style={{ padding: "1.25rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.5rem" }}>
                  <h3 style={{ fontSize: "1.05rem" }}>{s.name}</h3>
                  <span className="pill grade-a">{s.member_count} Members</span>
                </div>
                <p className="small muted" style={{ marginBottom: "0.8rem" }}>
                  {s.description || "Filtered group based on lead score and deal value"}
                </p>
                <div style={{ background: "#f8fafc", padding: "0.6rem 0.8rem", borderRadius: "6px", border: "1px solid #e2e8f0" }}>
                  <span className="small muted" style={{ display: "block", fontWeight: 600, marginBottom: "0.2rem" }}>Rules:</span>
                  <pre style={{ margin: 0, fontSize: "0.75rem", fontFamily: "monospace" }}>
                    {JSON.stringify(s.filter_criteria, null, 2)}
                  </pre>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Analytics Modal */}
      {selectedAnalytics && (
        <div className="modal-overlay" onClick={() => setSelectedAnalytics(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.25rem", borderBottom: "1px solid #e2e8f0", paddingBottom: "0.75rem" }}>
              <div>
                <h2 style={{ fontSize: "1.3rem" }}>Campaign Performance Analytics</h2>
                <p className="muted small">{selectedAnalytics.campaign_name} ({selectedAnalytics.campaign_code})</p>
              </div>
              <button className="secondary small" onClick={() => setSelectedAnalytics(null)}>Close</button>
            </div>

            <div className="metric-grid" style={{ marginBottom: "1.5rem" }}>
              <div className="metric-card">
                <span className="title">Leads Captured</span>
                <span className="value">{selectedAnalytics.leads_count}</span>
                <span className="subtext">From tracking attribution</span>
              </div>
              <div className="metric-card">
                <span className="title">Deals Closed Won</span>
                <span className="value">{selectedAnalytics.deals_count}</span>
                <span className="subtext">Conv. Rate: {selectedAnalytics.conversion_rate}%</span>
              </div>
              <div className="metric-card">
                <span className="title">Attributed Revenue</span>
                <span className="value" style={{ color: "#065f46" }}>{money(selectedAnalytics.attributed_revenue)}</span>
                <span className="subtext">Closed pipeline value</span>
              </div>
              <div className="metric-card">
                <span className="title">Calculated ROI</span>
                <span className="value" style={{ color: "#0f766e" }}>{selectedAnalytics.roi_percentage}%</span>
                <span className="subtext">Spend: {money(selectedAnalytics.actual_cost)}</span>
              </div>
            </div>

            <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <h4 style={{ fontSize: "0.95rem", marginBottom: "0.5rem" }}>Attribution Formula & Tracking</h4>
              <p className="small muted">
                Leads tagged with this campaign code or matching UTM query parameters (<code>utm_campaign={selectedAnalytics.campaign_code.toLowerCase()}</code>) are automatically associated. When an agent converts an attributed lead into a Deal and marks it Closed Won, the full deal value is credited to this campaign's ROI.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Create Campaign Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: "1rem", fontSize: "1.3rem" }}>Create New Campaign</h2>
            <form onSubmit={handleCreateCampaign}>
              <div className="field">
                <label>Campaign Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Q1 2026 Enterprise Cloud Growth"
                  value={campaignForm.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    const codeGuess = val.replace(/[^a-zA-Z0-9]/g, "-").toUpperCase().slice(0, 24);
                    setCampaignForm({
                      ...campaignForm,
                      name: val,
                      code: campaignForm.code || codeGuess,
                      utm_campaign: campaignForm.utm_campaign || codeGuess.toLowerCase(),
                    });
                  }}
                />
              </div>

              <div className="row">
                <div className="field">
                  <label>Campaign Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CAMP-2026-Q1"
                    value={campaignForm.code}
                    onChange={(e) => setCampaignForm({ ...campaignForm, code: e.target.value.toUpperCase() })}
                  />
                  <p className="hint">Unique identifier used for tracking</p>
                </div>
                <div className="field">
                  <label>Channel / Type</label>
                  <select
                    value={campaignForm.type}
                    onChange={(e) => setCampaignForm({ ...campaignForm, type: e.target.value })}
                  >
                    <option value="ppc">PPC & Paid Search</option>
                    <option value="web_form">Inbound Web Form</option>
                    <option value="email">Email Marketing</option>
                    <option value="social">Social Media Campaign</option>
                    <option value="event">Webinar / Conference</option>
                    <option value="referral">Partner & Referral</option>
                  </select>
                </div>
              </div>

              <div className="row">
                <div className="field">
                  <label>Budget Allocation ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="5000"
                    value={campaignForm.budget}
                    onChange={(e) => setCampaignForm({ ...campaignForm, budget: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Actual Spend ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="2000"
                    value={campaignForm.actual_cost}
                    onChange={(e) => setCampaignForm({ ...campaignForm, actual_cost: e.target.value })}
                  />
                </div>
              </div>

              <div className="row">
                <div className="field">
                  <label>Campaign Tag (utm_campaign)</label>
                  <input
                    type="text"
                    placeholder="e.g. q1_cloud"
                    value={campaignForm.utm_campaign}
                    onChange={(e) => setCampaignForm({ ...campaignForm, utm_campaign: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Traffic Source (utm_source)</label>
                  <input
                    type="text"
                    placeholder="e.g. google, linkedin"
                    value={campaignForm.utm_source}
                    onChange={(e) => setCampaignForm({ ...campaignForm, utm_source: e.target.value })}
                  />
                </div>
              </div>

              <div className="field">
                <label>Campaign Objectives & Description</label>
                <textarea
                  rows={2}
                  placeholder="Target audience, offer details, and success milestones..."
                  value={campaignForm.description}
                  onChange={(e) => setCampaignForm({ ...campaignForm, description: e.target.value })}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "1.5rem" }}>
                <button type="button" className="secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary">
                  Launch Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Segment Modal */}
      {showSegmentModal && (
        <div className="modal-overlay" onClick={() => setShowSegmentModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: "1rem", fontSize: "1.3rem" }}>Create Audience Segment</h2>
            <form onSubmit={handleCreateSegment}>
              <div className="field">
                <label>Segment Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. High Intent Enterprise Leads"
                  value={segmentForm.name}
                  onChange={(e) => setSegmentForm({ ...segmentForm, name: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Description</label>
                <input
                  type="text"
                  placeholder="e.g. Leads scored Grade A or high estimated deal values"
                  value={segmentForm.description}
                  onChange={(e) => setSegmentForm({ ...segmentForm, description: e.target.value })}
                />
              </div>
              <div className="row">
                <div className="field">
                  <label>Filter: Qualification Grade</label>
                  <select
                    value={segmentForm.score_grade}
                    onChange={(e) => setSegmentForm({ ...segmentForm, score_grade: e.target.value })}
                  >
                    <option value="hot">Grade A (High Intent)</option>
                    <option value="warm">Grade B (Qualified)</option>
                    <option value="cold">Grade C (General)</option>
                  </select>
                </div>
                <div className="field">
                  <label>Filter: Minimum Value ($)</label>
                  <input
                    type="number"
                    placeholder="10000"
                    value={segmentForm.min_value}
                    onChange={(e) => setSegmentForm({ ...segmentForm, min_value: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "1.5rem" }}>
                <button type="button" className="secondary" onClick={() => setShowSegmentModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary">
                  Save Segment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
