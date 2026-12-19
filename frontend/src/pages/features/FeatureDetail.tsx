import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import PublicHeader from "../../components/PublicHeader";
import {
  ArrowRightIcon,
  BarChartIcon,
  CheckIcon,
  ContactsIcon,
  DealsIcon,
  HeadphonesIcon,
  PipelineIcon,
  ShieldIcon,
  SparklesIcon,
  WebToLeadIcon,
} from "../../components/Icons";
import { FEATURES_DATA, type FeatureDetailData } from "./featuresData";

export default function FeatureDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  if (!slug || !FEATURES_DATA[slug]) {
    return <Navigate to="/" replace />;
  }

  const feature: FeatureDetailData = FEATURES_DATA[slug];

  function getFeatureIcon(featureSlug: string, size = 20) {
    switch (featureSlug) {
      case "sales-pipeline":
        return <PipelineIcon size={size} />;
      case "service-cloud":
        return <HeadphonesIcon size={size} />;
      case "marketing-attribution":
        return <BarChartIcon size={size} />;
      case "web-to-lead":
        return <WebToLeadIcon size={size} />;
      case "deals-forecasting":
        return <DealsIcon size={size} />;
      case "customer-360":
        return <ContactsIcon size={size} />;
      default:
        return <SparklesIcon size={size} />;
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", color: "#0f172a" }}>
      {/* Product Website Header Navigation with Mega-Menu */}
      <PublicHeader />

      {/* Main Content Area */}
      <main style={{ maxWidth: "1200px", margin: "0 auto", padding: "2.5rem 1.5rem 5rem" }}>
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" style={{ marginBottom: "2rem", display: "flex", alignItems: "center", gap: "8px", fontSize: "0.85rem", color: "#64748b" }}>
          <Link to="/" style={{ color: "#64748b", textDecoration: "none" }}>Home</Link>
          <span>/</span>
          <Link to="/#features" style={{ color: "#64748b", textDecoration: "none" }}>Features</Link>
          <span>/</span>
          <span style={{ color: "#0f766e", fontWeight: 600 }}>{feature.title}</span>
        </nav>

        {/* Feature Hero Section */}
        <div style={{ textAlign: "center", maxWidth: "900px", margin: "0 auto 3.5rem" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", background: "#f0fdfa", border: "1px solid #ccfbf1", color: "#0f766e", padding: "0.35rem 0.9rem", borderRadius: "9999px", fontSize: "0.82rem", fontWeight: 600, marginBottom: "1.25rem" }}>
            {getFeatureIcon(feature.slug, 16)}
            <span>{feature.badge} • {feature.category}</span>
          </div>

          <h1 style={{ fontSize: "clamp(2rem, 4vw, 2.85rem)", fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1.15, margin: "0 0 1rem", color: "#0f172a" }}>
            {feature.title}
          </h1>

          <p style={{ fontSize: "1.2rem", color: "#334155", lineHeight: 1.5, margin: "0 0 1.25rem", fontWeight: 500 }}>
            {feature.headline}
          </p>

          <p style={{ fontSize: "1rem", color: "#64748b", lineHeight: 1.6, margin: "0 auto 2rem", maxWidth: "780px" }}>
            {feature.summary}
          </p>

          {/* Action CTAs */}
          <div className="pub-hero-actions">
            <Link to={feature.liveConsoleRoute} className="btn primary" style={{ padding: "0.75rem 1.6rem", fontSize: "0.95rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
              <span>Open Live Console</span>
              <ArrowRightIcon size={15} />
            </Link>
            <Link to="/admin/signup" className="btn secondary" style={{ padding: "0.75rem 1.6rem", fontSize: "0.95rem", textAlign: "center" }}>
              Start Free Trial
            </Link>
            <Link to="/#web-to-lead-demo" className="btn secondary" style={{ padding: "0.75rem 1.6rem", fontSize: "0.95rem", textAlign: "center" }}>
              Interactive Web-to-Lead Demo
            </Link>
          </div>

          {/* Key Metrics Strip */}
          <div className="pub-metrics-bar" style={{ marginBottom: "3.5rem" }}>
            {feature.stats.map((stat, i) => (
              <div key={i}>
                <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "#64748b", letterSpacing: "0.05em" }}>
                  {stat.label}
                </span>
                <p style={{ fontSize: "1.6rem", fontWeight: 800, margin: "0.15rem 0", color: "#0f766e", letterSpacing: "-0.02em" }}>
                  {stat.value}
                </p>
                <span style={{ fontSize: "0.8rem", color: "#64748b", lineHeight: 1.3, display: "block" }}>
                  {stat.detail}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Real Live Screenshot in Browser Mockup Frame */}
        <section aria-label="Feature Workspace Screenshot" style={{ marginBottom: "5rem" }}>
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              boxShadow: "0 20px 40px -15px rgba(15, 23, 42, 0.12), 0 0 0 1px rgba(15, 23, 42, 0.08)",
              overflow: "hidden",
            }}
          >
            {/* macOS Chrome Browser Title Bar */}
            <div
              style={{
                background: "#0f172a",
                padding: "0.75rem 1.25rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                borderBottom: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              {/* Window dots */}
              <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                <div style={{ width: "11px", height: "11px", borderRadius: "50%", background: "#ef4444" }} />
                <div style={{ width: "11px", height: "11px", borderRadius: "50%", background: "#f59e0b" }} />
                <div style={{ width: "11px", height: "11px", borderRadius: "50%", background: "#10b981" }} />
              </div>

              {/* URL Address Bar */}
              <div
                className="hide-on-mobile"
                style={{
                  flex: 1,
                  maxWidth: "520px",
                  background: "rgba(255, 255, 255, 0.1)",
                  borderRadius: "6px",
                  padding: "0.3rem 0.85rem",
                  fontSize: "0.8rem",
                  color: "#cbd5e1",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  fontFamily: "monospace",
                }}
              >
                <span style={{ color: "#5eead4", fontSize: "0.75rem" }}>https://</span>
                <span>crm.leadcloud.io{feature.liveConsoleRoute}</span>
              </div>

              {/* Status Badge */}
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#10b981", display: "inline-block" }} />
                <span style={{ fontSize: "0.75rem", color: "#94a3b8", fontWeight: 500 }}>Live Production Workspace</span>
              </div>
            </div>

            {/* Embedded Screenshot Image with Click-to-Zoom */}
            <div
              onClick={() => setZoomOpen(true)}
              style={{
                position: "relative",
                cursor: "zoom-in",
                background: "#0b1120",
                display: "block",
                lineHeight: 0,
              }}
              title="Click to view full-resolution screenshot"
            >
              <img
                src={feature.screenshot}
                alt={feature.title}
                style={{
                  width: "100%",
                  height: "auto",
                  display: "block",
                  objectFit: "contain",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  bottom: "1rem",
                  right: "1rem",
                  background: "rgba(15, 23, 42, 0.85)",
                  color: "#ffffff",
                  padding: "0.4rem 0.8rem",
                  borderRadius: "6px",
                  fontSize: "0.78rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  backdropFilter: "blur(6px)",
                  border: "1px solid rgba(255,255,255,0.15)",
                }}
              >
                <span>Click to Expand</span>
              </div>
            </div>

            {/* Screenshot Caption Footer */}
            <div style={{ padding: "0.85rem 1.5rem", background: "#f8fafc", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.85rem", color: "#475569" }}>
                <strong>Figure 1.1:</strong> {feature.screenshotCaption}
              </span>
              <Link to={feature.liveConsoleRoute} style={{ fontSize: "0.82rem", color: "#0f766e", fontWeight: 600, textDecoration: "none" }}>
                Launch in Workspace &rarr;
              </Link>
            </div>
          </div>
        </section>

        {/* Deep Dive Narrative Section */}
        <section style={{ maxWidth: "860px", margin: "0 auto 5rem" }}>
          <div style={{ borderLeft: "4px solid #0f766e", paddingLeft: "1.25rem", marginBottom: "2rem" }}>
            <span style={{ fontSize: "0.8rem", fontWeight: 700, textTransform: "uppercase", color: "#0f766e", letterSpacing: "0.05em" }}>
              Deep Dive & Business Operations
            </span>
            <h2 style={{ fontSize: "1.85rem", fontWeight: 800, margin: "0.3rem 0 0.5rem" }}>
              How {feature.title} Powers Revenue Teams
            </h2>
            <p style={{ color: "#64748b", fontSize: "0.95rem", margin: 0 }}>
              Tailored for <strong>{feature.targetRole}</strong>
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", fontSize: "1.05rem", lineHeight: 1.7, color: "#334155" }}>
            {feature.overviewParagraphs.map((para, i) => (
              <p key={i} style={{ margin: 0 }}>
                {para}
              </p>
            ))}
          </div>
        </section>

        {/* Bento Grid: Core Capabilities */}
        <section style={{ marginBottom: "5rem" }}>
          <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
            <span className="pill grade-a" style={{ marginBottom: "0.5rem" }}>Platform Capabilities</span>
            <h2 style={{ fontSize: "2rem", fontWeight: 800, margin: "0.25rem 0" }}>
              Key Functional Superpowers
            </h2>
            <p className="muted" style={{ maxWidth: "600px", margin: "0 auto" }}>
              Built natively into LeadCRM to deliver predictable revenue without complex setup.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1.5rem" }}>
            {feature.keyCapabilities.map((cap, i) => (
              <div
                key={i}
                className="pub-feature-card"
                style={{
                  background: "#ffffff",
                  borderRadius: "12px",
                  padding: "1.75rem",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
                  transition: "transform 0.2s ease, box-shadow 0.2s ease",
                }}
              >
                <div style={{ display: "inline-block", background: "#f0fdfa", color: "#0f766e", border: "1px solid #ccfbf1", fontSize: "0.75rem", fontWeight: 700, padding: "0.2rem 0.6rem", borderRadius: "9999px", marginBottom: "0.85rem" }}>
                  {cap.tag}
                </div>
                <h3 style={{ fontSize: "1.15rem", fontWeight: 700, margin: "0 0 0.5rem", color: "#0f172a" }}>
                  {cap.title}
                </h3>
                <p style={{ fontSize: "0.9rem", color: "#64748b", lineHeight: 1.6, margin: 0 }}>
                  {cap.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Step-by-Step User Journey Pipeline */}
        <section style={{ background: "#ffffff", borderRadius: "16px", padding: "3rem 2rem", border: "1px solid #e2e8f0", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.04)", marginBottom: "5rem" }}>
          <div style={{ textAlign: "center", marginBottom: "3rem" }}>
            <span className="pill grade-a" style={{ marginBottom: "0.5rem" }}>Execution Flow</span>
            <h2 style={{ fontSize: "2rem", fontWeight: 800, margin: "0.25rem 0" }}>
              How Users Operate the Workflow
            </h2>
            <p className="muted" style={{ maxWidth: "650px", margin: "0 auto" }}>
              From initial trigger to verified business outcome, step-by-step.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "1.75rem", position: "relative" }}>
            {feature.workflow.map((w) => (
              <div key={w.step} style={{ position: "relative" }}>
                <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#0f766e", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "0.95rem", marginBottom: "1rem", boxShadow: "0 2px 4px rgba(15, 118, 110, 0.3)" }}>
                  {w.step}
                </div>
                <h4 style={{ fontSize: "1.05rem", fontWeight: 700, margin: "0 0 0.2rem", color: "#0f172a" }}>
                  {w.title}
                </h4>
                <span style={{ fontSize: "0.8rem", color: "#0f766e", fontWeight: 600, display: "block", marginBottom: "0.5rem" }}>
                  {w.subtitle}
                </span>
                <p style={{ fontSize: "0.88rem", color: "#64748b", lineHeight: 1.6, margin: 0 }}>
                  {w.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Enterprise Architecture Deep Dive Callout */}
        <section style={{ background: "#0f172a", color: "#ffffff", borderRadius: "16px", padding: "3.5rem 2.5rem", marginBottom: "5rem", border: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ maxWidth: "800px", margin: "0 auto" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "rgba(15, 118, 110, 0.4)", color: "#5eead4", border: "1px solid #0f766e", padding: "0.3rem 0.8rem", borderRadius: "9999px", fontSize: "0.8rem", fontWeight: 600, marginBottom: "1rem" }}>
              <ShieldIcon size={14} />
              <span>Enterprise Reliability & Security</span>
            </div>

            <h3 style={{ fontSize: "1.75rem", fontWeight: 800, margin: "0 0 0.75rem", color: "#f8fafc" }}>
              {feature.deepDive.title}
            </h3>

            <p style={{ color: "#94a3b8", lineHeight: 1.6, fontSize: "0.98rem", marginBottom: "2rem" }}>
              {feature.deepDive.description}
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {feature.deepDive.points.map((p, idx) => (
                <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: "12px", background: "rgba(255,255,255,0.04)", padding: "1rem 1.25rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <div style={{ color: "#5eead4", marginTop: "2px", flexShrink: 0 }}>
                    <CheckIcon size={16} />
                  </div>
                  <div>
                    <span style={{ fontWeight: 700, color: "#f1f5f9", fontSize: "0.95rem" }}>{p.label}: </span>
                    <span style={{ color: "#94a3b8", fontSize: "0.92rem", lineHeight: 1.5 }}>{p.text}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Related Features Exploration Grid */}
        <section style={{ marginBottom: "5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "1.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
            <div>
              <span className="pill grade-a" style={{ marginBottom: "0.4rem" }}>Ecosystem Integration</span>
              <h3 style={{ fontSize: "1.5rem", fontWeight: 800, margin: "0.2rem 0" }}>Explore Related CRM Modules</h3>
            </div>
            <Link to="/#features" style={{ fontSize: "0.9rem", color: "#0f766e", fontWeight: 600, textDecoration: "none" }}>
              View all 6 modules &rarr;
            </Link>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.5rem" }}>
            {feature.relatedSlugs.map((relSlug) => {
              const rel = FEATURES_DATA[relSlug];
              if (!rel) return null;
              return (
                <Link
                  key={rel.slug}
                  to={`/features/${rel.slug}`}
                  style={{
                    background: "#ffffff",
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    overflow: "hidden",
                    textDecoration: "none",
                    color: "inherit",
                    display: "flex",
                    flexDirection: "column",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
                    transition: "transform 0.15s ease, box-shadow 0.15s ease",
                  }}
                >
                  <div style={{ height: "140px", overflow: "hidden", background: "#0f172a", borderBottom: "1px solid #e2e8f0" }}>
                    <img
                      src={rel.screenshot}
                      alt={rel.title}
                      style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }}
                    />
                  </div>
                  <div style={{ padding: "1.25rem", flex: 1, display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#0f766e", textTransform: "uppercase", marginBottom: "0.25rem" }}>
                      {rel.badge}
                    </span>
                    <h4 style={{ fontSize: "1.05rem", fontWeight: 700, margin: "0 0 0.4rem", color: "#0f172a" }}>
                      {rel.title}
                    </h4>
                    <p style={{ fontSize: "0.85rem", color: "#64748b", margin: "0 0 1rem", flex: 1, lineHeight: 1.5 }}>
                      {rel.headline}
                    </p>
                    <span style={{ fontSize: "0.85rem", color: "#0f766e", fontWeight: 600, display: "flex", alignItems: "center", gap: "4px" }}>
                      <span>Read Feature Spec</span>
                      <ArrowRightIcon size={13} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section
          style={{
            background: "linear-gradient(135deg, #0f766e 0%, #115e59 100%)",
            color: "#ffffff",
            borderRadius: "16px",
            padding: "3.5rem 2rem",
            textAlign: "center",
            boxShadow: "0 10px 25px -5px rgba(15, 118, 110, 0.3)",
          }}
        >
          <h2 style={{ fontSize: "2.2rem", fontWeight: 800, margin: "0 0 0.8rem", color: "#ffffff" }}>
            Ready to Experience {feature.badge}?
          </h2>
          <p style={{ fontSize: "1.05rem", color: "#ccfbf1", maxWidth: "600px", margin: "0 auto 2rem", lineHeight: 1.6 }}>
            Join forward-thinking enterprise revenue teams operating on autonomous pipeline management, AI qualification, and omnichannel customer resolution.
          </p>
          <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
            <Link
              to="/admin/signup"
              style={{
                background: "#ffffff",
                color: "#0f766e",
                fontWeight: 700,
                padding: "0.8rem 1.8rem",
                borderRadius: "8px",
                textDecoration: "none",
                fontSize: "0.95rem",
              }}
            >
              Create Free Account &rarr;
            </Link>
            <Link
              to={feature.liveConsoleRoute}
              style={{
                background: "rgba(255,255,255,0.15)",
                color: "#ffffff",
                fontWeight: 600,
                padding: "0.8rem 1.8rem",
                borderRadius: "8px",
                textDecoration: "none",
                fontSize: "0.95rem",
                border: "1px solid rgba(255,255,255,0.3)",
              }}
            >
              Open Live Admin Workspace
            </Link>
          </div>
        </section>
      </main>

      {/* Lightbox Zoom Modal for Screenshot */}
      {zoomOpen && (
        <div
          onClick={() => setZoomOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.92)",
            zIndex: 9999,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "2rem",
            backdropFilter: "blur(8px)",
          }}
        >
          <div style={{ position: "relative", maxWidth: "95vw", maxHeight: "90vh" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", color: "#f8fafc" }}>
              <span style={{ fontWeight: 600, fontSize: "0.95rem" }}>{feature.title} • High-Resolution View</span>
              <button
                onClick={() => setZoomOpen(false)}
                style={{
                  background: "rgba(255,255,255,0.15)",
                  border: "none",
                  color: "#ffffff",
                  padding: "0.35rem 0.75rem",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "0.85rem",
                }}
              >
                Close (ESC)
              </button>
            </div>
            <img
              src={feature.screenshot}
              alt={feature.title}
              style={{
                width: "100%",
                maxHeight: "82vh",
                objectFit: "contain",
                borderRadius: "8px",
                boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)",
              }}
            />
          </div>
        </div>
      )}

      {/* Website Footer */}
      <footer style={{ background: "#0b1120", color: "#64748b", padding: "4rem 2rem 3rem", borderTop: "1px solid #1e293b", fontSize: "0.85rem" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "2.5rem", marginBottom: "3rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "0.75rem" }}>
              <div className="crm-logo-box" style={{ width: "28px", height: "28px", fontSize: "0.85rem" }}>LC</div>
              <span style={{ fontWeight: 800, color: "#e2e8f0", fontSize: "1.05rem" }}>LeadCRM</span>
            </div>
            <p style={{ color: "#94a3b8", lineHeight: 1.6, margin: "0 0 1rem" }}>
              Unified, autonomous customer and revenue platform replacing disjointed legacy sales point solutions.
            </p>
            <span style={{ color: "#5eead4", fontWeight: 600 }}>Enterprise Lightning Release 2.6</span>
          </div>

          <div>
            <h4 style={{ color: "#f1f5f9", fontSize: "0.9rem", fontWeight: 700, margin: "0 0 1rem" }}>Product Cloud Modules</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              <Link to="/features/sales-pipeline" style={{ color: "#94a3b8", textDecoration: "none" }}>Sales Cloud & Pipeline</Link>
              <Link to="/features/service-cloud" style={{ color: "#94a3b8", textDecoration: "none" }}>Service Cloud & Inquiries</Link>
              <Link to="/features/marketing-attribution" style={{ color: "#94a3b8", textDecoration: "none" }}>Marketing ROI Attribution</Link>
              <Link to="/features/web-to-lead" style={{ color: "#94a3b8", textDecoration: "none" }}>Web-to-Lead Automation</Link>
              <Link to="/features/deals-forecasting" style={{ color: "#94a3b8", textDecoration: "none" }}>Deals & Forecasting</Link>
              <Link to="/features/customer-360" style={{ color: "#94a3b8", textDecoration: "none" }}>Customer 360 & Activity</Link>
            </div>
          </div>

          <div>
            <h4 style={{ color: "#f1f5f9", fontSize: "0.9rem", fontWeight: 700, margin: "0 0 1rem" }}>Interactive Tools</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              <Link to="/#web-to-lead-demo" style={{ color: "#94a3b8", textDecoration: "none" }}>Web-to-Lead Embed Demo</Link>
              <Link to="/#case-tracker" style={{ color: "#94a3b8", textDecoration: "none" }}>Public Service Case Tracker</Link>
              <Link to="/#security" style={{ color: "#94a3b8", textDecoration: "none" }}>Security & Reliability</Link>
              <Link to="/admin" style={{ color: "#94a3b8", textDecoration: "none" }}>Staff CRM Workspace</Link>
            </div>
          </div>

          <div>
            <h4 style={{ color: "#f1f5f9", fontSize: "0.9rem", fontWeight: 700, margin: "0 0 1rem" }}>Get Started</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              <Link to="/admin/login" style={{ color: "#94a3b8", textDecoration: "none" }}>Sign In to Portal</Link>
              <Link to="/admin/signup" style={{ color: "#5eead4", fontWeight: 600, textDecoration: "none" }}>Create Free Account &rarr;</Link>
            </div>
          </div>
        </div>

        <div style={{ maxWidth: "1200px", margin: "0 auto", paddingTop: "1.5rem", borderTop: "1px solid #1e293b", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", color: "#64748b" }}>
          <span>&copy; {new Date().getFullYear()} LeadCRM Inc. All rights reserved.</span>
          <span>Engineered for mission-critical revenue operations.</span>
        </div>
      </footer>
    </div>
  );
}
