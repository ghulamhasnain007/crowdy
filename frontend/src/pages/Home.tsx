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
import PublicFooter from "../components/PublicFooter";
import PublicHeader from "../components/PublicHeader";
import { dateTime } from "../format";
import type { PublicInfo, PublicQueryStatus } from "../types";

export default function Home() {
  const [info, setInfo] = useState<PublicInfo | null>(null);
  const [lookupTicket, setLookupTicket] = useState("");
  const [lookupResult, setLookupResult] = useState<PublicQueryStatus | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");

  // Support inquiry form state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [category, setCategory] = useState("general");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // hidden spam protection field
  const [inquiryLoading, setInquiryLoading] = useState(false);
  const [inquiryError, setInquiryError] = useState("");
  const [submittedTicket, setSubmittedTicket] = useState<string | null>(null);

  useEffect(() => {
    api.info().then(setInfo).catch(() => undefined);
  }, []);

  async function handleInquirySubmit(e: FormEvent) {
    e.preventDefault();
    setInquiryLoading(true);
    setInquiryError("");
    setSubmittedTicket(null);
    try {
      const res = await api.submitQuery({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        company_name: companyName.trim() || undefined,
        category,
        subject: subject.trim(),
        message: message.trim(),
        website,
      });
      setSubmittedTicket(res.ticket_number);
      setLookupTicket(res.ticket_number);
      setFirstName("");
      setLastName("");
      setEmail("");
      setPhone("");
      setCompanyName("");
      setCategory("general");
      setSubject("");
      setMessage("");
      setWebsite("");
    } catch (err) {
      setInquiryError((err as ApiError).message || "Could not send your message. Please try again.");
    } finally {
      setInquiryLoading(false);
    }
  }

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

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", color: "#0f172a" }}>
      <PublicHeader />

      {/* Hero Section */}
      <section className="pub-hero">
        <h1>One Simple Workspace for Sales, Support &amp; Growth</h1>

        <p className="lede">
          Manage sales leads, customer inquiries, marketing campaigns, and website contact forms in one place.
        </p>

        <div className="pub-hero-actions">
          <Link
            to="/admin/signup"
            className="btn primary"
            style={{ padding: "0.75rem 1.6rem", fontSize: "0.95rem", display: "flex", alignItems: "center", gap: "6px" }}
          >
            <span>Create Free Account</span>
            <ArrowRightIcon size={15} />
          </Link>
          <a href="#contact-support" className="btn secondary" style={{ padding: "0.75rem 1.6rem", fontSize: "0.95rem" }}>
            Contact Support
          </a>
        </div>

        {/* Workspace Preview Mockup */}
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
                <span>Sales Board</span>
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <span className="pill grade-a" style={{ fontSize: "0.68rem" }}>AI Assistant</span>
            </div>
          </div>

          <div style={{ padding: "1.25rem", background: "#f8fafc" }}>
            <div className="mockup-kanban-board">
              <div className="mockup-kanban-col" style={{ background: "#ffffff", borderRadius: "8px", border: "1px solid #e2e8f0", padding: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                  <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                    New Leads
                  </span>
                  <span className="pill neutral" style={{ fontSize: "0.7rem" }}>Sample</span>
                </div>
                <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "6px", padding: "0.85rem", marginBottom: "0.65rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.25rem" }}>
                    <span style={{ fontWeight: 600, fontSize: "0.88rem" }}>Elena Rostova</span>
                    <span className="pill grade-a" style={{ fontSize: "0.68rem" }}>Hot</span>
                  </div>
                  <p className="small muted" style={{ margin: "0 0 0.5rem" }}>FinTech Dynamics • $45,000</p>
                  <span className="small muted" style={{ fontSize: "0.72rem" }}>Source: Website Form</span>
                </div>
                <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "6px", padding: "0.85rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.25rem" }}>
                    <span style={{ fontWeight: 600, fontSize: "0.88rem" }}>Marcus Vance</span>
                    <span className="pill grade-b" style={{ fontSize: "0.68rem" }}>Warm</span>
                  </div>
                  <p className="small muted" style={{ margin: "0 0 0.5rem" }}>Apex Innovations • $18,500</p>
                  <span className="small muted" style={{ fontSize: "0.72rem" }}>Source: Search Campaign</span>
                </div>
              </div>

              <div className="mockup-kanban-col" style={{ background: "#ffffff", borderRadius: "8px", border: "1px solid #e2e8f0", padding: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                  <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                    In Review
                  </span>
                  <span className="pill neutral" style={{ fontSize: "0.7rem" }}>Sample</span>
                </div>
                <div style={{ background: "#f0fdfa", border: "1px solid #ccfbf1", borderRadius: "6px", padding: "0.85rem", marginBottom: "0.65rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.25rem" }}>
                    <span style={{ fontWeight: 600, fontSize: "0.88rem", color: "#0f766e" }}>Global Tech Holdings</span>
                    <span className="pill grade-a" style={{ fontSize: "0.68rem" }}>Hot</span>
                  </div>
                  <p className="small muted" style={{ margin: "0 0 0.5rem" }}>AI Summary: Ready for a product call</p>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="small muted" style={{ fontSize: "0.72rem" }}>Next step suggested</span>
                    <span style={{ fontSize: "0.72rem", color: "#0f766e", fontWeight: 600 }}>Move to Deals &rarr;</span>
                  </div>
                </div>
              </div>

              <div className="mockup-kanban-col" style={{ background: "#ffffff", borderRadius: "8px", border: "1px solid #e2e8f0", padding: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                  <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                    Deals
                  </span>
                  <span className="pill grade-a" style={{ fontSize: "0.7rem" }}>Won</span>
                </div>
                <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "6px", padding: "0.85rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.25rem" }}>
                    <span style={{ fontWeight: 600, fontSize: "0.88rem" }}>HyperScale Deal</span>
                    <span className="pill grade-a" style={{ fontSize: "0.68rem" }}>Won</span>
                  </div>
                  <p className="small muted" style={{ margin: "0 0 0.5rem" }}>Deal Value: $120,000</p>
                  <span className="small muted" style={{ fontSize: "0.72rem" }}>Linked to: Search Campaign</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Workspace Goal Bar */}
        {info && (
          <div className="pub-metrics-bar" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "#64748b", letterSpacing: "0.05em" }}>
                Workspace
              </span>
              <p style={{ fontSize: "1.45rem", fontWeight: 800, margin: "0.2rem 0", color: "#0f766e" }}>
                {info.company_name}
              </p>
              <span className="small muted">Active customer portal</span>
            </div>
            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "#64748b", letterSpacing: "0.05em" }}>
                Response Time Goal
              </span>
              <p style={{ fontSize: "1.45rem", fontWeight: 800, margin: "0.2rem 0", color: "#0f766e" }}>
                {info.sla_response_hours}h
              </p>
              <span className="small muted">Target first reply time</span>
            </div>
            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "#64748b", letterSpacing: "0.05em" }}>
                Support Email
              </span>
              <p style={{ fontSize: "1.1rem", fontWeight: 700, margin: "0.35rem 0", color: "#0f766e", wordBreak: "break-word" }}>
                {info.support_email}
              </p>
              <span className="small muted">Direct team inbox</span>
            </div>
          </div>
        )}
      </section>

      {/* Core Features Breakdown */}
      <section id="features" className="pub-section" style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "3rem" }}>
          <span className="pill grade-a" style={{ marginBottom: "0.75rem" }}>Features</span>
          <h2 style={{ fontSize: "2.2rem", marginBottom: "0.8rem" }}>Everything Your Team Needs in One Place</h2>
          <p className="muted" style={{ maxWidth: "680px", margin: "0 auto" }}>
            Replace scattered spreadsheets and inbox threads with a simple workspace built for sales, support, and marketing teams.
          </p>
        </div>

        <div className="pub-grid-3">
          {/* Sales */}
          <div className="pub-feature-card" style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
              <div className="pub-icon-box" style={{ background: "#f0fdfa", borderColor: "#ccfbf1", color: "#0f766e" }}>
                <TargetIcon size={22} />
              </div>
              <span className="pill grade-a" style={{ fontSize: "0.7rem" }}>Sales</span>
            </div>
            <h3 style={{ fontSize: "1.2rem", marginBottom: "0.6rem" }}>Leads &amp; Sales Pipeline</h3>
            <p className="muted small" style={{ lineHeight: 1.6, marginBottom: "1rem", flex: 1 }}>
              Visual board and list views to track leads from first message to closed deal. AI scoring rates each lead as <strong>Hot</strong>, <strong>Warm</strong>, or <strong>Cold</strong> with a clear explanation.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.85rem", color: "#475569", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#0f766e", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Board &amp; list views with custom stages</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#0f766e", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Automatic lead scoring with reasons</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#0f766e", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>One-click conversion into Deals</span>
              </div>
            </div>
            <Link to="/features/sales-pipeline" className="btn secondary small" style={{ width: "100%", justifyContent: "center", display: "flex", alignItems: "center", gap: "6px", fontWeight: 600 }}>
              <span>Learn More</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>

          {/* Support */}
          <div className="pub-feature-card" style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
              <div className="pub-icon-box" style={{ background: "#eff6ff", borderColor: "#dbeafe", color: "#2563eb" }}>
                <HeadphonesIcon size={22} />
              </div>
              <span className="pill grade-b" style={{ fontSize: "0.7rem", color: "#2563eb", background: "#eff6ff", borderColor: "#dbeafe" }}>Support</span>
            </div>
            <h3 style={{ fontSize: "1.2rem", marginBottom: "0.6rem" }}>Support Inquiries</h3>
            <p className="muted small" style={{ lineHeight: 1.6, marginBottom: "1rem", flex: 1 }}>
              Shared inbox for incoming customer questions. AI summarizes each message, detects tone and urgency, and drafts replies you can edit before sending.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.85rem", color: "#475569", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#2563eb", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Conversation history and private team notes</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#2563eb", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>AI reply drafts from your company FAQ</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#2563eb", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Response time goals and status updates</span>
              </div>
            </div>
            <Link to="/features/service-cloud" className="btn secondary small" style={{ width: "100%", justifyContent: "center", display: "flex", alignItems: "center", gap: "6px", fontWeight: 600 }}>
              <span>Learn More</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>

          {/* Marketing */}
          <div className="pub-feature-card" style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
              <div className="pub-icon-box" style={{ background: "#faf5ff", borderColor: "#f3e8ff", color: "#7c3aed" }}>
                <BarChartIcon size={22} />
              </div>
              <span className="pill" style={{ fontSize: "0.7rem", color: "#7c3aed", background: "#faf5ff", borderColor: "#f3e8ff" }}>Marketing</span>
            </div>
            <h3 style={{ fontSize: "1.2rem", marginBottom: "0.6rem" }}>Campaigns &amp; Results</h3>
            <p className="muted small" style={{ lineHeight: 1.6, marginBottom: "1rem", flex: 1 }}>
              Track campaign budgets, spend, and which channels bring in paying customers. When a linked lead closes as a won deal, the revenue is credited automatically.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.85rem", color: "#475569", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#7c3aed", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Automatic return-on-spend tracking</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#7c3aed", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Traffic source and campaign tags</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#7c3aed", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Saved contact groups</span>
              </div>
            </div>
            <Link to="/features/marketing-attribution" className="btn secondary small" style={{ width: "100%", justifyContent: "center", display: "flex", alignItems: "center", gap: "6px", fontWeight: 600 }}>
              <span>Learn More</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>

          {/* Website Forms */}
          <div className="pub-feature-card" style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
              <div className="pub-icon-box" style={{ background: "#fff7ed", borderColor: "#ffedd5", color: "#c2410c" }}>
                <WebToLeadIcon size={22} />
              </div>
              <span className="pill" style={{ fontSize: "0.7rem", color: "#c2410c", background: "#fff7ed", borderColor: "#ffedd5" }}>Forms</span>
            </div>
            <h3 style={{ fontSize: "1.2rem", marginBottom: "0.6rem" }}>Website Forms</h3>
            <p className="muted small" style={{ lineHeight: 1.6, marginBottom: "1rem", flex: 1 }}>
              Create customizable contact forms you can share as a direct link or embed on your website—complete with spam protection and campaign tracking.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.85rem", color: "#475569", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#c2410c", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Shareable link or embeddable form</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#c2410c", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Hidden spam protection</span>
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

          {/* Deals */}
          <div className="pub-feature-card" style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
              <div className="pub-icon-box" style={{ background: "#ecfdf5", borderColor: "#d1fae5", color: "#059669" }}>
                <DealsIcon size={22} />
              </div>
              <span className="pill grade-a" style={{ fontSize: "0.7rem", color: "#059669", background: "#ecfdf5", borderColor: "#d1fae5" }}>Deals</span>
            </div>
            <h3 style={{ fontSize: "1.2rem", marginBottom: "0.6rem" }}>Deals &amp; Revenue</h3>
            <p className="muted small" style={{ lineHeight: 1.6, marginBottom: "1rem", flex: 1 }}>
              Track active opportunities from discovery to won or lost with clear values, expected close dates, and customizable stages.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.85rem", color: "#475569", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#059669", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Expected revenue by stage</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#059669", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Discovery through won tracking</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#059669", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Expected close date tracking</span>
              </div>
            </div>
            <Link to="/features/deals-forecasting" className="btn secondary small" style={{ width: "100%", justifyContent: "center", display: "flex", alignItems: "center", gap: "6px", fontWeight: 600 }}>
              <span>Learn More</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>

          {/* Contacts */}
          <div className="pub-feature-card" style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
              <div className="pub-icon-box" style={{ background: "#f8fafc", borderColor: "#e2e8f0", color: "#475569" }}>
                <ContactsIcon size={22} />
              </div>
              <span className="pill" style={{ fontSize: "0.7rem", color: "#475569", background: "#f8fafc", borderColor: "#e2e8f0" }}>Contacts</span>
            </div>
            <h3 style={{ fontSize: "1.2rem", marginBottom: "0.6rem" }}>Contacts &amp; History</h3>
            <p className="muted small" style={{ lineHeight: 1.6, marginBottom: "1rem", flex: 1 }}>
              One contact profile combining past inquiries, leads, deals, calls, emails, and notes so your whole team stays on the same page.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.85rem", color: "#475569", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#475569", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Complete customer activity timeline</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#475569", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Tasks, meetings, and call notes</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#475569", display: "inline-flex" }}><CheckIcon size={14} /></span>
                <span>Shared context across sales &amp; support</span>
              </div>
            </div>
            <Link to="/features/customer-360" className="btn secondary small" style={{ width: "100%", justifyContent: "center", display: "flex", alignItems: "center", gap: "6px", fontWeight: 600 }}>
              <span>Learn More</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>
        </div>
      </section>

      {/* Contact Support Form (wired to POST /api/public/queries) */}
      <section
        id="contact-support"
        className="pub-section"
        style={{ background: "#ffffff", borderTop: "1px solid #e2e8f0", borderBottom: "1px solid #e2e8f0" }}
      >
        <div style={{ maxWidth: "780px", margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
            <span className="pill grade-a" style={{ marginBottom: "0.75rem" }}>Support</span>
            <h2 style={{ fontSize: "2.1rem", marginBottom: "0.6rem" }}>Contact Support</h2>
            <p className="muted" style={{ maxWidth: "600px", margin: "0 auto" }}>
              Have a question or need help? Send us a message and you&apos;ll get a ticket number right away so you can track progress.
            </p>
          </div>

          {submittedTicket && (
            <div
              className="notice ok"
              role="status"
              style={{ marginBottom: "1.5rem", textAlign: "center", padding: "1.25rem", borderRadius: "8px" }}
            >
              <p style={{ fontWeight: 700, fontSize: "1.05rem", margin: "0 0 0.35rem" }}>
                Thanks! Your inquiry has been received.
              </p>
              <p style={{ margin: "0 0 0.6rem" }}>
                Reference number: <strong className="font-mono">{submittedTicket}</strong>
              </p>
              <a href="#case-tracker" style={{ color: "#065f46", fontWeight: 600, fontSize: "0.9rem" }}>
                Track status below &darr;
              </a>
            </div>
          )}

          {inquiryError && (
            <div className="notice bad" role="alert" style={{ marginBottom: "1.5rem" }}>
              {inquiryError}
            </div>
          )}

          <div
            style={{
              background: "#f8fafc",
              padding: "2rem",
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 4px rgba(0,0,0,0.04)",
            }}
          >
            <form onSubmit={handleInquirySubmit}>
              {/* Hidden spam protection */}
              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                style={{ display: "none" }}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
              />

              <div className="row">
                <div className="field">
                  <label htmlFor="support-first-name">First Name *</label>
                  <input
                    id="support-first-name"
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Alex"
                  />
                </div>
                <div className="field">
                  <label htmlFor="support-last-name">Last Name *</label>
                  <input
                    id="support-last-name"
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Morgan"
                  />
                </div>
              </div>

              <div className="row">
                <div className="field">
                  <label htmlFor="support-email">Email *</label>
                  <input
                    id="support-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@company.com"
                  />
                </div>
                <div className="field">
                  <label htmlFor="support-phone">Phone</label>
                  <input
                    id="support-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
              </div>

              <div className="row">
                <div className="field">
                  <label htmlFor="support-company">Company</label>
                  <input
                    id="support-company"
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Your company name"
                  />
                </div>
                <div className="field">
                  <label htmlFor="support-category">Topic</label>
                  <select
                    id="support-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="general">General Question</option>
                    <option value="sales">Sales</option>
                    <option value="pricing">Pricing</option>
                    <option value="technical">Technical Help</option>
                    <option value="billing">Billing</option>
                    <option value="complaint">Complaint</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor="support-subject">Subject *</label>
                <input
                  id="support-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="How can we help?"
                />
              </div>

              <div className="field">
                <label htmlFor="support-message">Message *</label>
                <textarea
                  id="support-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share a few details about your question or request..."
                />
              </div>

              <button
                type="submit"
                className="primary"
                disabled={inquiryLoading}
                style={{ width: "100%", padding: "0.75rem", fontSize: "0.95rem" }}
              >
                {inquiryLoading ? "Sending..." : "Send Inquiry"}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Customer Ticket Tracker */}
      <section id="case-tracker" className="pub-section" style={{ maxWidth: "800px", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
          <span className="pill grade-a" style={{ marginBottom: "0.75rem" }}>Self-Service</span>
          <h2 style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>Track a Support Ticket</h2>
          <p className="muted">
            Enter your ticket number (for example <code className="font-mono">TCK-849201</code>) to check its current status.
          </p>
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
            {lookupLoading ? "Checking..." : "Check Status"}
          </button>
        </form>

        {lookupError && (
          <div className="notice bad" role="alert" style={{ textAlign: "center" }}>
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
              <span>Topic: <strong>{lookupResult.category_label}</strong></span>
              <span>Submitted: {dateTime(lookupResult.created_at)}</span>
            </div>
          </div>
        )}
      </section>

      {/* Security Section */}
      <section id="security" className="pub-section" style={{ background: "#0f172a", color: "#ffffff" }}>
        <div style={{ maxWidth: "1100px", margin: "0 auto", textAlign: "center" }}>
          <span className="pill grade-a" style={{ background: "rgba(15, 118, 110, 0.4)", color: "#5eead4", border: "1px solid #0f766e" }}>
            Security
          </span>
          <h2 style={{ fontSize: "2.2rem", margin: "1rem 0" }}>Built to Keep Your Data Safe</h2>
          <p style={{ color: "#94a3b8", maxWidth: "680px", margin: "0 auto 3.5rem" }}>
            Clear permissions, reliable notifications, and full activity history help your team work with confidence.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "2rem", textAlign: "left" }}>
            <div style={{ background: "rgba(255, 255, 255, 0.05)", padding: "1.75rem", borderRadius: "10px", border: "1px solid rgba(255, 255, 255, 0.1)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "0.5rem" }}>
                <span style={{ color: "#5eead4", display: "inline-flex" }}><ShieldIcon size={18} /></span>
                <h4 style={{ fontSize: "1.05rem", margin: 0, color: "#f8fafc" }}>Team Roles &amp; Permissions</h4>
              </div>
              <p className="small" style={{ color: "#94a3b8", lineHeight: 1.6 }}>
                Separate admin and staff access so only authorized team members can change workspace settings.
              </p>
            </div>

            <div style={{ background: "rgba(255, 255, 255, 0.05)", padding: "1.75rem", borderRadius: "10px", border: "1px solid rgba(255, 255, 255, 0.1)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "0.5rem" }}>
                <span style={{ color: "#5eead4", display: "inline-flex" }}><ShieldIcon size={18} /></span>
                <h4 style={{ fontSize: "1.05rem", margin: 0, color: "#f8fafc" }}>Complete Activity History</h4>
              </div>
              <p className="small" style={{ color: "#94a3b8", lineHeight: 1.6 }}>
                Every customer message, lead update, and status change is recorded so nothing gets lost.
              </p>
            </div>

            <div style={{ background: "rgba(255, 255, 255, 0.05)", padding: "1.75rem", borderRadius: "10px", border: "1px solid rgba(255, 255, 255, 0.1)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "0.5rem" }}>
                <span style={{ color: "#5eead4", display: "inline-flex" }}><ShieldIcon size={18} /></span>
                <h4 style={{ fontSize: "1.05rem", margin: 0, color: "#f8fafc" }}>Automatic Alerts</h4>
              </div>
              <p className="small" style={{ color: "#94a3b8", lineHeight: 1.6 }}>
                Keep customers and staff updated automatically by email and messaging when new requests arrive.
              </p>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
