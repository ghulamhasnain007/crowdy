import { useEffect, useState } from "react";
import { ApiError, api } from "../../api";
import type { SettingItem } from "../../types";

const GROUPS: { title: string; note: string; keys: string[] }[] = [
  {
    title: "Company & Contact Info",
    note: "Shown on customer forms, confirmation emails, and replies.",
    keys: ["company_name", "currency", "support_email", "sales_email"],
  },
  {
    title: "Response Time & Alerts",
    note: "Target reply times and where urgent team alerts are sent.",
    keys: ["sla_response_hours", "reviewer_email", "reviewer_whatsapp"],
  },
  {
    title: "AI Assistant",
    note: "Control automatic sorting and provide company facts used when drafting replies.",
    keys: ["ai_auto_triage", "knowledge_base"],
  },
];

const NAMES: Record<string, string> = {
  company_name: "Company Name",
  currency: "Default Currency",
  support_email: "Support Email",
  sales_email: "Sales Email",
  sla_response_hours: "Response Time Goal (Hours)",
  reviewer_email: "Team Alert Email",
  reviewer_whatsapp: "Urgent WhatsApp Alert Number",
  ai_auto_triage: "Automatically sort and summarize new inquiries",
  knowledge_base: "Company Facts & FAQ (used for AI reply drafts)",
};

const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "AED", "PKR", "INR"];

export default function Settings() {
  const [items, setItems] = useState<SettingItem[]>([]);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.settings()
      .then((r) => {
        setItems(r.items);
        setDraft(Object.fromEntries(r.items.map((i) => [i.key, i.value])));
      })
      .catch((e) => setError(e.message));
  }, []);

  const byKey = Object.fromEntries(items.map((i) => [i.key, i]));
  const changed = Object.fromEntries(
    items.filter((i) => draft[i.key] !== i.value).map((i) => [i.key, draft[i.key]])
  );

  async function save() {
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      const r = await api.saveSettings(changed);
      setItems(r.items);
      setDraft(Object.fromEntries(r.items.map((i) => [i.key, i.value])));
      setSaved(true);
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-head" style={{ marginBottom: "1.5rem" }}>
        <div>
          <h1 style={{ fontSize: "1.8rem" }}>Settings</h1>
          <p className="muted">Manage company details, response goals, and AI assistant guidelines</p>
        </div>
        <button
          className="primary"
          disabled={busy || Object.keys(changed).length === 0}
          onClick={save}
        >
          {busy ? "Saving..." : "Save Changes"}
        </button>
      </div>

      {error && <div className="notice bad" role="alert">{error}</div>}
      {saved && <div className="notice ok" role="status">Settings successfully saved.</div>}

      <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {GROUPS.map((g) => (
          <section className="panel" key={g.title} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "1.5rem" }}>
            <h2 style={{ fontSize: "1.2rem", margin: "0 0 0.3rem 0" }}>{g.title}</h2>
            <p className="muted small" style={{ marginBottom: "1.2rem" }}>{g.note}</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1rem" }}>
              {g.keys
                .filter((k) => byKey[k])
                .map((k) => {
                  const isLong = k === "knowledge_base";
                  const isBool = k === "ai_auto_triage";
                  const isNum = k === "sla_response_hours";
                  const isCurrency = k === "currency";
                  const checked = (draft[k] ?? "").toLowerCase() === "true";

                  if (isBool) {
                    return (
                      <div className="field" key={k}>
                        <label htmlFor={k} style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontWeight: 600, cursor: "pointer" }}>
                          <input
                            id={k}
                            type="checkbox"
                            style={{ width: "16px", height: "16px" }}
                            checked={checked}
                            onChange={(e) => setDraft({ ...draft, [k]: e.target.checked ? "true" : "false" })}
                          />
                          <span>{NAMES[k] ?? k}</span>
                        </label>
                        <p className="hint" style={{ marginTop: "0.3rem" }}>{byKey[k].description}</p>
                      </div>
                    );
                  }

                  return (
                    <div className="field" key={k}>
                      <label htmlFor={k} style={{ fontWeight: 600 }}>{NAMES[k] ?? k}</label>
                      {isLong ? (
                        <textarea
                          id={k}
                          rows={5}
                          style={{ width: "100%", padding: "0.6rem", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                          value={draft[k] ?? ""}
                          onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
                        />
                      ) : isCurrency ? (
                        <select
                          id={k}
                          value={draft[k] ?? "USD"}
                          onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
                        >
                          {!CURRENCIES.includes(draft[k] ?? "USD") && (
                            <option value={draft[k]}>{draft[k]}</option>
                          )}
                          {CURRENCIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={k}
                          type={isNum ? "number" : "text"}
                          min={isNum ? 0 : undefined}
                          value={draft[k] ?? ""}
                          onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
                        />
                      )}
                      <p className="hint" style={{ marginTop: "0.3rem" }}>{byKey[k].description}</p>
                    </div>
                  );
                })}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
