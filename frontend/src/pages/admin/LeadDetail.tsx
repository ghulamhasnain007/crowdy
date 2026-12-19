import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ApiError, api } from "../../api";
import { dateTime, money } from "../../format";
import type { LeadDetail, PipelineItem } from "../../types";

export default function LeadDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState<LeadDetail | null>(null);
  const [pipeline, setPipeline] = useState<PipelineItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);

  // Convert modal state
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [dealTitle, setDealTitle] = useState("");
  const [dealAmount, setDealAmount] = useState("");

  // Activity logger state
  const [actType, setActType] = useState("note");
  const [actSummary, setActSummary] = useState("");
  const [actDetail, setActDetail] = useState("");

  const load = () => {
    setLoading(true);
    api.lead(id)
      .then((d) => {
        setData(d);
        setDealTitle(d.lead.title);
        setDealAmount(d.lead.estimated_value?.toString() || "");
      })
      .catch((err) => setError((err as ApiError).message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  useEffect(() => {
    if (!data) return;
    api.pipelines("lead")
      .then((res) => setPipeline(res.items.find((item) => item.id === data.lead.pipeline_id) ?? null))
      .catch((err) => setError((err as ApiError).message));
  }, [data?.lead.pipeline_id]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  async function handleStageChange(stage: string) {
    try {
      if (!data) return;
      await api.updateLeadStage(id, stage, data.lead.pipeline_id);
      setToast("Lead stage updated");
      load();
    } catch (err) {
      setError((err as ApiError).message);
    }
  }

  async function handleRescore() {
    setBusy(true);
    try {
      await api.rescoreLead(id);
      setToast("Score refresh added to the work queue");
      load();
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleReviewScore(applySuggestedStage: boolean) {
    setBusy(true);
    try {
      await api.reviewLeadScore(id, applySuggestedStage);
      setToast(applySuggestedStage ? "Suggested stage applied and score reviewed" : "Score marked as reviewed");
      load();
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleConvertLead(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.convertLead(id, {
        deal_title: dealTitle,
        amount: dealAmount ? parseFloat(dealAmount) : undefined,
      });
      setShowConvertModal(false);
      setToast("Lead successfully converted to Deal!");
      navigate("/admin/deals");
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddActivity(e: FormEvent) {
    e.preventDefault();
    if (!actSummary.trim() || !data) return;
    setBusy(true);
    try {
      await api.createActivity({
        contact_id: data.contact.id,
        lead_id: data.lead.id,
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

  if (loading) return <p className="muted">Loading lead details...</p>;
  if (!data) return <div className="notice bad">{error || "Lead not found"}</div>;

  const { lead, contact, activities } = data;
  const scoreReady = lead.ai_score_status === "completed" || lead.ai_score_status === "legacy";
  const isHot = scoreReady && lead.score_grade === "hot";
  const isCold = scoreReady && lead.score_grade === "cold";

  return (
    <div>
      <p className="small" style={{ marginBottom: "0.8rem" }}>
        <Link to="/admin/leads">&larr; Back to Leads</Link>
      </p>

      {toast && <div className="notice ok" style={{ marginBottom: "1rem" }}>{toast}</div>}
      {error && <div className="notice bad" style={{ marginBottom: "1rem" }}>{error}</div>}

      <div className="page-head" style={{ marginBottom: "1.5rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.8rem" }}>
            <h1 style={{ fontSize: "1.8rem", margin: 0 }}>{lead.title}</h1>
            <span style={{ fontFamily: "monospace" }} className="muted">{lead.lead_number}</span>
          </div>
          <p className="muted" style={{ margin: "0.4rem 0 0 0" }}>
            Contact: <Link to={`/admin/contacts/${contact.id}`} style={{ fontWeight: 600 }}>{contact.full_name}</Link>
            {contact.company_name ? ` &middot; ${contact.company_name}` : ""} &middot; {contact.email} &middot; {contact.phone}
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.8rem", alignItems: "center" }}>
          <select
            aria-label="Lead stage"
            value={lead.stage}
            onChange={(e) => handleStageChange(e.target.value)}
            disabled={!pipeline}
          >
            {pipeline?.stages.map((stage) => <option key={stage.key} value={stage.key}>{stage.name}</option>)}
          </select>

          {lead.stage !== "won" && (
            <button className="primary" onClick={() => setShowConvertModal(true)}>
              Convert to Deal
            </button>
          )}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "1.5rem" }}>
        {/* Left Column: Details & Timeline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* AI Score Card */}
          <div className="panel" style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "1.25rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <div>
                <h2 style={{ fontSize: "1.15rem", margin: 0 }}>Lead Score</h2>
                <span className="small muted">Estimated fit and buying interest</span>
              </div>
              <button className="secondary small" onClick={handleRescore} disabled={busy}>
                {busy ? "Scoring..." : "Refresh Score"}
              </button>
            </div>

            {lead.ai_score_status === "pending" && (
              <p className="notice" role="status">A score is being prepared.</p>
            )}
            {lead.ai_score_status === "failed" && (
              <p className="notice bad" role="alert">A score could not be prepared. Refresh the score to try again.</p>
            )}
            {lead.ai_score_status === "legacy" && (
              <p className="notice" role="status">This score predates review tracking. Refresh it before relying on the recommendation.</p>
            )}

            {scoreReady && (
            <div style={{ display: "flex", gap: "1.5rem", alignItems: "center" }}>
              <div style={{ textAlign: "center", padding: "1rem 1.5rem", background: isHot ? "#ecfdf5" : isCold ? "#f1f5f9" : "#fffbeb", border: `1px solid ${isHot ? "#a7f3d0" : isCold ? "#cbd5e1" : "#fde68a"}`, borderRadius: "8px", minWidth: "140px" }}>
                <span style={{ fontSize: "2.2rem", fontWeight: 800, color: isHot ? "#065f46" : isCold ? "#475569" : "#92400e" }}>
                  {lead.ai_score}
                </span>
                <span style={{ fontSize: "0.75rem", display: "block" }} className="muted">OUT OF 100</span>
                <span className={`pill ${isHot ? "grade-a" : isCold ? "grade-c" : "grade-b"}`} style={{ marginTop: "0.5rem" }}>
                  {isHot ? "Hot" : isCold ? "Cold" : "Warm"}
                </span>
              </div>

              <div>
                <p style={{ margin: "0 0 0.35rem 0", fontWeight: 700, fontSize: "0.95rem" }}>Why this score</p>
                <p className="muted small" style={{ margin: 0, lineHeight: 1.5 }}>
                  {lead.score_rationale || "Scored based on company details, budget, and notes."}
                </p>
                {lead.suggested_stage && (
                  <p className="small" style={{ margin: "0.55rem 0 0 0" }}>
                    <strong>Suggested stage:</strong>{" "}
                    {pipeline?.stages.find((stage) => stage.key === lead.suggested_stage)?.name ?? lead.suggested_stage}
                  </p>
                )}
                {(() => {
                  const latestScore = activities.find(
                    (a) => a.summary.startsWith("AI Lead Scored:") && a.detail?.includes("Next Step:")
                  );
                  const nextStep = latestScore?.detail?.split("Next Step:")[1]?.trim();
                  return nextStep ? (
                    <p className="small" style={{ margin: "0.55rem 0 0 0", color: "#0f766e", lineHeight: 1.45 }}>
                      <strong>Suggested Next Step:</strong> {nextStep}
                    </p>
                  ) : null;
                })()}
                {lead.ai_score_status === "completed" && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.8rem" }}>
                    {!lead.score_reviewed_at && (
                      <button
                        className="secondary small"
                        disabled={busy}
                        onClick={() => handleReviewScore(false)}
                      >
                        Mark score reviewed
                      </button>
                    )}
                    {lead.suggested_stage && lead.suggested_stage !== lead.stage && (
                      <button
                        className="secondary small"
                        disabled={busy}
                        onClick={() => handleReviewScore(true)}
                      >
                        Apply suggested stage
                      </button>
                    )}
                  </div>
                )}
                {lead.score_reviewed_at && (
                  <p className="small muted" style={{ margin: "0.6rem 0 0 0" }}>Reviewed by a staff member.</p>
                )}
              </div>
            </div>
            )}
          </div>

          {/* Activity Timeline */}
          <div className="panel" style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "1.2rem" }}>
            <h2 style={{ fontSize: "1.2rem", marginBottom: "1rem" }}>Activity & Interactions Timeline</h2>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem", marginBottom: "1.5rem" }}>
              {activities.length === 0 ? (
                <p className="muted small">No logged activities yet.</p>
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
              <h3 style={{ fontSize: "1rem", marginBottom: "0.8rem" }}>Log Note or Call</h3>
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
                placeholder="Additional details..."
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

        {/* Right Column: Lead Metadata */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
          <div className="panel" style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "1.2rem" }}>
            <h3 style={{ fontSize: "1.1rem", marginBottom: "0.8rem" }}>Lead Details</h3>
            <dl className="title-block" style={{ margin: 0 }}>
              <div><dt>Estimated Value</dt><dd>{money(lead.estimated_value, lead.currency)}</dd></div>
              <div><dt>Source</dt><dd>{lead.source}</dd></div>
              <div><dt>Stage</dt><dd><span className="pill">{pipeline?.stages.find((stage) => stage.key === lead.stage)?.name ?? lead.stage_label}</span></dd></div>
              <div><dt>Created</dt><dd>{dateTime(lead.created_at)}</dd></div>
            </dl>
            {lead.notes && (
              <div style={{ marginTop: "1rem", borderTop: "1px solid #edf2f7", paddingTop: "0.8rem" }}>
                <span className="muted small font-bold">Prospect Notes:</span>
                <p style={{ margin: "0.3rem 0 0 0", fontSize: "0.9rem" }}>{lead.notes}</p>
              </div>
            )}
          </div>

          {/* Marketing & Attribution Card */}
          <div className="panel" style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "1.2rem" }}>
            <h3 style={{ fontSize: "1.05rem", marginBottom: "0.8rem" }}>Marketing & Source Attribution</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", fontSize: "0.875rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="muted">Attributed Campaign:</span>
                <span className="font-mono" style={{ fontWeight: 600 }}>{lead.utm_campaign || "Direct Inbound"}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="muted">UTM Source:</span>
                <span>{lead.utm_source || lead.source}</span>
              </div>
              {lead.utm_medium && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span className="muted">UTM Medium:</span>
                  <span>{lead.utm_medium}</span>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="muted">Channel:</span>
                <span className="pill info" style={{ fontSize: "0.75rem" }}>{lead.source}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Convert to Deal Modal */}
      {showConvertModal && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "#fff", padding: "2rem", borderRadius: "8px", width: "450px", maxWidth: "90%" }}>
            <h2 style={{ marginTop: 0 }}>Convert Lead into Deal</h2>
            <form onSubmit={handleConvertLead}>
              <div className="field" style={{ marginBottom: "1rem" }}>
                <label>Deal Title *</label>
                <input
                  type="text"
                  required
                  value={dealTitle}
                  onChange={(e) => setDealTitle(e.target.value)}
                />
              </div>
              <div className="field" style={{ marginBottom: "1.5rem" }}>
                <label>Deal Amount ({lead.currency})</label>
                <input
                  type="number"
                  value={dealAmount}
                  onChange={(e) => setDealAmount(e.target.value)}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.8rem" }}>
                <button type="button" className="secondary" onClick={() => setShowConvertModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary" disabled={busy}>
                  {busy ? "Converting..." : "Confirm Conversion"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
