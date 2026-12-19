import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError, api } from "../api";
import {
  ArrowRightIcon,
  BarChartIcon,
  CheckIcon,
  ContactsIcon,
  DealsIcon,
  HeadphonesIcon,
  PipelineIcon,
  ShieldIcon,
  TargetIcon,
  WebToLeadIcon,
} from "../components/Icons";
import { dateTime } from "../format";
import PublicHeader from "../components/PublicHeader";
import type { PublicInfo, PublicQueryStatus } from "../types";

export default function Home() {
  const [info, setInfo] = useState<PublicInfo | null>(null);
  const [lookupTicket, setLookupTicket] = useState("");
  const [lookupResult, setLookupResult] = useState<PublicQueryStatus | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");

  // Demo Web-to-Lead form state
  const [demoSubmitted, setDemoSubmitted] = useState<string | null>(null);

  useEffect(() => {
    api.info().then(setInfo).catch(() => undefined);
    // Check if redirected from Web-to-Lead
    const params = new URLSearchParams(window.location.search);
    const leadNum = params.get("lead_number");
    if (leadNum) {
      setDemoSubmitted(leadNum);
    }
  }, []);

  async function handleTicketLookup(e: FormEvent) {
    e.preventDefault();
    if (!lookupTicket.trim()) return;
    setLookupLoading(true);
    setLookupError("");
    setLookupResult(null);
    try {
      const res = await api.queryStatus(lookupTicket.trim());
      setLookupResult(res);
    } catch (err) {
      setLookupError((err as ApiError).message || "Ticket not found");
    } finally {
      setLookupLoading(false);
    }
  }

  const endpointUrl = typeof window !== "undefined"
    ? `${window.location.origin}/api/public/web-to-lead`
    : "http://localhost:8000/api/public/web-to-lead";

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", color: "#0f172a" }}>
      {/* Product Website Header Navigation with Mega Menu */}
      <PublicHeader />

      {/* Hero Section */}
      <section className="pub-hero">
        {/* <div className="pub-hero-badge">
          <SparklesIcon size={14} style={{ marginRight: "6px" }} />
          <span>Production Release 2.6 • Instant AI Lead Scoring</span>
        </div> */}

        <h1>The Modern Customer & Revenue Platform</h1>

        <p className="lede">
          Manage sales leads, customer inquiries, marketing campaigns, and website contact forms in one simple workspace.
        </p>

        <div className="pub-hero-actions">
          <Link to="/admin/signup" className="btn primary" style={{ padding: "0.75rem 1.6rem", fontSize: "0.95rem", display: "flex", alignItems: "center", gap: "6px" }}>
            <span>Create Free Account</span>
            <ArrowRightIcon size={15} />
          </Link>
          <a href="#web-to-lead-demo" className="btn secondary" style={{ padding: "0.75rem 1.6rem", fontSize: "0.95rem" }}>
            Try Contact Form &darr;
          </a>
        </div>

        {/* Hero Interactive UI Preview Mockup */}
        <div
          style={{
            maxWidth: "1050px",
            margin: "0 auto 3rem",
            background: "#ffffff",
            borderRadius: "14px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.06), 0 8px 10px -6px rgba(0, 0, 0, 0.04)",
            overflow: "hidden",
            textAlign: "left",
          }}
        >
          {/* Mockup Window Header */}
          <div
            style={{
              background: "#0f172a",
              padding: "0.75rem 1.25rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1px solid #1e293b",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span className="dot dot-red" />
              <span className="dot dot-amber" />
              <span className="dot dot-green" />
              <span className="mockup-header-title">
                <PipelineIcon size={14} />
                <span className="hide-on-mobile">LeadCRM &bull; </span>
                <span>Sales Pipeline</span>
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <span className="pill grade-a" style={{ fontSize: "0.68rem" }}>Smart AI Assistant</span>
              <span className="hide-on-mobile" style={{ color: "#64748b", fontSize: "0.75rem" }}>Connected</span>
            </div>
          </div>

          {/* Mockup Kanban Board Grid */}
          <div style={{ padding: "1.25rem", background: "#f8fafc" }}>
            <div className="mockup-kanban-board">
              {/* Kanban Col 1 */}
              <div className="mockup-kanban-col" style={{ background: "#ffffff", borderRadius: "8px", border: "1px solid #e2e8f0", padding: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                  <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                    Website Form
                  </span>
                  <span className="pill neutral" style={{ fontSize: "0.7rem" }}>3 Records</span>
                </div>
                <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "6px", padding: "0.85rem", marginBottom: "0.65rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.25rem" }}>
                    <span style={{ fontWeight: 600, fontSize: "0.88rem" }}>Elena Rostova</span>
                    <span className="pill grade-a" style={{ fontSize: "0.68rem" }}>Grade A (94%)</span>
                  </div>
                  <p className="small muted" style={{ margin: "0 0 0.5rem" }}>FinTech Dynamics Corp • $45,000</p>
                  <span className="small muted" style={{ fontSize: "0.72rem" }}>Source: Website Form</span>
                </div>
                <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "6px", padding: "0.85rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.25rem" }}>
                    <span style={{ fontWeight: 600, fontSize: "0.88rem" }}>Marcus Vance</span>
                    <span className="pill grade-b" style={{ fontSize: "0.68rem" }}>Grade B (76%)</span>
                  </div>
                  <p className="small muted" style={{ margin: "0 0 0.5rem" }}>Apex Innovations • $18,500</p>
                  <span className="small muted" style={{ fontSize: "0.72rem" }}>Campaign: Q2 Enterprise Expansion</span>
                </div>
              </div>

              {/* Kanban Col 2 */}
              <div className="mockup-kanban-col" style={{ background: "#ffffff", borderRadius: "8px", border: "1px solid #e2e8f0", padding: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                  <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                    AI Qualification & Contact
                  </span>
                  <span className="pill neutral" style={{ fontSize: "0.7rem" }}>2 In Progress</span>
                </div>
                <div style={{ background: "#f0fdfa", border: "1px solid #ccfbf1", borderRadius: "6px", padding: "0.85rem", marginBottom: "0.65rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.25rem" }}>
                    <span style={{ fontWeight: 600, fontSize: "0.88rem", color: "#0f766e" }}>Global Tech Holdings</span>
                    <span className="pill grade-a" style={{ fontSize: "0.68rem" }}>High Intent</span>
                  </div>
                  <p className="small muted" style={{ margin: "0 0 0.5rem" }}>AI Note: High-priority enterprise inquiry</p>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="small muted" style={{ fontSize: "0.72rem" }}>SLA Timer: 02h:15m</span>
                    <span style={{ fontSize: "0.72rem", color: "#0f766e", fontWeight: 600 }}>Ready to Convert &rarr;</span>
                  </div>
                </div>
              </div>

              {/* Kanban Col 3 */}
              <div className="mockup-kanban-col" style={{ background: "#ffffff", borderRadius: "8px", border: "1px solid #e2e8f0", padding: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                  <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                    Opportunities (Deals)
                  </span>
                  <span className="pill grade-a" style={{ fontSize: "0.7rem" }}>Closed Won</span>
                </div>
                <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "6px", padding: "0.85rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.25rem" }}>
                    <span style={{ fontWeight: 600, fontSize: "0.88rem" }}>HyperScale Core Deal</span>
                    <span className="pill grade-a" style={{ fontSize: "0.68rem" }}>Closed Won</span>
                  </div>
                  <p className="small muted" style={{ margin: "0 0 0.5rem" }}>Contract Value: $120,000 ARR</p>
                  <span className="small muted" style={{ fontSize: "0.72rem" }}>ROI Credited to: Search Ad Campaign (+312%)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live System Metrics Bar */}
        <div className="pub-metrics-bar">
          <div>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "#64748b", letterSpacing: "0.05em" }}>
              Daily Form Capacity
            </span>
            <p style={{ fontSize: "1.75rem", fontWeight: 800, margin: "0.2rem 0", color: "#0f766e" }}>500 / Day</p>
            <span className="small muted">Built-in spam protection</span>
          </div>
          <div>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "#64748b", letterSpacing: "0.05em" }}>
              AI Scoring Speed
            </span>
            <p style={{ fontSize: "1.75rem", fontWeight: 800, margin: "0.2rem 0", color: "#0f766e" }}>Instant</p>
            <span className="small muted">Automated lead qualification</span>
          </div>
          <div>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "#64748b", letterSpacing: "0.05em" }}>
              Revenue Attribution
            </span>
            <p style={{ fontSize: "1.75rem", fontWeight: 800, margin: "0.2rem 0", color: "#0f766e" }}>100%</p>
            <span className="small muted">Full deal ROI attribution</span>
          </div>
          <div>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "#64748b", letterSpacing: "0.05em" }}>
              Response Target
            </span>
            <p style={{ fontSize: "1.75rem", fontWeight: 800, margin: "0.2rem 0", color: "#0f766e" }}>
              {info?.sla_response_hours || 4}h SLA
            </p>
            <span className="small muted">Target customer resolution</span>
          </div>
        </div>
      </section>

      {/* Core Cloud Modules Breakdown */}
      <section id="features" className="pub-section" style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "3rem" }}>
          <span className="pill grade-a" style={{ marginBottom: "0.75rem" }}>Core CRM Platform</span>
          <h2 style={{ fontSize: "2.2rem", marginBottom: "0.8rem" }}>Everything You Need to Grow Revenue</h2>
          <p className="muted" style={{ maxWidth: "680px", margin: "0 auto" }}>
            Designed to replace disconnected point tools with an all-in-one workspace built for sales teams, support agents, and growth leaders.
          </p>
        </div>

        <div className="pub-grid-3">
          {/* Module 1: Sales Cloud */}
          <div className="pub-feature-card" style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
              <div className="pub-icon-box" style={{ background: "#f0fdfa", borderColor: "#ccfbf1", color: "#0f766e" }}>
                <TargetIcon size={22} />
              </div>
              <span className="pill grade-a" style={{ fontSize: "0.7rem" }}>Sales</span>
            </div>
            <h3 style={{ fontSize: "1.2rem", marginBottom: "0.6rem" }}>Leads &amp; Sales Pipeline</h3>
            <p className="muted small" style={{ lineHeight: 1.6, marginBottom: "1rem", flex: 1 }}>
              Visual board and list views to track leads from first contact to closed deal. AI scoring rates each lead as <strong>Hot</strong>, <strong>Warm</strong>, or <strong>Cold</strong> with a clear explanation.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.85rem", color: "#475569", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#0f766e", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Visual stage board &amp; list views</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#0f766e", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Automatic AI lead scoring</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#0f766e", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>One-click conversion into Deals</span>
              </div>
            </div>
            <Link to="/features/sales-pipeline" className="btn secondary small" style={{ width: "100%", justifyContent: "center", display: "flex", alignItems: "center", gap: "6px", fontWeight: 600 }}>
              <span>Explore Sales Pipeline Spec</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>

          {/* Module 2: Service Cloud */}
          <div className="pub-feature-card" style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
              <div className="pub-icon-box" style={{ background: "#eff6ff", borderColor: "#dbeafe", color: "#2563eb" }}>
                <HeadphonesIcon size={22} />
              </div>
              <span className="pill grade-b" style={{ fontSize: "0.7rem", color: "#2563eb", background: "#eff6ff", borderColor: "#dbeafe" }}>Service Cloud</span>
            </div>
            <h3 style={{ fontSize: "1.2rem", marginBottom: "0.6rem" }}>Service Cloud & Inquiries</h3>
            <p className="muted small" style={{ lineHeight: 1.6, marginBottom: "1rem", flex: 1 }}>
              Shared inbox for customer inquiries from your website, email, and WhatsApp. AI summarizes each message, detects urgency, and drafts a reply.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.85rem", color: "#475569", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#2563eb", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Ticket thread history and internal staff notes</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#2563eb", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>AI reply drafts from your company FAQ</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#2563eb", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>SLA resolution timers and email dispatch</span>
              </div>
            </div>
            <Link to="/features/service-cloud" className="btn secondary small" style={{ width: "100%", justifyContent: "center", display: "flex", alignItems: "center", gap: "6px", fontWeight: 600 }}>
              <span>Explore Service Cloud Spec</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>

          {/* Module 3: Marketing Cloud */}
          <div className="pub-feature-card" style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
              <div className="pub-icon-box" style={{ background: "#faf5ff", borderColor: "#f3e8ff", color: "#7c3aed" }}>
                <BarChartIcon size={22} />
              </div>
              <span className="pill" style={{ fontSize: "0.7rem", color: "#7c3aed", background: "#faf5ff", borderColor: "#f3e8ff" }}>Marketing Cloud</span>
            </div>
            <h3 style={{ fontSize: "1.2rem", marginBottom: "0.6rem" }}>Marketing ROI Attribution</h3>
            <p className="muted small" style={{ lineHeight: 1.6, marginBottom: "1rem", flex: 1 }}>
              Complete campaign attribution engine. Track budgets, actual ad spend, and UTM tags (source, medium, campaign). When an attributed lead closes won, the revenue is automatically credited to the campaign ROI.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.85rem", color: "#475569", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#7c3aed", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Real-time multi-channel ROI calculation</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#7c3aed", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>UTM source and campaign tracking</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#7c3aed", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Dynamic audience segmentation engine</span>
              </div>
            </div>
            <Link to="/features/marketing-attribution" className="btn secondary small" style={{ width: "100%", justifyContent: "center", display: "flex", alignItems: "center", gap: "6px", fontWeight: 600 }}>
              <span>Explore Marketing ROI Spec</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>

          {/* Module 4: Web-to-Lead Engine */}
          <div className="pub-feature-card" style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
              <div className="pub-icon-box" style={{ background: "#fff7ed", borderColor: "#ffedd5", color: "#c2410c" }}>
                <WebToLeadIcon size={22} />
              </div>
              <span className="pill" style={{ fontSize: "0.7rem", color: "#c2410c", background: "#fff7ed", borderColor: "#ffedd5" }}>Forms</span>
            </div>
            <h3 style={{ fontSize: "1.2rem", marginBottom: "0.6rem" }}>Website Forms</h3>
            <p className="muted small" style={{ lineHeight: 1.6, marginBottom: "1rem", flex: 1 }}>
              Create an embeddable HTML contact form with built-in spam protection and campaign tracking—no external scripts required.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.85rem", color: "#475569", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#c2410c", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Copy-and-paste HTML &amp; CSS</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#c2410c", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Built-in spam protection</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#c2410c", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Custom thank-you page redirect</span>
              </div>
            </div>
            <Link to="/features/web-to-lead" className="btn secondary small" style={{ width: "100%", justifyContent: "center", display: "flex", alignItems: "center", gap: "6px", fontWeight: 600 }}>
              <span>Learn More</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>

          {/* Module 5: Deals & Revenue Forecasting */}
          <div className="pub-feature-card" style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
              <div className="pub-icon-box" style={{ background: "#ecfdf5", borderColor: "#d1fae5", color: "#059669" }}>
                <DealsIcon size={22} />
              </div>
              <span className="pill grade-a" style={{ fontSize: "0.7rem", color: "#059669", background: "#ecfdf5", borderColor: "#d1fae5" }}>Revenue Cloud</span>
            </div>
            <h3 style={{ fontSize: "1.2rem", marginBottom: "0.6rem" }}>Deals & Revenue Forecasting</h3>
            <p className="muted small" style={{ lineHeight: 1.6, marginBottom: "1rem", flex: 1 }}>
              Manage commercial opportunities with milestone stages, win probabilities, and automated expected revenue forecasting models.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.85rem", color: "#475569", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#059669", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Probability-weighted pipeline projection</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#059669", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Discovery through Closed Won tracking</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#059669", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Expected close date & milestone alerts</span>
              </div>
            </div>
            <Link to="/features/deals-forecasting" className="btn secondary small" style={{ width: "100%", justifyContent: "center", display: "flex", alignItems: "center", gap: "6px", fontWeight: 600 }}>
              <span>Explore Deals & Forecast Spec</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>

          {/* Module 6: Customer 360 & Activity */}
          <div className="pub-feature-card" style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
              <div className="pub-icon-box" style={{ background: "#f8fafc", borderColor: "#e2e8f0", color: "#475569" }}>
                <ContactsIcon size={22} />
              </div>
              <span className="pill" style={{ fontSize: "0.7rem", color: "#475569", background: "#f8fafc", borderColor: "#e2e8f0" }}>Customer 360</span>
            </div>
            <h3 style={{ fontSize: "1.2rem", marginBottom: "0.6rem" }}>Customer 360 & Activity</h3>
            <p className="muted small" style={{ lineHeight: 1.6, marginBottom: "1rem", flex: 1 }}>
              Single-pane-of-glass record consolidating contacts, communication history, support cases, deals, and scheduled client tasks.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.85rem", color: "#475569", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#475569", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Complete customer activity history</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#475569", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Task, meeting, and call logging</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#475569", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Complete account relationship history</span>
              </div>
            </div>
            <Link to="/features/customer-360" className="btn secondary small" style={{ width: "100%", justifyContent: "center", display: "flex", alignItems: "center", gap: "6px", fontWeight: 600 }}>
              <span>Explore Customer 360 Spec</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>
        </div>
      </section>

      {/* Web-to-Lead Embed Demo Section */}
      <section id="web-to-lead-demo" className="pub-section" style={{ background: "#ffffff", borderTop: "1px solid #e2e8f0", borderBottom: "1px solid #e2e8f0" }}>
        <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "3rem" }}>
            <span className="pill grade-a" style={{ marginBottom: "0.75rem" }}>Instant Lead Capture</span>
            <h2 style={{ fontSize: "2.2rem", marginBottom: "0.8rem" }}>Interactive Website Form Embed Demo</h2>
            <p className="muted" style={{ maxWidth: "720px", margin: "0 auto" }}>
              Capture customer inquiries directly from your website. Below is a live interactive preview of the customizable embed form posting to <code>{endpointUrl}</code>.
            </p>
          </div>

          {demoSubmitted && (
            <div style={{ maxWidth: "600px", margin: "0 auto 2rem", background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "1.25rem", borderRadius: "8px", textAlign: "center" }}>
              <span className="pill grade-a" style={{ marginBottom: "0.5rem" }}>Lead Captured Successfully</span>
              <p style={{ fontWeight: 700, fontSize: "1.1rem", margin: "0.4rem 0" }}>Reference: {demoSubmitted}</p>
              <p className="small muted">
                A new Lead record was created and evaluated by the AI assistant in your CRM Workspace.
              </p>
              <Link to="/admin/leads" className="btn primary small" style={{ marginTop: "0.75rem" }}>
                View in Leads Pipeline &rarr;
              </Link>
            </div>
          )}

          <div className="pub-split-grid">
            {/* Left: Interactive Embed Form */}
            <div style={{ background: "#f8fafc", padding: "2rem", borderRadius: "10px", border: "1px solid #e2e8f0", boxShadow: "0 2px 4px rgba(0,0,0,0.04)" }}>
              <h3 style={{ fontSize: "1.2rem", marginBottom: "0.4rem" }}>Enterprise Solution Consultation</h3>
              <p className="small muted" style={{ marginBottom: "1.25rem" }}>
                This form submits directly to your workspace and links to a sample campaign.
              </p>

              <form action={endpointUrl} method="POST">
                <input type="hidden" name="retURL" value={typeof window !== "undefined" ? window.location.href : ""} />
                <input type="hidden" name="lead_source" value="Website Web-to-Lead Demo" />
                <input type="hidden" name="utm_campaign" value="website_demo" />
                <input type="hidden" name="utm_source" value="product_website" />
                <input type="text" name="website" style={{ display: "none" }} tabIndex={-1} autoComplete="off" />

                <div className="row">
                  <div className="field">
                    <label>First Name *</label>
                    <input type="text" name="first_name" required placeholder="Elena" />
                  </div>
                  <div className="field">
                    <label>Last Name *</label>
                    <input type="text" name="last_name" required placeholder="Rostova" />
                  </div>
                </div>

                <div className="row">
                  <div className="field">
                    <label>Work Email *</label>
                    <input type="email" name="email" required placeholder="elena@enterprise.org" />
                  </div>
                  <div className="field">
                    <label>Phone Number</label>
                    <input type="tel" name="phone" placeholder="+1 (415) 555-0144" />
                  </div>
                </div>

                <div className="row">
                  <div className="field">
                    <label>Company Name</label>
                    <input type="text" name="company" placeholder="FinTech Dynamics Corp" />
                  </div>
                  <div className="field">
                    <label>Job Title</label>
                    <input type="text" name="title" placeholder="VP Product Operations" />
                  </div>
                </div>

                <div className="field">
                  <label>Estimated Project Budget ($)</label>
                  <input type="number" name="estimated_value" placeholder="35000" />
                </div>

                <div className="field">
                  <label>Project Requirements</label>
                  <textarea name="description" rows={3} placeholder="Describe requirements, expected licenses, and deployment timeline..."></textarea>
                </div>

                <button type="submit" className="primary" style={{ width: "100%", padding: "0.75rem", fontSize: "0.95rem" }}>
                  Submit Demo Form &rarr;
                </button>
              </form>
            </div>

            {/* Right: How It Works */}
            <div>
              <h3 style={{ fontSize: "1.3rem", marginBottom: "1rem" }}>How Website Forms Work</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                <div style={{ display: "flex", gap: "1rem" }}>
                  <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#0f766e", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, flexShrink: 0 }}>
                    1
                  </div>
                  <div>
                    <h4 style={{ fontSize: "1rem", marginBottom: "0.25rem" }}>Embed Anywhere</h4>
                    <p className="small muted">
                      Generate clean HTML code in <strong>Setup &rarr; Website Forms</strong> and paste it into any website, WordPress, or Webflow page.
                    </p>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "1rem" }}>
                  <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#0f766e", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, flexShrink: 0 }}>
                    2
                  </div>
                  <div>
                    <h4 style={{ fontSize: "1rem", marginBottom: "0.25rem" }}>Automatic Lead Creation</h4>
                    <p className="small muted">
                      Submissions are checked for spam and saved as a new Lead and Contact record automatically.
                    </p>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "1rem" }}>
                  <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#0f766e", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, flexShrink: 0 }}>
                    3
                  </div>
                  <div>
                    <h4 style={{ fontSize: "1rem", marginBottom: "0.25rem" }}>Automatic AI Scoring</h4>
                    <p className="small muted">
                      The AI scores each lead from 0 to 100 (Hot, Warm, or Cold) and suggests the next step for your sales team.
                    </p>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "1rem" }}>
                  <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#0f766e", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, flexShrink: 0 }}>
                    4
                  </div>
                  <div>
                    <h4 style={{ fontSize: "1rem", marginBottom: "0.25rem" }}>Thank-You Page Redirect</h4>
                    <p className="small muted">
                      Visitors are redirected to your custom thank-you page with their new Lead reference number.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Customer Support Case Tracker */}
      <section id="case-tracker" className="pub-section" style={{ maxWidth: "800px", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
          <span className="pill grade-a" style={{ marginBottom: "0.75rem" }}>Service Cloud Self-Service</span>
          <h2 style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>Track Support Case Resolution</h2>
          <p className="muted">Enter your customer ticket reference (e.g. <code>TCK-XXXXXX</code>) to view live status and SLA timelines.</p>
        </div>

        <form onSubmit={handleTicketLookup} className="pub-lookup-form">
          <input
            type="text"
            required
            placeholder="e.g. TCK-849201"
            value={lookupTicket}
            onChange={(e) => setLookupTicket(e.target.value.toUpperCase())}
            style={{ fontSize: "1rem", padding: "0.75rem 1rem", fontFamily: "monospace", flex: 1 }}
          />
          <button type="submit" className="primary" disabled={lookupLoading} style={{ padding: "0.75rem 1.5rem" }}>
            {lookupLoading ? "Locating..." : "Track Case"}
          </button>
        </form>

        {lookupError && (
          <div style={{ background: "#fef2f2", color: "#b91c1c", border: "1px solid #fecaca", padding: "1rem", borderRadius: "8px", textAlign: "center" }}>
            {lookupError}
          </div>
        )}

        {lookupResult && (
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "1.5rem", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", borderBottom: "1px solid #e2e8f0", paddingBottom: "0.75rem" }}>
              <span className="font-mono" style={{ fontWeight: 800, fontSize: "1.1rem" }}>{lookupResult.ticket_number}</span>
              <span className={`pill ${lookupResult.status === "resolved" || lookupResult.status === "closed" ? "grade-a" : "grade-b"}`}>
                {lookupResult.status_label}
              </span>
            </div>
            <p style={{ fontWeight: 600, fontSize: "1.05rem", marginBottom: "0.5rem" }}>{lookupResult.subject}</p>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem" }} className="muted">
              <span>Category: <strong>{lookupResult.category_label}</strong></span>
              <span>Logged: {dateTime(lookupResult.created_at)}</span>
            </div>
          </div>
        )}
      </section>

      {/* Security & Reliability Section */}
      <section id="security" className="pub-section" style={{ background: "#0f172a", color: "#ffffff" }}>
        <div style={{ maxWidth: "1100px", margin: "0 auto", textAlign: "center" }}>
          <span className="pill grade-a" style={{ background: "rgba(15, 118, 110, 0.4)", color: "#5eead4", border: "1px solid #0f766e" }}>
            Enterprise Trust & Security
          </span>
          <h2 style={{ fontSize: "2.2rem", margin: "1rem 0" }}>Security &amp; Reliability</h2>
          <p style={{ color: "#94a3b8", maxWidth: "680px", margin: "0 auto 3.5rem" }}>
            Built-in authentication, role-based access, and audit logging to keep your customer data organized and protected.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "2rem", textAlign: "left" }}>
            <div style={{ background: "rgba(255, 255, 255, 0.05)", padding: "1.75rem", borderRadius: "10px", border: "1px solid rgba(255, 255, 255, 0.1)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "0.5rem" }}>
                <span style={{ color: "#5eead4", display: "inline-flex" }}><ShieldIcon size={18} /></span>
                <h4 style={{ fontSize: "1.05rem", margin: 0, color: "#f8fafc" }}>Role-Based Access</h4>
              </div>
              <p className="small" style={{ color: "#94a3b8", lineHeight: 1.6 }}>
                Separate Admin and Agent roles with secure sign-in and full activity audit logs.
              </p>
            </div>

            <div style={{ background: "rgba(255, 255, 255, 0.05)", padding: "1.75rem", borderRadius: "10px", border: "1px solid rgba(255, 255, 255, 0.1)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "0.5rem" }}>
                <span style={{ color: "#5eead4", display: "inline-flex" }}><ShieldIcon size={18} /></span>
                <h4 style={{ fontSize: "1.05rem", margin: 0, color: "#f8fafc" }}>Portable Database</h4>
              </div>
              <p className="small" style={{ color: "#94a3b8", lineHeight: 1.6 }}>
                Runs locally with SQLite for quick testing or PostgreSQL in production.
              </p>
            </div>

            <div style={{ background: "rgba(255, 255, 255, 0.05)", padding: "1.75rem", borderRadius: "10px", border: "1px solid rgba(255, 255, 255, 0.1)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "0.5rem" }}>
                <span style={{ color: "#5eead4", display: "inline-flex" }}><ShieldIcon size={18} /></span>
                <h4 style={{ fontSize: "1.05rem", margin: 0, color: "#f8fafc" }}>Multi-Channel Alerts</h4>
              </div>
              <p className="small" style={{ color: "#94a3b8", lineHeight: 1.6 }}>
                Automated team alerts via email and mobile messaging when high-value leads arrive or priority customer support cases are escalated.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Website Footer */}
      <footer className="pub-section" style={{ background: "#0b1120", color: "#64748b", borderTop: "1px solid #1e293b", fontSize: "0.85rem" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "2.5rem", marginBottom: "3rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "0.75rem" }}>
              <div className="crm-logo-box" style={{ width: "28px", height: "28px", fontSize: "0.85rem" }}>LC</div>
              <span style={{ fontWeight: 800, color: "#e2e8f0", fontSize: "1.05rem" }}>LeadCRM</span>
            </div>
            <p style={{ color: "#94a3b8", lineHeight: 1.6, margin: "0 0 1rem" }}>
              Unified, modern customer and revenue platform built for fast-moving sales and service organizations.
            </p>
            <span style={{ color: "#5eead4", fontWeight: 600 }}>Enterprise Release 2.6</span>
          </div>

          <div>
            <h4 style={{ color: "#f1f5f9", fontSize: "0.9rem", fontWeight: 700, margin: "0 0 1rem" }}>Product Cloud Modules</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              <Link to="/features/sales-pipeline" style={{ color: "#94a3b8", textDecoration: "none" }}>Sales Cloud & Pipeline</Link>
              <Link to="/features/service-cloud" style={{ color: "#94a3b8", textDecoration: "none" }}>Service Cloud & Inquiries</Link>
              <Link to="/features/marketing-attribution" style={{ color: "#94a3b8", textDecoration: "none" }}>Marketing ROI Attribution</Link>
              <Link to="/features/web-to-lead" style={{ color: "#94a3b8", textDecoration: "none" }}>Website Forms</Link>
              <Link to="/features/deals-forecasting" style={{ color: "#94a3b8", textDecoration: "none" }}>Deals & Forecasting</Link>
              <Link to="/features/customer-360" style={{ color: "#94a3b8", textDecoration: "none" }}>Customer 360 & Activity</Link>
            </div>
          </div>

          <div>
            <h4 style={{ color: "#f1f5f9", fontSize: "0.9rem", fontWeight: 700, margin: "0 0 1rem" }}>Interactive Tools</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              <a href="#web-to-lead-demo" style={{ color: "#94a3b8", textDecoration: "none" }}>Try Contact Form</a>
              <a href="#case-tracker" style={{ color: "#94a3b8", textDecoration: "none" }}>Public Service Case Tracker</a>
              <a href="#security" style={{ color: "#94a3b8", textDecoration: "none" }}>Security & Trust</a>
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
