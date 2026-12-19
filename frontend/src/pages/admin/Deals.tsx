import { useEffect, useState } from "react";
import { api } from "../../api";
import { money } from "../../format";
import type { DealItem, PipelineItem } from "../../types";
import PipelineManager from "./PipelineManager";

export default function Deals() {
  const [deals, setDeals] = useState<DealItem[]>([]);
  const [pipelines, setPipelines] = useState<PipelineItem[]>([]);
  const [selectedPipelineId, setSelectedPipelineId] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ kind: "ok" | "bad"; text: string } | null>(null);
  const selectedPipeline = pipelines.find((pipeline) => pipeline.id === selectedPipelineId);

  const loadPipelines = () =>
    api.pipelines("deal")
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

  const load = () => {
    if (!selectedPipelineId) return;
    setLoading(true);
    api.deals({ pipeline_id: selectedPipelineId })
      .then((res) => setDeals(res.items))
      .catch((error) => setNotice({ kind: "bad", text: error instanceof Error ? error.message : "Could not load deals." }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [selectedPipelineId]);

  async function handleMoveStage(dealId: string, stage: string, pipelineId = selectedPipelineId) {
    try {
      await api.updateDealStage(dealId, stage, pipelineId);
      setNotice(null);
      load();
      void loadPipelines();
    } catch (error) {
      setNotice({ kind: "bad", text: error instanceof Error ? error.message : "Could not move deal." });
    }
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

  const totalWon = deals.filter((deal) => deal.stage === "won").reduce((acc, deal) => acc + (deal.amount || 0), 0);
  const totalPipeline = deals.filter((deal) => deal.stage !== "won" && deal.stage !== "lost").reduce((acc, deal) => acc + (deal.amount || 0), 0);

  return (
    <div>
      <div className="page-head" style={{ marginBottom: "1.5rem" }}>
        <div>
          <h1 style={{ fontSize: "1.8rem" }}>Deals</h1>
          <p className="muted">Track opportunities across your pipeline stages</p>
        </div>
        <div style={{ display: "flex", gap: "1.5rem", textAlign: "right" }}>
          <div>
            <span className="small muted">Active Pipeline</span>
            <p style={{ fontWeight: 700, margin: 0, fontSize: "1.2rem" }}>{money(totalPipeline)}</p>
          </div>
          <div>
            <span className="small muted">Closed Won</span>
            <p style={{ fontWeight: 700, margin: 0, fontSize: "1.2rem", color: "#15803d" }}>{money(totalWon)}</p>
          </div>
        </div>
      </div>

      <PipelineManager
        entityType="deal"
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

      {loading || !selectedPipeline ? (
        <p className="muted">Loading deals pipeline...</p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${selectedPipeline.stages.length}, minmax(220px, 1fr))`, gap: "1rem", alignItems: "start", overflowX: "auto" }}>
          {selectedPipeline.stages.map((stage) => {
            const stageDeals = deals.filter((deal) => deal.stage === stage.key);
            const stageTotal = stageDeals.reduce((sum, deal) => sum + (deal.amount || 0), 0);
            return (
              <div
                key={stage.key}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const dealId = event.dataTransfer.getData("text/plain");
                  if (dealId) void handleMoveStage(dealId, stage.key);
                }}
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  padding: "0.8rem",
                  minHeight: "500px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                  <span style={{ fontWeight: 700, fontSize: "0.95rem" }}>{stage.name}</span>
                  <span className="small muted" style={{ background: "#e2e8f0", padding: "2px 6px", borderRadius: "10px" }}>
                    {stageDeals.length}
                  </span>
                </div>
                <div className="small muted" style={{ marginBottom: "0.8rem", borderBottom: "2px solid #cbd5e1", paddingBottom: "0.4rem" }}>
                  Total: {money(stageTotal)}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
                  {stageDeals.map((deal) => (
                    <div
                      key={deal.id}
                      draggable
                      onDragStart={(event) => {
                        event.dataTransfer.setData("text/plain", deal.id);
                        event.dataTransfer.effectAllowed = "move";
                      }}
                      style={{
                        background: "#fff",
                        border: "1px solid #e2e8f0",
                        borderRadius: "6px",
                        padding: "0.8rem",
                        boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                      }}
                    >
                      <p style={{ fontWeight: 600, fontSize: "0.95rem", margin: "0 0 0.3rem 0" }}>{deal.title}</p>
                      <p style={{ fontWeight: 700, margin: "0 0 0.5rem 0", color: "#0b6b52" }}>
                        {money(deal.amount, deal.currency)}
                      </p>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.75rem" }} className="muted">
                        <span>Prob: {deal.probability}%</span>
                        <select
                          aria-label={`Move ${deal.title} to a stage`}
                          value={deal.stage}
                          onChange={(event) => void handleMoveStage(deal.id, event.target.value)}
                          style={{ fontSize: "0.75rem", padding: "2px 4px" }}
                        >
                          {selectedPipeline.stages.map((item) => <option key={item.key} value={item.key}>{item.name}</option>)}
                        </select>
                      </div>
                      {pipelines.length > 1 && (
                        <select
                          aria-label={`Move ${deal.title} to another pipeline`}
                          value={deal.pipeline_id}
                          onChange={(event) => {
                            const target = pipelines.find((pipeline) => pipeline.id === event.target.value);
                            if (target?.stages[0]) void handleMoveStage(deal.id, target.stages[0].key, target.id);
                          }}
                          style={{ fontSize: "0.75rem", padding: "2px 4px", marginTop: "0.5rem", width: "100%" }}
                        >
                          {pipelines.map((pipeline) => <option key={pipeline.id} value={pipeline.id}>{pipeline.name}</option>)}
                        </select>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
