import { useEffect, useState } from "react";
import { api } from "../../api";
import type { PipelineItem, PipelineStageItem } from "../../types";

type Props = {
  entityType: "lead" | "deal";
  pipelines: PipelineItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  onChanged: (pipeline: PipelineItem) => void;
};

function stageKey(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "stage";
}

export default function PipelineManager({ entityType, pipelines, selectedId, onSelect, onChanged }: Props) {
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [stages, setStages] = useState<PipelineStageItem[]>([]);
  const [notice, setNotice] = useState<{ kind: "ok" | "bad"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const selected = pipelines.find((pipeline) => pipeline.id === selectedId);

  useEffect(() => {
    if (selected) {
      setName(selected.name);
      setStages(selected.stages.map((stage) => ({ ...stage })));
    }
  }, [selectedId, pipelines]);

  async function createPipeline() {
    setSaving(true);
    setNotice(null);
    try {
      const pipeline = await api.createPipeline({
        entity_type: entityType,
        name: name.trim(),
        stages: [{ key: "new", name: "New" }],
      });
      onChanged(pipeline);
      onSelect(pipeline.id);
      setCreating(false);
      setNotice({ kind: "ok", text: `Created "${pipeline.name}". Add and arrange its stages below.` });
    } catch (error) {
      setNotice({ kind: "bad", text: error instanceof Error ? error.message : "Could not create pipeline." });
    } finally {
      setSaving(false);
    }
  }

  async function saveStages() {
    if (!selected) return;
    setSaving(true);
    setNotice(null);
    try {
      const updated = await api.updatePipeline(selected.id, {
        name: name.trim(),
        stages: stages.map(({ key, name: stageName }) => ({ key, name: stageName.trim() })),
      });
      onChanged(updated);
      setEditing(false);
      setNotice({ kind: "ok", text: `Saved "${updated.name}".` });
    } catch (error) {
      setNotice({ kind: "bad", text: error instanceof Error ? error.message : "Could not save pipeline." });
    } finally {
      setSaving(false);
    }
  }

  function addStage() {
    const newName = "New Stage";
    const baseKey = stageKey(newName);
    let key = baseKey;
    let suffix = 2;
    while (stages.some((stage) => stage.key === key)) {
      key = `${baseKey}-${suffix++}`;
    }
    setStages([...stages, { key, name: newName, position: stages.length }]);
  }

  function moveStage(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= stages.length) return;
    const reordered = [...stages];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setStages(reordered.map((stage, position) => ({ ...stage, position })));
  }

  return (
    <div className="panel" style={{ padding: "1rem", marginBottom: "1rem" }}>
      <div style={{ display: "flex", gap: "0.75rem", alignItems: "end", flexWrap: "wrap" }}>
        <div className="field" style={{ margin: 0, minWidth: "220px" }}>
          <label htmlFor={`${entityType}-pipeline`}>Pipeline</label>
          <select
            id={`${entityType}-pipeline`}
            value={selectedId}
            onChange={(event) => onSelect(event.target.value)}
          >
            {pipelines.map((pipeline) => (
              <option key={pipeline.id} value={pipeline.id}>
                {pipeline.name}{pipeline.is_default ? " (Default)" : ""}
              </option>
            ))}
          </select>
        </div>
        <button type="button" className="secondary small" onClick={() => {
          const next = !creating;
          setCreating(next);
          if (next) setName("New Pipeline");
          setEditing(false);
          setNotice(null);
        }}>
          {creating ? "Cancel" : "Create pipeline"}
        </button>
        {selected && (
          <button type="button" className="secondary small" onClick={() => { setEditing(!editing); setCreating(false); setNotice(null); }}>
            {editing ? "Cancel stage editing" : "Edit stages"}
          </button>
        )}
      </div>

      {creating && (
        <div style={{ display: "flex", gap: "0.6rem", alignItems: "end", marginTop: "0.8rem", flexWrap: "wrap" }}>
          <div className="field" style={{ margin: 0, minWidth: "220px" }}>
            <label htmlFor={`${entityType}-new-pipeline-name`}>Pipeline name</label>
            <input id={`${entityType}-new-pipeline-name`} value={name} onChange={(event) => setName(event.target.value)} maxLength={120} />
          </div>
          <button type="button" className="primary small" disabled={saving || !name.trim()} onClick={createPipeline}>
            {saving ? "Creating..." : "Create"}
          </button>
        </div>
      )}

      {editing && selected && (
        <div style={{ marginTop: "0.8rem" }}>
          <div className="field" style={{ maxWidth: "340px" }}>
            <label htmlFor={`${entityType}-edit-pipeline-name`}>Pipeline name</label>
            <input id={`${entityType}-edit-pipeline-name`} value={name} onChange={(event) => setName(event.target.value)} maxLength={120} />
          </div>
          <div style={{ display: "grid", gap: "0.5rem", maxWidth: "560px" }}>
            {stages.map((stage, index) => (
              <div key={stage.key} style={{ display: "flex", gap: "0.45rem", alignItems: "center" }}>
                <input
                  aria-label={`Stage ${index + 1} name`}
                  value={stage.name}
                  onChange={(event) => setStages(stages.map((item) => item.key === stage.key ? { ...item, name: event.target.value } : item))}
                  maxLength={80}
                />
                <button type="button" className="secondary small" aria-label={`Move ${stage.name} up`} disabled={index === 0} onClick={() => moveStage(index, -1)}>↑</button>
                <button type="button" className="secondary small" aria-label={`Move ${stage.name} down`} disabled={index === stages.length - 1} onClick={() => moveStage(index, 1)}>↓</button>
                <button type="button" className="secondary small" aria-label={`Remove ${stage.name}`} onClick={() => setStages(stages.filter((item) => item.key !== stage.key))}>Remove</button>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.7rem" }}>
            <button type="button" className="secondary small" onClick={addStage}>Add stage</button>
            <button type="button" className="primary small" disabled={saving || stages.length === 0} onClick={saveStages}>
              {saving ? "Saving..." : "Save pipeline"}
            </button>
          </div>
        </div>
      )}

      {notice && (
        <div className={`notice ${notice.kind}`} role={notice.kind === "bad" ? "alert" : "status"} style={{ marginTop: "0.75rem" }}>
          {notice.text}
        </div>
      )}
    </div>
  );
}
