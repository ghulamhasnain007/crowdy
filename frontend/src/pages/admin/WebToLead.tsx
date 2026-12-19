import { useEffect, useMemo, useState } from "react";
import { api } from "../../api";
import { CheckIcon, CopyIcon } from "../../components/Icons";
import { dateTime } from "../../format";
import type { CampaignItem, WebFormItem } from "../../types";

const DEFAULT_FIELDS = {
  first_name: true,
  last_name: true,
  email: true,
  phone: true,
  company: true,
  job_title: true,
  lead_title: true,
  estimated_value: true,
  notes: true,
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function WebToLead() {
  const [forms, setForms] = useState<WebFormItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"list" | "edit">("list");
  const [search, setSearch] = useState("");
  const [selectedFormId, setSelectedFormId] = useState<string | null>(null);
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [activeTab, setActiveTab] = useState<"iframe" | "widget" | "html" | "preview">("iframe");
  const [copied, setCopied] = useState(false);
  const [copiedFormId, setCopiedFormId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "bad"; text: string } | null>(null);

  // Form definition state
  const [name, setName] = useState("Demo Request Form");
  const [slug, setSlug] = useState("demo-request");
  const [heading, setHeading] = useState("Connect with Our Team");
  const [submitLabel, setSubmitLabel] = useState("Submit Inquiry");
  const [successMessage, setSuccessMessage] = useState(
    "Thanks! Your inquiry has been received and our team will reach out shortly."
  );
  const [isActive, setIsActive] = useState(true);
  const [fields, setFields] = useState<Record<string, boolean>>({ ...DEFAULT_FIELDS });
  const [retURL, setRetURL] = useState("");
  const [selectedCampaignId, setSelectedCampaignId] = useState("");
  const [leadSource, setLeadSource] = useState("Website Form");
  const [utmSource, setUtmSource] = useState("website_embed");
  const [utmMedium, setUtmMedium] = useState("web");
  const [utmCampaign, setUtmCampaign] = useState("");
  const [includeStyles, setIncludeStyles] = useState(true);

  const loadIntoEditor = (f: WebFormItem) => {
    setSelectedFormId(f.id);
    setName(f.name);
    setSlug(f.slug);
    setHeading(f.heading);
    setSubmitLabel(f.submit_label);
    setSuccessMessage(f.success_message);
    setIsActive(f.is_active);
    setFields({ ...DEFAULT_FIELDS, ...(f.fields_config || {}) });
    setRetURL(f.ret_url || "");
    setSelectedCampaignId(f.campaign_id || "");
    setLeadSource(f.lead_source || "Website Form");
    setUtmSource(f.utm_source || "");
    setUtmMedium(f.utm_medium || "");
    setUtmCampaign(f.utm_campaign || "");
    setIncludeStyles(f.include_styles);
    setActiveTab("iframe");
    setNotice(null);
    setView("edit");
  };

  const openNewForm = () => {
    setSelectedFormId(null);
    setName("");
    setSlug("");
    setHeading("Connect with Our Team");
    setSubmitLabel("Submit Inquiry");
    setSuccessMessage("Thanks! Your inquiry has been received and our team will reach out shortly.");
    setIsActive(true);
    setFields({ ...DEFAULT_FIELDS });
    setRetURL("");
    setSelectedCampaignId("");
    setLeadSource("Website Form");
    setUtmSource("website_embed");
    setUtmMedium("web");
    setUtmCampaign("");
    setIncludeStyles(true);
    setActiveTab("iframe");
    setNotice(null);
    setView("edit");
  };

  const refreshForms = async (preferId?: string) => {
    try {
      const res = await api.forms();
      setForms(res.items);
      if (preferId) {
        const match = res.items.find((x) => x.id === preferId);
        if (match) loadIntoEditor(match);
      }
    } catch {
      setNotice({ kind: "bad", text: "Could not load website forms." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshForms();
    api
      .campaigns()
      .then((res) => setCampaigns(res.items))
      .catch(() => undefined);
  }, []);

  const campaignNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of campaigns) map.set(c.id, c.name);
    return map;
  }, [campaigns]);

  const filteredForms = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return forms;
    return forms.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.slug.toLowerCase().includes(q) ||
        (f.lead_source || "").toLowerCase().includes(q)
    );
  }, [forms, search]);

  const handleSaveForm = async () => {
    setSaving(true);
    setNotice(null);
    const payload = {
      name: name.trim() || "Untitled Form",
      slug: slugify(slug || name) || "website-form",
      heading,
      submit_label: submitLabel,
      success_message: successMessage,
      fields_config: fields,
      include_styles: includeStyles,
      ret_url: retURL.trim() || null,
      campaign_id: selectedCampaignId || null,
      lead_source: leadSource.trim() || "Website Form",
      utm_source: utmSource.trim() || null,
      utm_medium: utmMedium.trim() || null,
      utm_campaign: utmCampaign.trim() || null,
      is_active: isActive,
    };

    try {
      if (selectedFormId) {
        const updated = await api.updateForm(selectedFormId, payload);
        await refreshForms(updated.id);
        setNotice({ kind: "ok", text: `Saved changes to "${updated.name}".` });
      } else {
        const created = await api.createForm(payload);
        await refreshForms(created.id);
        setNotice({ kind: "ok", text: `Created form "${created.name}". Copy its link or embed code below.` });
      }
    } catch (err: any) {
      setNotice({ kind: "bad", text: err?.message || "Could not save form." });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteForm = async (formItem: WebFormItem) => {
    if (!window.confirm(`Delete form "${formItem.name}"? Any embed using /embed/forms/${formItem.slug} will stop accepting submissions.`)) {
      return;
    }
    try {
      await api.deleteForm(formItem.id);
      setNotice({ kind: "ok", text: `Deleted form "${formItem.name}".` });
      if (selectedFormId === formItem.id) {
        setSelectedFormId(null);
        setView("list");
      }
      await refreshForms();
    } catch (err: any) {
      setNotice({ kind: "bad", text: err?.message || "Could not delete form." });
    }
  };

  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:8000";
  const cleanSlug = slugify(slug || name) || "demo-request";
  const endpointUrl = selectedFormId
    ? `${origin}/api/public/forms/${cleanSlug}/submit`
    : `${origin}/api/public/web-to-lead`;
  const formUrl = (formSlug: string) => `${origin}/embed/forms/${encodeURIComponent(formSlug)}`;

  const copyFormLink = async (form: WebFormItem) => {
    try {
      await navigator.clipboard.writeText(formUrl(form.slug));
      setCopiedFormId(form.id);
      setTimeout(() => setCopiedFormId(null), 2500);
    } catch {
      setNotice({ kind: "bad", text: "Could not copy the form link. Select and copy the URL instead." });
    }
  };

  const generateIframeCode = () =>
    `<iframe\n  src="${origin}/embed/forms/${cleanSlug}"\n  style="width: 100%; max-width: 560px; min-height: 580px; border: 0;"\n  title="${name || "Website Form"}"\n></iframe>`;

  const generateWidgetCode = () =>
    `<!-- Place where the form should appear -->\n<div data-leadcrm-form="${cleanSlug}" data-leadcrm-origin="${origin}"></div>\n<script src="${origin}/api/public/embed.js" async></script>`;

  const generateHtmlCode = () => {
    let cssBlock = "";
    if (includeStyles) {
      cssBlock = `<!-- LeadCRM Embedded Form Styles -->
<style>
  .lead-form-container {
    max-width: 520px;
    margin: 20px auto;
    padding: 24px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    color: #0f172a;
    box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
  }
  .lead-form-container h3 { margin: 0 0 16px 0; font-size: 1.25rem; }
  .lead-form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 14px; }
  .lead-form-group { margin-bottom: 14px; }
  .lead-form-group label { display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 4px; color: #334155; }
  .lead-form-group input, .lead-form-group textarea {
    width: 100%; box-sizing: border-box; padding: 8px 12px; font-size: 0.9rem;
    border: 1px solid #cbd5e1; border-radius: 6px; outline: none;
  }
  .lead-form-group input:focus, .lead-form-group textarea:focus { border-color: #0f766e; }
  .lead-form-submit {
    width: 100%; background: #0f766e; color: #ffffff; font-weight: 600;
    padding: 10px 16px; border: none; border-radius: 6px; cursor: pointer; font-size: 0.95rem;
  }
  .lead-form-submit:hover { background: #115e59; }
  .lead-honey { display: none !important; }
</style>
`;
    }

    return `${cssBlock}<div class="lead-form-container">
  <h3>${heading}</h3>
  <form action="${endpointUrl}" method="POST">
    ${retURL ? `<input type="hidden" name="retURL" value="${retURL}" />` : ""}
    ${selectedFormId ? `<input type="hidden" name="form_id" value="${selectedFormId}" />` : ""}
    <input type="hidden" name="lead_source" value="${leadSource}" />
    ${selectedCampaignId ? `<input type="hidden" name="campaign_id" value="${selectedCampaignId}" />` : ""}
    ${utmCampaign ? `<input type="hidden" name="utm_campaign" value="${utmCampaign}" />` : ""}
    ${utmSource ? `<input type="hidden" name="utm_source" value="${utmSource}" />` : ""}
    ${utmMedium ? `<input type="hidden" name="utm_medium" value="${utmMedium}" />` : ""}

    <!-- Hidden spam protection -->
    <input type="text" name="website" class="lead-honey" tabindex="-1" autocomplete="off" />

    <div class="lead-form-row">
      <div class="lead-form-group">
        <label for="first_name">First Name *</label>
        <input type="text" id="first_name" name="first_name" required placeholder="Jane" />
      </div>
      <div class="lead-form-group">
        <label for="last_name">Last Name *</label>
        <input type="text" id="last_name" name="last_name" required placeholder="Doe" />
      </div>
    </div>

    <div class="lead-form-row">
      <div class="lead-form-group">
        <label for="email">Work Email *</label>
        <input type="email" id="email" name="email" required placeholder="jane@company.com" />
      </div>
      ${
        fields.phone
          ? `<div class="lead-form-group">
        <label for="phone">Phone Number</label>
        <input type="tel" id="phone" name="phone" placeholder="+1 (555) 000-0000" />
      </div>`
          : ""
      }
    </div>

    ${
      fields.company || fields.job_title
        ? `<div class="lead-form-row">
      ${
        fields.company
          ? `<div class="lead-form-group">
        <label for="company">Company Name</label>
        <input type="text" id="company" name="company" placeholder="Acme Inc." />
      </div>`
          : ""
      }
      ${
        fields.job_title
          ? `<div class="lead-form-group">
        <label for="title">Job Title</label>
        <input type="text" id="title" name="title" placeholder="VP Operations" />
      </div>`
          : ""
      }
    </div>`
        : ""
    }

    ${
      fields.lead_title
        ? `<div class="lead-form-group">
      <label for="lead_title">Inquiry / Project Title</label>
      <input type="text" id="lead_title" name="lead_title" placeholder="Cloud Modernization & CRM Deployment" />
    </div>`
        : ""
    }

    ${
      fields.estimated_value
        ? `<div class="lead-form-group">
      <label for="estimated_value">Estimated Budget ($)</label>
      <input type="number" id="estimated_value" name="estimated_value" placeholder="25000" />
    </div>`
        : ""
    }

    ${
      fields.notes
        ? `<div class="lead-form-group">
      <label for="description">Requirements & Notes</label>
      <textarea id="description" name="description" rows="3" placeholder="Outline timelines, team size, and key goals..."></textarea>
    </div>`
        : ""
    }

    <button type="submit" class="lead-form-submit">${submitLabel}</button>
  </form>
</div>`;
  };

  const activeSnippet =
    activeTab === "iframe"
      ? generateIframeCode()
      : activeTab === "widget"
        ? generateWidgetCode()
        : generateHtmlCode();

  const copyToClipboard = () => {
    navigator.clipboard.writeText(activeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // =========================================================================
  // LIST VIEW: Table of All Saved Forms
  // =========================================================================
  if (view === "list") {
    return (
      <div>
        <div className="page-head" style={{ marginBottom: "1.25rem" }}>
          <div>
            <h1>Website Forms</h1>
            <p className="muted">
              Create and manage multiple lead-capture forms. Each form has its own shareable link, embed code, and submission count.
            </p>
          </div>
          <button type="button" className="primary" onClick={openNewForm}>
            + New Form
          </button>
        </div>

        {notice && (
          <div className={`notice ${notice.kind}`} role={notice.kind === "bad" ? "alert" : "status"} style={{ marginBottom: "1rem" }}>
            {notice.text}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", marginBottom: "1rem", flexWrap: "wrap" }}>
          <input
            type="search"
            aria-label="Search forms"
            placeholder="Search forms by name, slug, or source..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: "320px", maxWidth: "100%" }}
          />
          <span className="small muted">
            {filteredForms.length} {filteredForms.length === 1 ? "form" : "forms"}
          </span>
        </div>

        {loading ? (
          <p className="muted">Loading forms...</p>
        ) : forms.length === 0 ? (
          <div className="panel" style={{ padding: "2rem", textAlign: "center" }}>
            <h2 style={{ fontSize: "1.1rem", marginBottom: "0.4rem" }}>No website forms yet</h2>
            <p className="muted" style={{ marginBottom: "1rem" }}>
              Create your first form to get a shareable link and embed code for your website.
            </p>
            <button type="button" className="primary" onClick={openNewForm}>
              Create First Form
            </button>
          </div>
        ) : filteredForms.length === 0 ? (
          <div className="panel" style={{ padding: "1.5rem" }}>
            <p className="muted" style={{ margin: 0 }}>No forms match your search.</p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table" style={{ width: "100%", background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
              <thead>
                <tr>
                  <th>Form Name</th>
                  <th>Hosted Link</th>
                  <th>Source / Campaign</th>
                  <th>Submissions</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredForms.map((f) => {
                  const linkedCampaign = f.campaign_id ? campaignNameById.get(f.campaign_id) : null;
                  return (
                    <tr key={f.id}>
                      <td>
                        <button
                          type="button"
                          onClick={() => loadIntoEditor(f)}
                          style={{
                            background: "transparent",
                            border: "none",
                            padding: 0,
                            color: "#0f172a",
                            fontWeight: 600,
                            cursor: "pointer",
                            textAlign: "left",
                          }}
                        >
                          {f.name}
                        </button>
                      </td>
                      <td>
                        <a
                          className="small"
                          href={formUrl(f.slug)}
                          target="_blank"
                          rel="noreferrer"
                          style={{ fontFamily: "ui-monospace, Consolas, monospace" }}
                        >
                          /embed/forms/{f.slug}
                        </a>
                      </td>
                      <td>
                        <div>{f.lead_source || "Website Form"}</div>
                        {linkedCampaign && <div className="small muted">{linkedCampaign}</div>}
                      </td>
                      <td style={{ fontWeight: 600 }}>{f.submission_count}</td>
                      <td>
                        <span className={`pill ${f.is_active ? "ok" : "neutral"}`}>
                          {f.is_active ? "Active" : "Paused"}
                        </span>
                      </td>
                      <td className="small muted">{dateTime(f.updated_at)}</td>
                      <td>
                        <div style={{ display: "flex", gap: "0.4rem", justifyContent: "flex-end", flexWrap: "nowrap" }}>
                          <a
                            className="btn secondary small"
                            href={formUrl(f.slug)}
                            target="_blank"
                            rel="noreferrer"
                            style={{ textDecoration: "none", whiteSpace: "nowrap" }}
                          >
                            Open
                          </a>
                          <button
                            type="button"
                            className="secondary small"
                            onClick={() => void copyFormLink(f)}
                            style={{ whiteSpace: "nowrap" }}
                          >
                            {copiedFormId === f.id ? "Copied" : "Copy link"}
                          </button>
                          <button
                            type="button"
                            className="secondary small"
                            onClick={() => loadIntoEditor(f)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="secondary small"
                            onClick={() => void handleDeleteForm(f)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // EDIT / CREATE VIEW: Form Settings + Embed Codes / Preview
  // =========================================================================
  return (
    <div>
      <div className="page-head" style={{ marginBottom: "1.25rem" }}>
        <div>
          <button
            type="button"
            className="secondary small"
            onClick={() => {
              setView("list");
              setNotice(null);
            }}
            style={{ marginBottom: "0.5rem" }}
          >
            &larr; Back to Forms
          </button>
          <h1>{selectedFormId ? name || "Edit Form" : "New Website Form"}</h1>
          <p className="muted">
            {selectedFormId
              ? "Update form settings, copy the hosted link, or grab embed code for your website."
              : "Configure your new form and click Create Form to generate its link and embed codes."}
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          {selectedFormId && (
            <a
              className="btn secondary"
              href={formUrl(cleanSlug)}
              target="_blank"
              rel="noreferrer"
              style={{ textDecoration: "none" }}
            >
              Open link
            </a>
          )}
          <button type="button" className="primary" onClick={handleSaveForm} disabled={saving}>
            {saving ? "Saving..." : selectedFormId ? "Save Changes" : "Create Form"}
          </button>
        </div>
      </div>

      {notice && (
        <div className={`notice ${notice.kind}`} role={notice.kind === "bad" ? "alert" : "status"} style={{ marginBottom: "1rem" }}>
          {notice.text}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "380px 1fr", gap: "1.75rem", alignItems: "start" }}>
        <div className="panel" style={{ padding: "1.25rem" }}>
          <h2 style={{ fontSize: "1.05rem", marginBottom: "1rem" }}>Form Settings</h2>

          <div className="field">
            <label>Form Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!selectedFormId) setSlug(slugify(e.target.value));
              }}
              placeholder="e.g., Request a Demo"
            />
          </div>

          <div className="field">
            <label>URL Slug</label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              placeholder="request-demo"
            />
            <span className="hint">Used in the hosted link: /embed/forms/{cleanSlug}</span>
          </div>

          <div className="field">
            <label>Form Heading</label>
            <input type="text" value={heading} onChange={(e) => setHeading(e.target.value)} />
          </div>

          <div className="field">
            <label>Submit Button Label</label>
            <input type="text" value={submitLabel} onChange={(e) => setSubmitLabel(e.target.value)} />
          </div>

          <div className="field">
            <label>Confirmation Message</label>
            <textarea rows={2} value={successMessage} onChange={(e) => setSuccessMessage(e.target.value)} />
          </div>

          <div className="field" style={{ marginBottom: "1rem" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 500 }}>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                style={{ width: "auto" }}
              />
              Form is active and accepting submissions
            </label>
          </div>

          <div style={{ marginBottom: "1.25rem" }}>
            <span style={{ fontSize: "0.85rem", fontWeight: 700, display: "block", marginBottom: "0.5rem", color: "#334155" }}>
              Fields to Include:
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", fontSize: "0.875rem" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 400 }}>
                <input type="checkbox" checked disabled style={{ width: "auto" }} />
                First Name (Required)
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 400 }}>
                <input type="checkbox" checked disabled style={{ width: "auto" }} />
                Last Name (Required)
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 400 }}>
                <input type="checkbox" checked disabled style={{ width: "auto" }} />
                Work Email (Required)
              </label>
              {[
                ["phone", "Phone Number"],
                ["company", "Company Name"],
                ["job_title", "Job Title"],
                ["lead_title", "Inquiry / Project Title"],
                ["estimated_value", "Estimated Budget ($)"],
                ["notes", "Requirements & Notes"],
              ].map(([key, labelText]) => (
                <label key={key} style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 400 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(fields[key])}
                    onChange={(e) => setFields({ ...fields, [key]: e.target.checked })}
                    style={{ width: "auto" }}
                  />
                  {labelText}
                </label>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Thank-You Page URL (Optional)</label>
            <input
              type="text"
              value={retURL}
              onChange={(e) => setRetURL(e.target.value)}
              placeholder="https://company.com/thank-you"
            />
            <span className="hint">Leave blank to show the confirmation message inline.</span>
          </div>

          <div className="field">
            <label>Link to Campaign (Optional)</label>
            <select value={selectedCampaignId} onChange={(e) => setSelectedCampaignId(e.target.value)}>
              <option value="">— None —</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Lead Source</label>
            <input type="text" value={leadSource} onChange={(e) => setLeadSource(e.target.value)} />
          </div>

          <div className="row">
            <div className="field">
              <label>Traffic Source</label>
              <input type="text" value={utmSource} onChange={(e) => setUtmSource(e.target.value)} placeholder="e.g., website" />
            </div>
            <div className="field">
              <label>Channel</label>
              <input type="text" value={utmMedium} onChange={(e) => setUtmMedium(e.target.value)} placeholder="e.g., ads" />
            </div>
          </div>

          <div className="field" style={{ marginTop: "0.5rem" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 500 }}>
              <input
                type="checkbox"
                checked={includeStyles}
                onChange={(e) => setIncludeStyles(e.target.checked)}
                style={{ width: "auto" }}
              />
              Include CSS in Raw HTML Snippet
            </label>
          </div>
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              <button
                type="button"
                className={activeTab === "iframe" ? "primary small" : "secondary small"}
                onClick={() => setActiveTab("iframe")}
              >
                iFrame Embed
              </button>
              <button
                type="button"
                className={activeTab === "widget" ? "primary small" : "secondary small"}
                onClick={() => setActiveTab("widget")}
              >
                JS Widget
              </button>
              <button
                type="button"
                className={activeTab === "html" ? "primary small" : "secondary small"}
                onClick={() => setActiveTab("html")}
              >
                Raw HTML
              </button>
              <button
                type="button"
                className={activeTab === "preview" ? "primary small" : "secondary small"}
                onClick={() => setActiveTab("preview")}
              >
                Live Preview
              </button>
            </div>
            {activeTab !== "preview" && (
              <button
                type="button"
                className="primary small"
                onClick={copyToClipboard}
                style={{ display: "flex", alignItems: "center", gap: "6px" }}
              >
                {copied ? (
                  <>
                    <CheckIcon size={14} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <CopyIcon size={14} />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
            )}
          </div>

          {!selectedFormId && (activeTab === "iframe" || activeTab === "widget") && (
            <div className="notice warn" style={{ marginBottom: "0.75rem" }}>
              Click <strong>Create Form</strong> first so this form has a saved URL slug (<code>{cleanSlug}</code>) for iFrame and JS Widget embeds.
            </div>
          )}

          {activeTab !== "preview" ? (
            <div className="panel" style={{ background: "#0f172a", border: "1px solid #1e293b", padding: "1.25rem", borderRadius: "8px" }}>
              <pre
                style={{
                  margin: 0,
                  color: "#e2e8f0",
                  fontFamily: "ui-monospace, Consolas, monospace",
                  fontSize: "0.82rem",
                  overflowX: "auto",
                  whiteSpace: "pre-wrap",
                  lineHeight: 1.5,
                  maxHeight: "620px",
                }}
              >
                {activeSnippet}
              </pre>
            </div>
          ) : (
            <div className="panel" style={{ padding: "1.5rem", background: "#f8fafc" }}>
              <div style={{ marginBottom: "1rem", borderBottom: "1px solid #e2e8f0", paddingBottom: "0.5rem" }}>
                <span style={{ fontWeight: 600, fontSize: "0.95rem" }}>Live Form Preview</span>
                <p className="small muted">
                  Submitting sends a test lead to <code>{endpointUrl}</code>.
                </p>
              </div>
              <div dangerouslySetInnerHTML={{ __html: generateHtmlCode() }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
