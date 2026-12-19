import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ApiError, api } from "../../api";
import { dateTime } from "../../format";
import type { QueryDetail, QueryItem } from "../../types";

export default function Inbox() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedParam = searchParams.get("selected") || "";

  const [queries, setQueries] = useState<QueryItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>(selectedParam);
  const [detail, setDetail] = useState<QueryDetail | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");

  // Composer
  const [replyText, setReplyText] = useState("");
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [aiDraftLoading, setAiDraftLoading] = useState(false);
  const [threadSummary, setThreadSummary] = useState<string | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Load queries list
  useEffect(() => {
    setLoadingList(true);
    api.queries({ status: statusFilter || undefined, q: searchQuery || undefined })
      .then((res) => {
        setQueries(res.items);
        if (!selectedId && res.items.length > 0) {
          setSelectedId(res.items[0].id);
        }
      })
      .catch((err) => setError((err as ApiError).message))
      .finally(() => setLoadingList(false));
  }, [statusFilter, searchQuery]);

  // Load selected query detail
  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    setLoadingDetail(true);
    setError("");
    setThreadSummary(null);
    api.query(selectedId)
      .then((d) => {
        setDetail(d);
        if (d.query.ai_suggested_reply && !replyText && !isInternalNote) {
          setReplyText(d.query.ai_suggested_reply);
        }
      })
      .catch((err) => setError((err as ApiError).message))
      .finally(() => setLoadingDetail(false));
  }, [selectedId]);

  async function handleSendReply() {
    if (!replyText.trim() || !selectedId) return;
    setBusy(true);
    setError("");
    try {
      await api.sendQueryMessage(selectedId, replyText, isInternalNote);
      setReplyText("");
      // Reload detail
      const updated = await api.query(selectedId);
      setDetail(updated);
      // Refresh list status
      const list = await api.queries({ status: statusFilter || undefined });
      setQueries(list.items);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateAiDraft() {
    if (!selectedId) return;
    setAiDraftLoading(true);
    try {
      const res = await api.aiDraft(selectedId);
      setReplyText(res.draft);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setAiDraftLoading(false);
    }
  }

  async function handleSummarizeThread() {
    if (!selectedId) return;
    setSummaryLoading(true);
    setError("");
    try {
      const res = await api.summarizeQuery(selectedId);
      setThreadSummary(res.summary);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setSummaryLoading(false);
    }
  }

  async function handleStatusChange(newStatus: string) {
    if (!selectedId) return;
    try {
      await api.updateQueryStatus(selectedId, newStatus);
      const updated = await api.query(selectedId);
      setDetail(updated);
      setQueries((prev) => prev.map((q) => (q.id === selectedId ? { ...q, status: newStatus as any } : q)));
    } catch (err) {
      setError((err as ApiError).message);
    }
  }

  async function handlePriorityChange(newPriority: string) {
    if (!selectedId) return;
    try {
      await api.updateQueryPriority(selectedId, newPriority);
      const updated = await api.query(selectedId);
      setDetail(updated);
      setQueries((prev) => prev.map((q) => (q.id === selectedId ? { ...q, priority: newPriority as any } : q)));
    } catch (err) {
      setError((err as ApiError).message);
    }
  }

  return (
    <div>
      <div className="page-head" style={{ marginBottom: "1rem" }}>
        <div>
          <h1 style={{ fontSize: "1.8rem" }}>Inquiries</h1>
          <p className="muted">Customer messages, AI summaries, and reply drafts</p>
        </div>
      </div>

      {error && <div className="notice bad" style={{ marginBottom: "1rem" }}>{error}</div>}

      {/* Split Pane: Left List, Right Thread */}
      <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: "1.5rem", minHeight: "700px" }}>
        {/* Left Pane */}
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "1rem", display: "flex", flexDirection: "column" }}>
          {/* Search & Filter */}
          <input
            type="search"
            placeholder="Search tickets or subject..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: "100%", marginBottom: "0.8rem", padding: "0.5rem" }}
          />
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem", overflowX: "auto" }}>
            {["", "new", "open", "pending", "resolved"].map((st) => (
              <button
                key={st}
                className={statusFilter === st ? "primary small" : "secondary small"}
                onClick={() => setStatusFilter(st)}
                style={{ textTransform: "capitalize" }}
              >
                {st || "All"}
              </button>
            ))}
          </div>

          {/* Ticket Items */}
          <div style={{ overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            {loadingList ? (
              <p className="muted small">Loading inquiries...</p>
            ) : queries.length === 0 ? (
              <p className="muted small">No tickets found in this view.</p>
            ) : (
              queries.map((q) => (
                <div
                  key={q.id}
                  onClick={() => {
                    setSelectedId(q.id);
                    setSearchParams({ selected: q.id });
                  }}
                  style={{
                    padding: "0.8rem",
                    borderRadius: "6px",
                    border: selectedId === q.id ? "2px solid #0b6b52" : "1px solid #e2e8f0",
                    background: selectedId === q.id ? "#f0fdf4" : "#fff",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "0.85rem", fontWeight: 700, fontFamily: "monospace" }}>{q.ticket_number}</span>
                    <span className={`pill ${q.priority === "urgent" ? "bad" : q.priority === "high" ? "warn" : "ok"}`}>
                      {q.priority_label}
                    </span>
                  </div>
                  <p style={{ margin: "0.4rem 0", fontWeight: 600, fontSize: "0.95rem" }}>{q.subject}</p>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem" }} className="muted">
                    <span>{q.category_label}</span>
                    <span>{dateTime(q.created_at)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Pane: Conversation & AI Copilot */}
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "1.5rem", display: "flex", flexDirection: "column" }}>
          {!selectedId || !detail ? (
            <p className="muted">{loadingDetail ? "Loading conversation..." : "Select an inquiry to view details."}</p>
          ) : (
            <>
              {/* Ticket Header & Status Controls */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "1px solid #edf2f7", paddingBottom: "1rem", marginBottom: "1rem" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.8rem" }}>
                    <h2 style={{ margin: 0, fontSize: "1.4rem" }}>{detail.query.subject}</h2>
                    <span className="small muted font-mono">{detail.query.ticket_number}</span>
                  </div>
                  <p className="muted small" style={{ margin: "0.3rem 0 0 0" }}>
                    Customer: <Link to={`/admin/contacts/${detail.contact.id}`} style={{ fontWeight: 600 }}>{detail.contact.full_name}</Link> ({detail.contact.email} &middot; {detail.contact.phone})
                  </p>
                </div>
                <div style={{ display: "flex", gap: "0.8rem" }}>
                  <select value={detail.query.status} onChange={(e) => handleStatusChange(e.target.value)}>
                    <option value="new">Status: New</option>
                    <option value="open">Status: Open</option>
                    <option value="pending">Status: Pending</option>
                    <option value="resolved">Status: Resolved</option>
                    <option value="closed">Status: Closed</option>
                  </select>
                  <select value={detail.query.priority} onChange={(e) => handlePriorityChange(e.target.value)}>
                    <option value="low">Priority: Low</option>
                    <option value="medium">Priority: Medium</option>
                    <option value="high">Priority: High</option>
                    <option value="urgent">Priority: Urgent</option>
                  </select>
                </div>
              </div>

              {detail.query.ai_triage_status === "pending" && (
                <div className="notice" role="status" style={{ marginBottom: "1rem" }}>
                  Automatic sorting is in progress.
                </div>
              )}
              {detail.query.ai_triage_status === "failed" && (
                <div className="notice bad" role="alert" style={{ marginBottom: "1rem" }}>
                  Automatic sorting could not be completed. You can continue handling this inquiry manually.
                </div>
              )}

              {/* AI Triage Banner */}
              {detail.query.ai_metadata && (
                <div style={{ background: "#f0fdfa", border: "1px solid #ccfbf1", borderRadius: "6px", padding: "0.85rem 1rem", marginBottom: "1rem", fontSize: "0.9rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
                    <span style={{ fontWeight: 700, color: "#0f766e" }}>AI Summary</span>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <span className="muted small">Tone: <strong style={{ textTransform: "capitalize" }}>{detail.query.sentiment || "neutral"}</strong></span>
                      <button
                        type="button"
                        className="secondary small"
                        onClick={handleSummarizeThread}
                        disabled={summaryLoading}
                      >
                        {summaryLoading ? "Summarizing..." : "Summarize Thread"}
                      </button>
                    </div>
                  </div>
                  <p style={{ margin: "0.4rem 0" }}>{detail.query.ai_metadata.summary}</p>
                  {detail.query.ai_metadata.detected_intent && (
                    <span className="muted small">Topic: <strong>{detail.query.ai_metadata.detected_intent}</strong></span>
                  )}
                  {threadSummary && (
                    <div style={{ marginTop: "0.65rem", paddingTop: "0.65rem", borderTop: "1px solid #ccfbf1" }}>
                      <span style={{ fontWeight: 700, color: "#0f766e", fontSize: "0.82rem", display: "block", marginBottom: "0.25rem" }}>
                        Thread Summary
                      </span>
                      <p style={{ margin: 0, whiteSpace: "pre-wrap", fontSize: "0.88rem" }}>{threadSummary}</p>
                    </div>
                  )}
                </div>
              )}

              {!detail.query.ai_metadata && (
                <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "0.75rem" }}>
                  <button
                    type="button"
                    className="secondary small"
                    onClick={handleSummarizeThread}
                    disabled={summaryLoading}
                  >
                    {summaryLoading ? "Summarizing..." : "Summarize Thread"}
                  </button>
                </div>
              )}

              {!detail.query.ai_metadata && threadSummary && (
                <div style={{ background: "#f0fdfa", border: "1px solid #ccfbf1", borderRadius: "6px", padding: "0.85rem 1rem", marginBottom: "1rem", fontSize: "0.9rem" }}>
                  <span style={{ fontWeight: 700, color: "#0f766e", display: "block", marginBottom: "0.25rem" }}>Thread Summary</span>
                  <p style={{ margin: 0, whiteSpace: "pre-wrap", fontSize: "0.88rem" }}>{threadSummary}</p>
                </div>
              )}

              {/* Message Thread */}
              <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "1.5rem" }}>
                {detail.messages.map((m) => {
                  const isAgent = m.sender_type === "agent";
                  const isNote = m.is_internal_note;
                  return (
                    <div
                      key={m.id}
                      style={{
                        padding: "1rem",
                        borderRadius: "8px",
                        maxWidth: "80%",
                        alignSelf: isNote ? "center" : isAgent ? "flex-end" : "flex-start",
                        background: isNote ? "#fef3c7" : isAgent ? "#f0fdfa" : "#f8fafc",
                        border: isNote ? "1px solid #fde68a" : isAgent ? "1px solid #99f6e4" : "1px solid #e2e8f0",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", marginBottom: "0.4rem" }} className="muted">
                        <strong>
                          {isNote ? "Internal Note" : isAgent ? "Support Agent" : detail.contact.full_name}
                        </strong>
                        <span>{dateTime(m.created_at)}</span>
                      </div>
                      <p style={{ margin: 0, whiteSpace: "pre-wrap", fontSize: "0.95rem" }}>{m.body}</p>
                    </div>
                  );
                })}
              </div>

              {/* AI Copilot & Smart Draft */}
              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <span style={{ fontWeight: 600, fontSize: "0.95rem" }}>
                    {isInternalNote ? "Add Internal Note" : "Send Customer Reply (Email)"}
                  </span>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button
                      type="button"
                      className="secondary small"
                      onClick={() => setIsInternalNote(!isInternalNote)}
                    >
                      {isInternalNote ? "Switch to Customer Reply" : "Switch to Internal Note"}
                    </button>
                    <button
                      type="button"
                      className="primary small"
                      onClick={handleGenerateAiDraft}
                      disabled={aiDraftLoading}
                      style={{ background: "#0f766e", borderColor: "#0f766e" }}
                    >
                      {aiDraftLoading ? "Drafting..." : "Draft Reply"}
                    </button>
                  </div>
                </div>

                <textarea
                  rows={4}
                  style={{ width: "100%", padding: "0.8rem", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                  placeholder={isInternalNote ? "Write internal staff note..." : "Compose reply to customer..."}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                />

                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.8rem" }}>
                  <button className="primary" onClick={handleSendReply} disabled={busy || !replyText.trim()}>
                    {busy ? "Sending..." : isInternalNote ? "Save Note" : "Send Reply to Customer"}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
