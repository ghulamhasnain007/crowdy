import { FormEvent, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ApiError, api, session } from "../../api";
import {
  ArrowRightIcon,
  CheckIcon,
  LockIcon,
  MailIcon,
  ShieldIcon,
  SparklesIcon,
  UserIcon,
} from "../../components/Icons";

interface LoginProps {
  initialTab?: "signin" | "signup";
}

export default function Login({ initialTab = "signin" }: LoginProps) {
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedTab = (searchParams.get("tab") as "signin" | "signup") || initialTab;

  const [activeTab, setActiveTab] = useState<"signin" | "signup">(requestedTab);

  // Sign In state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Sign Up state
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupConfirm, setSignupConfirm] = useState("");
  const [signupRole, setSignupRole] = useState("agent");
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (session.get()) return <Navigate to="/admin" replace />;

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { token } = await api.login(loginEmail, loginPassword);
      session.set(token);
      nav("/admin", { replace: true });
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSignup(e: FormEvent) {
    e.preventDefault();
    if (signupPassword.length < 8) {
      setError("Password must contain at least 8 characters");
      return;
    }
    if (signupPassword !== signupConfirm) {
      setError("Passwords do not match");
      return;
    }
    if (!agreeTerms) {
      setError("Please accept the Terms of Service to continue");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const { token } = await api.signup({
        email: signupEmail,
        password: signupPassword,
        full_name: signupName,
        role: signupRole,
      });
      session.set(token);
      nav("/admin", { replace: true });
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  const fillDemoAdmin = () => {
    setActiveTab("signin");
    setLoginEmail("admin@example.com");
    setLoginPassword("admin1234");
    setError("");
  };

  return (
    <div className="auth-viewport">
      {/* Container Card with Split-Screen Architecture */}
      <div className="auth-card-wrapper">
        {/* Left Form Section */}
        <div className="auth-form-column">
          {/* Top Brand Link */}
          <div className="auth-brand-nav">
            <Link to="/" className="auth-logo-badge">
              <span className="auth-logo-symbol">LC</span>
              <span className="auth-logo-text">LeadCRM</span>
            </Link>
            <Link to="/" className="auth-back-link">
              &larr; Back to overview
            </Link>
          </div>

          {/* Tab Selector */}
          <div className="auth-tab-group">
            <button
              type="button"
              className={`auth-tab-btn ${activeTab === "signin" ? "active" : ""}`}
              onClick={() => {
                setActiveTab("signin");
                setError("");
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab-btn ${activeTab === "signup" ? "active" : ""}`}
              onClick={() => {
                setActiveTab("signup");
                setError("");
              }}
            >
              Create Account
            </button>
          </div>

          {/* Form Header */}
          <div className="auth-header">
            <h2>{activeTab === "signin" ? "Welcome back" : "Get started with LeadCRM"}</h2>
            <p className="muted small">
              {activeTab === "signin"
                ? "Sign in to access your sales pipeline, inquiries, and customer 360 workspace."
                : "Create your staff account to join the enterprise CRM operations suite."}
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="auth-error-notice" role="alert">
              <span>{error}</span>
            </div>
          )}

          {/* Sign In Form */}
          {activeTab === "signin" ? (
            <form onSubmit={handleLogin} className="auth-form">
              <div className="auth-field">
                <label htmlFor="login-email">Work Email</label>
                <div className="auth-input-wrapper">
                  <span className="auth-input-icon"><MailIcon size={16} /></span>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="username"
                    placeholder="name@company.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <div className="auth-label-row">
                  <label htmlFor="login-password">Password</label>
                  <span className="small muted" style={{ cursor: "pointer" }} onClick={fillDemoAdmin}>
                    Use demo admin?
                  </span>
                </div>
                <div className="auth-input-wrapper">
                  <span className="auth-input-icon"><LockIcon size={16} /></span>
                  <input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button className="btn primary full-width" type="submit" disabled={busy}>
                {busy ? "Authenticating..." : "Sign in to Workspace"}
                <ArrowRightIcon size={15} style={{ marginLeft: "6px" }} />
              </button>

              {/* <div className="auth-demo-hint">
                <span>Quick demo credentials:</span>
                <button type="button" className="auth-quick-fill-btn" onClick={fillDemoAdmin}>
                  admin@example.com / admin1234
                </button>
              </div> */}
            </form>
          ) : (
            /* Sign Up Form */
            <form onSubmit={handleSignup} className="auth-form">
              <div className="auth-field">
                <label htmlFor="signup-name">Full Name</label>
                <div className="auth-input-wrapper">
                  <span className="auth-input-icon"><UserIcon size={16} /></span>
                  <input
                    id="signup-name"
                    type="text"
                    placeholder="Jane Doe"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="signup-email">Work Email</label>
                <div className="auth-input-wrapper">
                  <span className="auth-input-icon"><MailIcon size={16} /></span>
                  <input
                    id="signup-email"
                    type="email"
                    autoComplete="username"
                    placeholder="jane@enterprise.com"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="auth-field-grid">
                <div className="auth-field">
                  <label htmlFor="signup-password">Password</label>
                  <div className="auth-input-wrapper">
                    <span className="auth-input-icon"><LockIcon size={16} /></span>
                    <input
                      id="signup-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Min 8 characters"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <label htmlFor="signup-confirm">Confirm</label>
                  <div className="auth-input-wrapper">
                    <span className="auth-input-icon"><LockIcon size={16} /></span>
                    <input
                      id="signup-confirm"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Repeat password"
                      value={signupConfirm}
                      onChange={(e) => setSignupConfirm(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="signup-role">Workspace Role</label>
                <select
                  id="signup-role"
                  value={signupRole}
                  onChange={(e) => setSignupRole(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.6rem 0.8rem",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: "0.85rem",
                  }}
                >
                  <option value="agent">Sales Representative / Support Agent</option>
                  <option value="admin">Operations / CRM Administrator</option>
                </select>
              </div>

              <div className="auth-checkbox-row">
                <input
                  id="agree-terms"
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                />
                <label htmlFor="agree-terms" className="small muted">
                  I agree to the Enterprise Service Terms and Data Privacy Policy.
                </label>
              </div>

              <button className="btn primary full-width" type="submit" disabled={busy}>
                {busy ? "Creating Account..." : "Create Workspace Account"}
                <ArrowRightIcon size={15} style={{ marginLeft: "6px" }} />
              </button>
            </form>
          )}

          {/* Footer note */}
          <div className="auth-footer-security">
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#64748b", fontSize: "0.78rem" }}>
              <ShieldIcon size={14} /> 256-bit TLS Encrypted • SOC 2 Type II Certified
            </span>
          </div>
        </div>

        {/* Right Feature Showcase Banner (Desktop / Tablet) */}
        <div className="auth-showcase-column">
          <div className="auth-showcase-content">
            <div className="auth-showcase-tag">
              <SparklesIcon size={14} /> Next-Gen AI Customer Platform
            </div>

            <h3 className="auth-showcase-title">
              Automate inbound lead triage, inquiries, and customer 360 data.
            </h3>

            <p className="auth-showcase-desc">
              Connect marketing campaigns to revenue recognition with sub-second AI lead scoring, SLA routing, and one-click Web-to-Lead integration.
            </p>

            {/* Visual CRM Preview Card */}
            <div className="auth-mini-preview">
              <div className="auth-mini-preview-header">
                <span className="dot dot-red" />
                <span className="dot dot-amber" />
                <span className="dot dot-green" />
                <span className="auth-mini-preview-title">Real-time Lead Scoring Engine</span>
              </div>
              <div className="auth-mini-preview-body">
                <div className="auth-metric-item">
                  <div className="auth-metric-left">
                    <span className="auth-metric-name">Global Tech Ventures</span>
                    <span className="auth-metric-sub">Campaign: Q2 Enterprise Expansion</span>
                  </div>
                  <span className="pill grade-a">Grade A (94%)</span>
                </div>
                <div className="auth-metric-item">
                  <div className="auth-metric-left">
                    <span className="auth-metric-name">Apex Innovations</span>
                    <span className="auth-metric-sub">Web-to-Lead Direct Submission</span>
                  </div>
                  <span className="pill grade-b">Grade B (76%)</span>
                </div>
                <div className="auth-metric-item">
                  <div className="auth-metric-left">
                    <span className="auth-metric-name">Beacon Retail Labs</span>
                    <span className="auth-metric-sub">Inquiry SLA: &lt; 2h Remaining</span>
                  </div>
                  <span className="pill grade-c">Urgent SLA</span>
                </div>
              </div>
            </div>

            <div className="auth-checklist">
              <div className="auth-check-item">
                <span className="auth-check-icon"><CheckIcon size={12} /></span>
                <span>Sales, Service, and Marketing clouds unified in one single platform</span>
              </div>
              <div className="auth-check-item">
                <span className="auth-check-icon"><CheckIcon size={12} /></span>
                <span>Instant embeddable Web-to-Lead HTML generation</span>
              </div>
              <div className="auth-check-item">
                <span className="auth-check-icon"><CheckIcon size={12} /></span>
                <span>Automated AI lead grading with customer sentiment tracking</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
