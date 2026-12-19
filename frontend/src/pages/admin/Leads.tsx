import { useEffect, useState, type DragEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../../api";
import { dateTime, money } from "../../format";
import type { LeadItem, PipelineItem } from "../../types";
import PipelineManager from "./PipelineManager";

const GRADE_FILTERS = [
  { key: "", label: "All Leads" },
  { key: "hot", label: "Hot" },
  { key: "warm", label: "Warm" },
  { key: "cold", label: "Cold" },
];

export default function Leads() {
  const [searchParams] = useSearchParams();
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [pipelines, setPipelines] = useState<PipelineItem[]>([]);
  const [selectedPipelineId, setSelectedPipelineId] = useState("");
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [gradeFilter, setGradeFilter] = useState<string>("");
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ kind: "ok" | "bad"; text: string } | null>(null);
  const selectedPipeline = pipelines.find((pipeline) => pipeline.id === selectedPipelineId);

  const loadPipelines = () =>
    api.pipelines("lead")
      .then((res) => {
        setPipelines(res.items);
        setSelectedPipelineId((current) => {
          if (current && res.items.some((pipeline) => pipeline.id === current)) return current;
          const defaultPipeline = res.items.find((pipeline) => pipeline.is_default) ?? res.items[0];
          if (!defaultPipeline) setLoading(false);
          return defaultPipeline?.id ?? "";
        });
      })
      .catch((error) => {
        setNotice({ kind: "bad", text: error instanceof Error ? error.message : "Could not load pipelines." });
        setLoading(false);
      });

  useEffect(() => {
    void loadPipelines();
  }, []);

  useEffect(() => {
    const q = searchParams.get("q");
    if (q !== null) setSearch(q);
  }, [searchParams]);

  const loadLeads = () => {
    if (!selectedPipelineId) return;
    setLoading(true);
    api.leads({ pipeline_id: selectedPipelineId, score_grade: gradeFilter || undefined, q: search || undefined })
      .then((res) => setLeads(res.items))
      .catch((error) => setNotice({ kind: "bad", text: error instanceof Error ? error.message : "Could not load leads." }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadLeads();
  }, [gradeFilter, search, selectedPipelineId]);

  async function handleMoveStage(leadId: string, stage: string, pipelineId = selectedPipelineId) {
    try {
      await api.updateLeadStage(leadId, stage, pipelineId);
      setNotice(null);
      loadLeads();
      void loadPipelines();
    } catch (error) {
      setNotice({ kind: "bad", text: error instanceof Error ? error.message : "Could not move lead." });
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>, stage: string) {
    event.preventDefault();
    const leadId = event.dataTransfer.getData("text/plain");
    if (leadId) void handleMoveStage(leadId, stage);
  }

  function updatePipeline(pipeline: PipelineItem) {
    setPipelines((current) => current.some((item) => item.id === pipeline.id)
      ? current.map((item) => item.id === pipeline.id ? pipeline : item)
      : [...current, pipeline]);
  }

  function handlePipelineDeleted(pipelineId: string) {
    setPipelines((current) => {
      const next = current.filter((item) => item.id !== pipelineId);
      const fallback = next.find((item) => item.is_default) ?? next[0];
      setSelectedPipelineId(fallback?.id ?? "");
      return next;
    });
  }

  const scoreBadge = (lead: LeadItem) => {
    if (lead.ai_score_status === "pending") {
      return <span className="pill neutral">Score pending</span>;
    }
    if (lead.ai_score_status === "failed") {
      return <span className="pill bad">Score unavailable</span>;
    }
    if (lead.ai_score_status === "legacy") {
      return <span className="pill warn">Existing score needs review</span>;
    }
    const isHot = lead.score_grade === "hot";
    const isCold = lead.score_grade === "cold";
    return (
      <span className={`pill ${isHot ? "grade-a" : isCold ? "grade-c" : "grade-b"}`}>
        {isHot ? "Hot" : isCold ? "Cold" : "Warm"} &middot; {lead.ai_score}/100
        {!lead.score_reviewed_at && " · Review"}
      </span>
    );
  };

  return (
    <div>
      <div className="page-head" style={{ marginBottom: "1.5rem" }}>
        <div>
          <h1>Leads</h1>
          <p className="muted">Track incoming leads, AI scores, and deal conversions</p>
        </div>
        <div style={{ display: "flex", gap: "0.8rem", alignItems: "center" }}>
          <div style={{ display: "flex", border: "1px solid #cbd5e1", borderRadius: "6px", overflow: "hidden" }}>
            <button
              className={viewMode === "kanban" ? "primary small" : "secondary small"}
              style={{ borderRadius: 0 }}
              onClick={() => setViewMode("kanban")}
            >
              Board
            </button>
            <button
              className={viewMode === "table" ? "primary small" : "secondary small"}
              style={{ borderRadius: 0 }}
              onClick={() => setViewMode("table")}
            >
              List
            </button>
          </div>
        </div>
      </div>

      <PipelineManager
        entityType="lead"
        pipelines={pipelines}
        selectedId={selectedPipelineId}
        onSelect={setSelectedPipelineId}
        onChanged={updatePipeline}
        onDeleted={handlePipelineDeleted}
      />
      {notice && (
        <div className={`notice ${notice.kind}`} role={notice.kind === "bad" ? "alert" : "status"} style={{ marginBottom: "1rem" }}>
          {notice.text}
        </div>
      )}

      {/* Filter Bar */}
      <div style={{ display: "flex", gap: "1rem", marginBottom: "1.5rem", alignItems: "center", flexWrap: "wrap" }}>
        <input
          type="search"
          placeholder="Search leads by title, name, company..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: "280px" }}
        />
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {GRADE_FILTERS.map((g) => {
            const count = g.key
              ? leads.filter((l) => l.ai_score_status === "completed" && l.score_grade === g.key).length
              : leads.length;
            return (
              <button
                key={g.key}
                className={gradeFilter === g.key ? "primary small" : "secondary small"}
                onClick={() => setGradeFilter(g.key)}
              >
                {g.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <p className="muted">Loading leads pipeline...</p>
      ) : !selectedPipeline ? (
        <p className="muted">No pipeline is available yet. Create one to start organizing leads.</p>
      ) : viewMode === "kanban" ? (
        /* KANBAN VIEW */
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${selectedPipeline.stages.length}, minmax(220px, 1fr))`, gap: "1rem", alignItems: "start", overflowX: "auto" }}>
          {selectedPipeline.stages.map((col) => {
            const colLeads = leads.filter((l) => l.stage === col.key);
            return (
              <div
                key={col.key}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => handleDrop(event, col.key)}
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  padding: "0.9rem",
                  minHeight: "520px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.8rem", borderBottom: "2px solid #e2e8f0", paddingBottom: "0.5rem" }}>
                  <span style={{ fontWeight: 700, fontSize: "0.9rem", color: "#334155" }}>{col.name}</span>
                  <span className="pill neutral" style={{ fontSize: "0.75rem", padding: "1px 7px" }}>
                    {colLeads.length}
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
                  {colLeads.map((lead) => (
                    <div
                      key={lead.id}
                      draggable
                      onDragStart={(event) => {
                        event.dataTransfer.setData("text/plain", lead.id);
                        event.dataTransfer.effectAllowed = "move";
                      }}
                      style={{
                        background: "#fff",
                        border: "1px solid #e2e8f0",
                        borderRadius: "6px",
                        padding: "0.85rem",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <Link to={`/admin/leads/${lead.id}`} style={{ textDecoration: "none", color: "inherit" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                          <span style={{ fontSize: "0.75rem" }} className="font-mono muted">
                            {lead.lead_number}
                          </span>
                          {scoreBadge(lead)}
                        </div>
                        <p style={{ fontWeight: 600, fontSize: "0.92rem", margin: "0 0 0.35rem 0", color: "#0f172a" }}>{lead.title}</p>
                        <p className="muted small" style={{ margin: "0 0 0.45rem 0", fontWeight: 500 }}>
                          {money(lead.estimated_value, lead.currency)}
                        </p>
                        {lead.utm_campaign && (
                          <div style={{ marginBottom: "0.45rem" }}>
                            <span className="pill info" style={{ fontSize: "0.7rem", padding: "1px 6px" }}>
                              Campaign: {lead.utm_campaign}
                            </span>
                          </div>
                        )}
                        <div style={{ fontSize: "0.75rem" }} className="muted">
                          {dateTime(lead.created_at)}
                        </div>
                      </Link>
                      <div style={{ display: "flex", gap: "0.4rem", marginTop: "0.5rem" }}>
                        <select
                          aria-label={`Move ${lead.title} to a stage`}
                          value={lead.stage}
                          onClick={(event) => event.stopPropagation()}
                          onMouseDown={(event) => event.stopPropagation()}
                          onChange={(event) => void handleMoveStage(lead.id, event.target.value)}
                          style={{ fontSize: "0.75rem", padding: "2px 4px" }}
                        >
                          {selectedPipeline.stages.map((stage) => <option key={stage.key} value={stage.key}>{stage.name}</option>)}
                        </select>
                        {pipelines.length > 1 && (
                          <select
                            aria-label={`Move ${lead.title} to another pipeline`}
                            value={lead.pipeline_id}
                            onClick={(event) => event.stopPropagation()}
                            onMouseDown={(event) => event.stopPropagation()}
                            onChange={(event) => {
                              const target = pipelines.find((pipeline) => pipeline.id === event.target.value);
                              if (target?.stages[0]) void handleMoveStage(lead.id, target.stages[0].key, target.id);
                            }}
                            style={{ fontSize: "0.75rem", padding: "2px 4px" }}
                          >
                            {pipelines.map((pipeline) => <option key={pipeline.id} value={pipeline.id}>{pipeline.name}</option>)}
                          </select>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Lead Reference</th>
                <th>Title & Opportunity</th>
                <th>Stage</th>
                <th>Qualification</th>
                <th>Est. Pipeline Value</th>
                <th>Attribution / Campaign</th>
                <th>Created</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id}>
                  <td className="font-mono small">{l.lead_number}</td>
                  <td>
                    <span style={{ fontWeight: 600, display: "block" }}>{l.title}</span>
                  </td>
                  <td><span className="pill neutral">{selectedPipeline.stages.find((stage) => stage.key === l.stage)?.name ?? l.stage_label}</span></td>
                  <td>{scoreBadge(l)}</td>
                  <td style={{ fontWeight: 600 }}>{money(l.estimated_value, l.currency)}</td>
                  <td>
                    {l.utm_campaign ? (
                      <span className="pill info small">{l.utm_campaign}</span>
                    ) : (
                      <span className="muted small">{l.source}</span>
                    )}
                  </td>
                  <td className="small muted">{dateTime(l.created_at)}</td>
                  <td>
                    <Link to={`/admin/leads/${l.id}`} className="small" style={{ fontWeight: 600 }}>
                      Inspect &rarr;
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
