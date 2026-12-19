import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { api, session } from "../../api";
import {
  CampaignsIcon,
  CloseIcon,
  ContactsIcon,
  DashboardIcon,
  DealsIcon,
  InboxIcon,
  LogOutIcon,
  PipelineIcon,
  SearchIcon,
  SettingsIcon,
  TasksIcon,
  WebToLeadIcon,
} from "../../components/Icons";
import type { User } from "../../types";

export default function AdminLayout() {
  const [user, setUser] = useState<User | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!session.get()) {
      navigate("/admin/login");
      return;
    }
    api.me()
      .then(setUser)
      .catch(() => {
        session.clear();
        navigate("/admin/login");
      });
  }, [navigate]);

  const logout = () => {
    session.clear();
    navigate("/admin/login");
  };

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/admin/leads?q=${encodeURIComponent(searchQuery)}`);
  };

  if (!user) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", color: "#64748b" }}>
        Loading workspace...
      </div>
    );
  }

  return (
    <div className="crm-layout">
      {/* Sidebar Navigation */}
      <aside className="crm-sidebar">
        <div className="crm-sidebar-header">
          <div className="crm-logo-box">LC</div>
          <div>
            <div className="crm-brand-title">LeadCRM</div>
            <div className="crm-brand-subtitle">Workspace</div>
          </div>
        </div>

        {/* Section 1: Sales */}
        <div className="sidebar-nav-group">
          <div className="sidebar-section-title">Sales</div>
          <nav className="sidebar-nav">
            <NavLink to="/admin" end>
              <span className="nav-icon"><DashboardIcon size={16} /></span>
              <span>Overview</span>
            </NavLink>
            <NavLink to="/admin/leads">
              <span className="nav-icon"><PipelineIcon size={16} /></span>
              <span>Leads</span>
            </NavLink>
            <NavLink to="/admin/deals">
              <span className="nav-icon"><DealsIcon size={16} /></span>
              <span>Deals</span>
            </NavLink>
            <NavLink to="/admin/contacts">
              <span className="nav-icon"><ContactsIcon size={16} /></span>
              <span>Contacts</span>
            </NavLink>
            <NavLink to="/admin/activity">
              <span className="nav-icon"><TasksIcon size={16} /></span>
              <span>Activity & Tasks</span>
            </NavLink>
          </nav>
        </div>

        {/* Section 2: Support */}
        <div className="sidebar-nav-group">
          <div className="sidebar-section-title">Support</div>
          <nav className="sidebar-nav">
            <NavLink to="/admin/inbox">
              <span className="nav-icon"><InboxIcon size={16} /></span>
              <span>Inquiries</span>
            </NavLink>
          </nav>
        </div>

        {/* Section 3: Marketing */}
        <div className="sidebar-nav-group">
          <div className="sidebar-section-title">Marketing</div>
          <nav className="sidebar-nav">
            <NavLink to="/admin/campaigns">
              <span className="nav-icon"><CampaignsIcon size={16} /></span>
              <span>Campaigns</span>
            </NavLink>
          </nav>
        </div>

        {/* Section 4: Setup */}
        <div className="sidebar-nav-group">
          <div className="sidebar-section-title">Setup</div>
          <nav className="sidebar-nav">
            <NavLink to="/admin/web-to-lead">
              <span className="nav-icon"><WebToLeadIcon size={16} /></span>
              <span>Website Forms</span>
            </NavLink>
            <NavLink to="/admin/settings">
              <span className="nav-icon"><SettingsIcon size={16} /></span>
              <span>Settings</span>
            </NavLink>
          </nav>
        </div>

        {/* Sidebar Footer: User Card */}
        <div className="crm-sidebar-footer">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: "#0f766e", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.75rem", fontWeight: 700 }}>
                {user.email.slice(0, 2).toUpperCase()}
              </div>
              <div style={{ overflow: "hidden" }}>
                <span style={{ fontSize: "0.8rem", color: "#f8fafc", fontWeight: 600, display: "block", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap", maxWidth: "120px" }}>
                  {user.email}
                </span>
                <span className="pill grade-a" style={{ fontSize: "0.65rem", padding: "0 5px", textTransform: "capitalize" }}>
                  {user.role}
                </span>
              </div>
            </div>
            <button
              onClick={logout}
              className="small"
              title="Sign Out"
              style={{ display: "flex", alignItems: "center", gap: "4px", padding: "0.25rem 0.5rem", background: "transparent", color: "#94a3b8", border: "1px solid #334155", fontSize: "0.75rem", borderRadius: "4px" }}
            >
              <LogOutIcon size={12} />
              <span>Exit</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main App Workspace */}
      <div className="crm-main-content">
        {/* Top App Bar */}
        <header className="crm-topbar" style={{ gap: "1rem" }}>
          <form
            onSubmit={handleGlobalSearch}
            style={{
              display: "flex",
              alignItems: "center",
              flex: "1 1 280px",
              maxWidth: "420px",
              position: "relative",
            }}
          >
            <span
              style={{
                position: "absolute",
                left: "0.75rem",
                color: "#64748b",
                display: "inline-flex",
                pointerEvents: "none",
              }}
            >
              <SearchIcon size={15} />
            </span>
            <input
              type="search"
              aria-label="Search leads"
              placeholder="Search leads by name, title, or company..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                padding: "0.5rem 2.2rem 0.5rem 2.25rem",
                fontSize: "0.875rem",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
              }}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                style={{
                  position: "absolute",
                  right: "0.5rem",
                  background: "transparent",
                  border: "none",
                  color: "#64748b",
                  cursor: "pointer",
                  padding: "0.2rem",
                  display: "inline-flex",
                }}
              >
                <CloseIcon size={14} />
              </button>
            )}
          </form>

          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexShrink: 0 }}>
            <Link to="/admin/inbox" className="btn secondary small" style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
              <InboxIcon size={14} />
              <span>Inquiries</span>
            </Link>
            <Link to="/admin/web-to-lead" className="btn secondary small">
              + Website Form
            </Link>
            <Link to="/" target="_blank" className="btn primary small">
              View Website &rarr;
            </Link>
          </div>
        </header>

        {/* Page Content Body */}
        <main className="crm-page-container">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
