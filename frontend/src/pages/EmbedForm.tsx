import { FormEvent, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api";
import type { PublicFormConfig } from "../types";

export default function EmbedForm() {
  const { slug = "" } = useParams();
  const [form, setForm] = useState<PublicFormConfig | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<{ lead_number: string; message: string } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const [values, setValues] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    company: "",
    title: "",
    lead_title: "",
    estimated_value: "",
    description: "",
    website: "",
  });

  useEffect(() => {
    setLoading(true);
    setError("");
    api
      .publicForm(slug)
      .then((res) => setForm(res))
      .catch((err) => setError(err?.message || "Form not found or paused."))
      .finally(() => setLoading(false));
  }, [slug]);

  // Notify parent iframe host of height changes for seamless JS widget auto-resize
  useEffect(() => {
    const sendHeight = () => {
      if (typeof window !== "undefined" && window.parent !== window && rootRef.current) {
        window.parent.postMessage(
          { type: "leadcrm-resize", height: rootRef.current.scrollHeight + 16 },
          "*"
        );
      }
    };
    sendHeight();
    const timer = setTimeout(sendHeight, 120);
    return () => clearTimeout(timer);
  }, [form, submitted, error, loading]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await api.submitPublicForm(form.slug, values);
      if (res.ret_url && (res.ret_url.startsWith("http://") || res.ret_url.startsWith("https://"))) {
        const sep = res.ret_url.includes("?") ? "&" : "?";
        const target = `${res.ret_url}${sep}lead_number=${encodeURIComponent(res.lead_number)}`;
        try {
          if (window.top) {
            window.top.location.href = target;
            return;
          }
        } catch {
          // Cross-origin top navigation blocked; fall through to inline confirmation
        }
      }
      setSubmitted({ lead_number: res.lead_number, message: res.message });
    } catch (err: any) {
      setError(err?.message || "Could not submit form. Please check your details.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div ref={rootRef} style={{ padding: "1.5rem", fontFamily: "inherit", color: "#475569" }}>
        Loading form...
      </div>
    );
  }

  if (!form) {
    return (
      <div ref={rootRef} style={{ padding: "1.5rem", fontFamily: "inherit" }}>
        <div className="notice bad" role="alert">
          {error || "This form is unavailable."}
        </div>
      </div>
    );
  }

  const f = form.fields_config || {};
  const show = (key: string, defaultVal = true) => (key in f ? Boolean(f[key]) : defaultVal);

  return (
    <div
      ref={rootRef}
      style={{
        maxWidth: "540px",
        margin: "0 auto",
        padding: "1.5rem",
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "10px",
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {submitted ? (
        <div style={{ textAlign: "center", padding: "1rem 0" }} role="status">
          <div
            style={{
              display: "inline-block",
              padding: "6px 14px",
              borderRadius: "999px",
              background: "#ecfdf5",
              color: "#065f46",
              border: "1px solid #a7f3d0",
              fontWeight: 700,
              fontSize: "0.85rem",
              marginBottom: "0.75rem",
            }}
          >
            Reference: {submitted.lead_number}
          </div>
          <h3 style={{ margin: "0 0 0.5rem 0", fontSize: "1.2rem" }}>Thank You</h3>
          <p style={{ margin: 0, color: "#475569", fontSize: "0.95rem" }}>{submitted.message}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <h3 style={{ margin: "0 0 1rem 0", fontSize: "1.2rem", color: "#0f172a" }}>{form.heading}</h3>

          {error && (
            <div className="notice bad" role="alert" style={{ marginBottom: "0.75rem" }}>
              {error}
            </div>
          )}

          {/* Hidden spam protection */}
          <input
            type="text"
            name="website"
            value={values.website}
            onChange={(e) => setValues({ ...values, website: e.target.value })}
            style={{ display: "none" }}
            tabIndex={-1}
            autoComplete="off"
          />

          <div className="row">
            <div className="field">
              <label>First Name *</label>
              <input
                type="text"
                required
                value={values.first_name}
                onChange={(e) => setValues({ ...values, first_name: e.target.value })}
                placeholder="Jane"
              />
            </div>
            <div className="field">
              <label>Last Name *</label>
              <input
                type="text"
                required
                value={values.last_name}
                onChange={(e) => setValues({ ...values, last_name: e.target.value })}
                placeholder="Doe"
              />
            </div>
          </div>

          <div className="row">
            <div className="field">
              <label>Work Email *</label>
              <input
                type="email"
                required
                value={values.email}
                onChange={(e) => setValues({ ...values, email: e.target.value })}
                placeholder="jane@company.com"
              />
            </div>
            {show("phone") && (
              <div className="field">
                <label>Phone Number</label>
                <input
                  type="tel"
                  value={values.phone}
                  onChange={(e) => setValues({ ...values, phone: e.target.value })}
                  placeholder="+1 (555) 000-0000"
                />
              </div>
            )}
          </div>

          {(show("company") || show("job_title")) && (
            <div className="row">
              {show("company") && (
                <div className="field">
                  <label>Company Name</label>
                  <input
                    type="text"
                    value={values.company}
                    onChange={(e) => setValues({ ...values, company: e.target.value })}
                    placeholder="Acme Inc."
                  />
                </div>
              )}
              {show("job_title") && (
                <div className="field">
                  <label>Job Title</label>
                  <input
                    type="text"
                    value={values.title}
                    onChange={(e) => setValues({ ...values, title: e.target.value })}
                    placeholder="VP Operations"
                  />
                </div>
              )}
            </div>
          )}

          {show("lead_title") && (
            <div className="field">
              <label>Inquiry / Project Title</label>
              <input
                type="text"
                value={values.lead_title}
                onChange={(e) => setValues({ ...values, lead_title: e.target.value })}
                placeholder="Cloud Modernization & CRM Deployment"
              />
            </div>
          )}

          {show("estimated_value") && (
            <div className="field">
              <label>Estimated Budget ($)</label>
              <input
                type="number"
                min="0"
                value={values.estimated_value}
                onChange={(e) => setValues({ ...values, estimated_value: e.target.value })}
                placeholder="25000"
              />
            </div>
          )}

          {show("notes") && (
            <div className="field">
              <label>Requirements &amp; Notes</label>
              <textarea
                rows={3}
                value={values.description}
                onChange={(e) => setValues({ ...values, description: e.target.value })}
                placeholder="Outline timelines, team size, and key goals..."
              />
            </div>
          )}

          <button type="submit" className="primary" style={{ width: "100%" }} disabled={submitting}>
            {submitting ? "Submitting..." : form.submit_label || "Submit Inquiry"}
          </button>
        </form>
      )}
    </div>
  );
}
