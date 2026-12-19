import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowRightIcon,
  BarChartIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  ContactsIcon,
  DealsIcon,
  HeadphonesIcon,
  MenuIcon,
  PipelineIcon,
  SparklesIcon,
  TargetIcon,
  WebToLeadIcon,
} from "./Icons";

export default function PublicHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileFeaturesOpen, setMobileFeaturesOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  // Close menus on route change
  useEffect(() => {
    setMenuOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuOpen]);

  // Close on Escape key
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setMobileMenuOpen(false);
      }
    }
    if (menuOpen || mobileMenuOpen) {
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen, mobileMenuOpen]);

  return (
    <header className="pub-header-wrapper" ref={menuRef}>
      <div className="pub-header">
        {/* Brand Logo */}
        <Link to="/" style={{ textDecoration: "none", color: "inherit", display: "flex", alignItems: "center", gap: "0.85rem" }}>
          <div className="crm-logo-box" style={{ width: "34px", height: "34px", fontSize: "1rem" }}>
            LC
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span style={{ fontWeight: 800, fontSize: "1.15rem", letterSpacing: "-0.02em" }}>LeadCRM</span>
            <span className="brand-badge hide-on-mobile">Enterprise</span>
          </div>
        </Link>

        {/* Desktop Navigation items */}
        <nav className="pub-nav pub-nav-desktop">
          <Link to="/" className="nav-link-pill">
            Home
          </Link>

          {/* Features Mega-Menu Trigger */}
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className={`nav-dropdown-trigger ${menuOpen ? "active" : ""}`}
            aria-expanded={menuOpen}
          >
            <span>Features</span>
            <ChevronDownIcon
              size={15}
              className={`dropdown-chevron ${menuOpen ? "rotate" : ""}`}
            />
          </button>

          <a href="/#web-to-lead-demo" className="nav-link-text">
            Lead Capture
          </a>
          <a href="/#case-tracker" className="nav-link-text">
            Track Ticket
          </a>
          <a href="/#security" className="nav-link-text">
            Security & Trust
          </a>

          {/* Auth Actions */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginLeft: "1rem" }}>
            <Link to="/admin/login" className="btn secondary small">
              Sign In
            </Link>
            <Link
              to="/admin/signup"
              className="btn primary small"
              style={{ display: "flex", alignItems: "center", gap: "4px" }}
            >
              <span>Get Started Free</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>
        </nav>

        {/* Mobile Hamburger Toggle Button */}
        <button
          type="button"
          className="pub-mobile-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="pub-mobile-drawer">
          <div className="pub-mobile-links">
            <Link to="/" className="pub-mobile-link" onClick={() => setMobileMenuOpen(false)}>
              Home
            </Link>

            {/* Mobile Features Accordion */}
            <div className="pub-mobile-accordion">
              <button
                type="button"
                className="pub-mobile-accordion-trigger"
                onClick={() => setMobileFeaturesOpen(!mobileFeaturesOpen)}
              >
                <span>Features & Cloud Modules</span>
                <ChevronDownIcon size={15} className={`dropdown-chevron ${mobileFeaturesOpen ? "rotate" : ""}`} />
              </button>

              {mobileFeaturesOpen && (
                <div className="pub-mobile-sublist">
                  <div className="pub-mobile-subgroup">
                    <span className="pub-mobile-subhead">Sales & Pipeline</span>
                    <Link to="/features/sales-pipeline" className="pub-mobile-subitem" onClick={() => setMobileMenuOpen(false)}>
                      <div className="mega-menu-icon sales"><PipelineIcon size={15} /></div>
                      <div>
                        <div className="pub-mobile-subitem-title">Leads Pipeline</div>
                        <div className="pub-mobile-subitem-desc">Board stages &amp; AI scoring</div>
                      </div>
                    </Link>
                    <Link to="/features/deals-forecasting" className="pub-mobile-subitem" onClick={() => setMobileMenuOpen(false)}>
                      <div className="mega-menu-icon sales"><DealsIcon size={15} /></div>
                      <div>
                        <div className="pub-mobile-subitem-title">Deals & Forecasting</div>
                        <div className="pub-mobile-subitem-desc">Win probabilities & projections</div>
                      </div>
                    </Link>
                    <Link to="/features/customer-360" className="pub-mobile-subitem" onClick={() => setMobileMenuOpen(false)}>
                      <div className="mega-menu-icon sales"><ContactsIcon size={15} /></div>
                      <div>
                        <div className="pub-mobile-subitem-title">Contacts</div>
                        <div className="pub-mobile-subitem-desc">Unified records & activity history</div>
                      </div>
                    </Link>
                  </div>

                  <div className="pub-mobile-subgroup">
                    <span className="pub-mobile-subhead">Service & Support</span>
                    <Link to="/features/service-cloud" className="pub-mobile-subitem" onClick={() => setMobileMenuOpen(false)}>
                      <div className="mega-menu-icon service"><HeadphonesIcon size={15} /></div>
                      <div>
                        <div className="pub-mobile-subitem-title">Support Inquiries</div>
                        <div className="pub-mobile-subitem-desc">Shared inbox &amp; replies</div>
                      </div>
                    </Link>
                    <a href="/#case-tracker" className="pub-mobile-subitem" onClick={() => setMobileMenuOpen(false)}>
                      <div className="mega-menu-icon service"><CheckIcon size={15} /></div>
                      <div>
                        <div className="pub-mobile-subitem-title">Public Case Tracker</div>
                        <div className="pub-mobile-subitem-desc">Self-service ticket check</div>
                      </div>
                    </a>
                  </div>

                  <div className="pub-mobile-subgroup">
                    <span className="pub-mobile-subhead">Marketing & Growth</span>
                    <Link to="/features/marketing-attribution" className="pub-mobile-subitem" onClick={() => setMobileMenuOpen(false)}>
                      <div className="mega-menu-icon marketing"><BarChartIcon size={15} /></div>
                      <div>
                        <div className="pub-mobile-subitem-title">Campaign Attribution</div>
                        <div className="pub-mobile-subitem-desc">Multi-channel ROI & spend tracking</div>
                      </div>
                    </Link>
                    <Link to="/features/web-to-lead" className="pub-mobile-subitem" onClick={() => setMobileMenuOpen(false)}>
                      <div className="mega-menu-icon marketing"><WebToLeadIcon size={15} /></div>
                      <div>
                        <div className="pub-mobile-subitem-title">Website Forms</div>
                        <div className="pub-mobile-subitem-desc">Instant HTML embed lead capture</div>
                      </div>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <a href="/#web-to-lead-demo" className="pub-mobile-link" onClick={() => setMobileMenuOpen(false)}>
              Lead Capture Demo
            </a>
            <a href="/#case-tracker" className="pub-mobile-link" onClick={() => setMobileMenuOpen(false)}>
              Track Support Ticket
            </a>
            <a href="/#security" className="pub-mobile-link" onClick={() => setMobileMenuOpen(false)}>
              Security & Trust
            </a>
          </div>

          {/* Mobile Auth Actions */}
          <div className="pub-mobile-auth">
            <Link to="/admin/login" className="btn secondary" style={{ width: "100%", justifyContent: "center", padding: "0.75rem" }} onClick={() => setMobileMenuOpen(false)}>
              Sign In to Staff Workspace
            </Link>
            <Link to="/admin/signup" className="btn primary" style={{ width: "100%", justifyContent: "center", padding: "0.75rem" }} onClick={() => setMobileMenuOpen(false)}>
              <span>Get Started Free</span>
              <ArrowRightIcon size={14} />
            </Link>
          </div>
        </div>
      )}

      {/* Mega Menu Dropdown Panel */}
      {menuOpen && (
        <div className="mega-menu-panel">
          <div className="mega-menu-container">
            {/* Column 1: Sales & Pipeline */}
            <div className="mega-menu-col">
              <span className="mega-menu-category">Sales & Pipeline</span>
              <div className="mega-menu-list">
                <Link
                  to="/features/sales-pipeline"
                  className="mega-menu-item"
                  onClick={() => setMenuOpen(false)}
                >
                  <div className="mega-menu-icon sales">
                    <PipelineIcon size={18} />
                  </div>
                  <div className="mega-menu-content">
                    <div className="mega-menu-title">Leads Pipeline</div>
                    <div className="mega-menu-desc">Visual board tracking &amp; AI lead scoring</div>
                  </div>
                </Link>

                <Link
                  to="/features/deals-forecasting"
                  className="mega-menu-item"
                  onClick={() => setMenuOpen(false)}
                >
                  <div className="mega-menu-icon sales">
                    <DealsIcon size={18} />
                  </div>
                  <div className="mega-menu-content">
                    <div className="mega-menu-title">Deals & Forecasting</div>
                    <div className="mega-menu-desc">Manage sales opportunities & project quarterly revenue</div>
                  </div>
                </Link>

                <Link
                  to="/features/customer-360"
                  className="mega-menu-item"
                  onClick={() => setMenuOpen(false)}
                >
                  <div className="mega-menu-icon sales">
                    <ContactsIcon size={18} />
                  </div>
                  <div className="mega-menu-content">
                    <div className="mega-menu-title">Contacts</div>
                    <div className="mega-menu-desc">Unified contact profiles & complete relationship history</div>
                  </div>
                </Link>
              </div>
            </div>

            {/* Column 2: Service & Support */}
            <div className="mega-menu-col">
              <span className="mega-menu-category">Service & Support</span>
              <div className="mega-menu-list">
                <Link
                  to="/features/service-cloud"
                  className="mega-menu-item"
                  onClick={() => setMenuOpen(false)}
                >
                  <div className="mega-menu-icon service">
                    <HeadphonesIcon size={18} />
                  </div>
                  <div className="mega-menu-content">
                    <div className="mega-menu-title">Support Inquiries</div>
                    <div className="mega-menu-desc">Customer inquiries from web, email, and WhatsApp</div>
                  </div>
                </Link>

                <Link
                  to="/features/service-cloud"
                  className="mega-menu-item"
                  onClick={() => setMenuOpen(false)}
                >
                  <div className="mega-menu-icon service">
                    <SparklesIcon size={18} />
                  </div>
                  <div className="mega-menu-content">
                    <div className="mega-menu-title">AI Reply Drafts</div>
                    <div className="mega-menu-desc">Automated ticket categorization & suggested reply drafting</div>
                  </div>
                </Link>

                <a
                  href="/#case-tracker"
                  className="mega-menu-item"
                  onClick={() => setMenuOpen(false)}
                >
                  <div className="mega-menu-icon service">
                    <CheckIcon size={18} />
                  </div>
                  <div className="mega-menu-content">
                    <div className="mega-menu-title">Public Case Tracker</div>
                    <div className="mega-menu-desc">Instant ticket status lookup for your clients</div>
                  </div>
                </a>
              </div>
            </div>

            {/* Column 3: Marketing & Growth */}
            <div className="mega-menu-col">
              <span className="mega-menu-category">Marketing & Growth</span>
              <div className="mega-menu-list">
                <Link
                  to="/features/marketing-attribution"
                  className="mega-menu-item"
                  onClick={() => setMenuOpen(false)}
                >
                  <div className="mega-menu-icon marketing">
                    <BarChartIcon size={18} />
                  </div>
                  <div className="mega-menu-content">
                    <div className="mega-menu-title">Campaign Attribution</div>
                    <div className="mega-menu-desc">Track exact ROI for every digital advertising dollar</div>
                  </div>
                </Link>

                <Link
                  to="/features/web-to-lead"
                  className="mega-menu-item"
                  onClick={() => setMenuOpen(false)}
                >
                  <div className="mega-menu-icon marketing">
                    <WebToLeadIcon size={18} />
                  </div>
                  <div className="mega-menu-content">
                    <div className="mega-menu-title">Website Forms</div>
                    <div className="mega-menu-desc">Embed customizable capture forms directly on any website</div>
                  </div>
                </Link>

                <Link
                  to="/features/marketing-attribution"
                  className="mega-menu-item"
                  onClick={() => setMenuOpen(false)}
                >
                  <div className="mega-menu-icon marketing">
                    <TargetIcon size={18} />
                  </div>
                  <div className="mega-menu-content">
                    <div className="mega-menu-title">Audience Segments</div>
                    <div className="mega-menu-desc">Filter and engage contacts by status and deal value</div>
                  </div>
                </Link>
              </div>
            </div>
          </div>

          {/* Bottom Announcement Bar in Mega Menu */}
          <div className="mega-menu-footer">
            <span style={{ color: "#475569" }}>
              Looking to embed custom lead capture forms on your landing page?
            </span>
            <Link
              to="/features/web-to-lead"
              onClick={() => setMenuOpen(false)}
              style={{
                color: "#0f766e",
                fontWeight: 600,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <span>Explore Form Generator</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
