import { Link } from "react-router-dom";

export default function PublicFooter() {
  return (
    <footer
      className="pub-section"
      style={{
        background: "#0b1120",
        color: "#64748b",
        borderTop: "1px solid #1e293b",
        fontSize: "0.85rem",
      }}
    >
      <div
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "2.5rem",
          marginBottom: "3rem",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "0.75rem" }}>
            <div className="crm-logo-box" style={{ width: "28px", height: "28px", fontSize: "0.85rem" }}>
              LC
            </div>
            <span style={{ fontWeight: 800, color: "#e2e8f0", fontSize: "1.05rem" }}>LeadCRM</span>
          </div>
          <p style={{ color: "#94a3b8", lineHeight: 1.6, margin: 0 }}>
            One simple workspace for sales leads, customer inquiries, marketing campaigns, and website forms.
          </p>
        </div>

        <div>
          <h4 style={{ color: "#f1f5f9", fontSize: "0.9rem", fontWeight: 700, margin: "0 0 1rem" }}>Features</h4>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            <Link to="/features/sales-pipeline" style={{ color: "#94a3b8", textDecoration: "none" }}>
              Sales Pipeline
            </Link>
            <Link to="/features/service-cloud" style={{ color: "#94a3b8", textDecoration: "none" }}>
              Support Inquiries
            </Link>
            <Link to="/features/marketing-attribution" style={{ color: "#94a3b8", textDecoration: "none" }}>
              Marketing
            </Link>
            <Link to="/features/web-to-lead" style={{ color: "#94a3b8", textDecoration: "none" }}>
              Website Forms
            </Link>
            <Link to="/features/deals-forecasting" style={{ color: "#94a3b8", textDecoration: "none" }}>
              Deals
            </Link>
            <Link to="/features/customer-360" style={{ color: "#94a3b8", textDecoration: "none" }}>
              Contacts
            </Link>
          </div>
        </div>

        <div>
          <h4 style={{ color: "#f1f5f9", fontSize: "0.9rem", fontWeight: 700, margin: "0 0 1rem" }}>Quick Links</h4>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            <Link to="/#contact-support" style={{ color: "#94a3b8", textDecoration: "none" }}>
              Contact Support
            </Link>
            <Link to="/#case-tracker" style={{ color: "#94a3b8", textDecoration: "none" }}>
              Track a Ticket
            </Link>
            <Link to="/#security" style={{ color: "#94a3b8", textDecoration: "none" }}>
              Security
            </Link>
            <Link to="/admin" style={{ color: "#94a3b8", textDecoration: "none" }}>
              Workspace
            </Link>
          </div>
        </div>

        <div>
          <h4 style={{ color: "#f1f5f9", fontSize: "0.9rem", fontWeight: 700, margin: "0 0 1rem" }}>Get Started</h4>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            <Link to="/admin/login" style={{ color: "#94a3b8", textDecoration: "none" }}>
              Sign In
            </Link>
            <Link to="/admin/signup" style={{ color: "#5eead4", fontWeight: 600, textDecoration: "none" }}>
              Create Free Account &rarr;
            </Link>
          </div>
        </div>
      </div>

      <div
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          paddingTop: "1.5rem",
          borderTop: "1px solid #1e293b",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          color: "#64748b",
        }}
      >
        <span>&copy; {new Date().getFullYear()} LeadCRM. All rights reserved.</span>
        <span>Built for sales, support, and marketing teams.</span>
      </div>
    </footer>
  );
}
