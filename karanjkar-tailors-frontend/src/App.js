import { useEffect, useMemo, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import api, { AUTH_TOKEN_KEY, AUTH_USER_KEY, getApiError } from "./api";
import AddCustomer from "./components/AddCustomer";
import CustomerList from "./components/CustomerList";
import Orders from "./components/Orders";
import Measurment from "./components/Measurment";
import Dashboard from "./components/Dashboard";
import Billing from "./components/Billing";
import "./App.css";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: "speedometer2" },
  { to: "/customers", label: "Customers", icon: "people" },
  { to: "/measurements", label: "Measurements", icon: "rulers" },
  { to: "/orders", label: "Orders", icon: "scissors" },
  { to: "/billing", label: "Billing & Invoices", icon: "receipt" },
  { to: "/payments", label: "Payments", icon: "cash-coin" },
  { to: "/reports", label: "Reports", icon: "bar-chart-line" },
  { to: "/settings", label: "Settings", icon: "gear" }
];

function CustomersPage() {
  return (
    <>
      <AddCustomer />
      <CustomerList />
    </>
  );
}

function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!form.username.trim() || !form.password) {
      setError("Username and password are required.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const res = await api.post("/auth/login", {
        username: form.username.trim(),
        password: form.password
      });
      if (!res?.data?.success) {
        setError("Invalid login response. Please try again.");
        return;
      }
      const token = res?.data?.token;
      const user = res?.data?.user || { username: form.username.trim() };
      if (!token) {
        setError("Login token missing. Please check backend auth response.");
        return;
      }
      onLogin({ token, user });
      alert("Login successful");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(getApiError(err, "Login failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap d-flex align-items-center justify-content-center">
      <div className="card auth-card shadow-sm">
        <div className="card-body p-4 p-md-5">
          <div className="brand-lockup mb-3"><img className="brand-logo brand-logo-login" src={`${process.env.PUBLIC_URL}/assets/kt-logo.jpg`} alt="Karanjkar Tailors logo" /><div><h3 className="app-title mb-1">Karanjkar Tailors</h3><p className="text-muted mb-4">Sign in to manage customers, orders, measurements, and billing.</p></div></div>

          {error && <div className="alert alert-danger py-2">{error}</div>}

          <form className="d-grid gap-3" onSubmit={submit}>
            <div>
              <label className="form-label">Username</label>
              <input
                className="form-control"
                autoComplete="username"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </div>
            <div>
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-control"
                autoComplete="current-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function AppLayout({ onLogout, username }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const linkClass = ({ isActive }) =>
    `admin-nav-link nav-link d-flex flex-column align-items-start rounded-3 border px-3 py-2 ${
      isActive ? "active" : "text-body"
    }`;

  const pageTitle = useMemo(() => {
    if (location.pathname.startsWith("/settings")) return "Settings";
    if (location.pathname.startsWith("/payments")) return "Payments";
    if (location.pathname.startsWith("/reports")) return "Reports";
    if (location.pathname.startsWith("/billing")) return "Billing & Invoices";
    if (location.pathname.startsWith("/customers")) return "Customers";
    if (location.pathname.startsWith("/orders")) return "Orders";
    if (location.pathname.startsWith("/measurements")) return "Measurements";
    return "Dashboard";
  }, [location.pathname]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const submitGlobalSearch = (event) => {
    event.preventDefault();
    const query = globalSearch.trim();
    if (!query) return;
    const isOrderSearch = query.startsWith("#") || /^order\s*:/i.test(query) || /^\d+$/.test(query);
    navigate(`${isOrderSearch ? "/orders" : "/customers"}?search=${encodeURIComponent(query.replace(/^#|^order\s*:/i, ""))}`);
  };

  return (
    <div className="app-shell">
      <div className={`sidebar-backdrop ${sidebarOpen ? "show" : ""}`} onClick={() => setSidebarOpen(false)} />
      <div className={`container-fluid app-container py-3 py-lg-4 ${sidebarCollapsed ? "sidebar-is-collapsed" : ""}`}>
        <header className="app-topbar card section-card shadow-sm">
          <div className="card-body d-flex justify-content-between align-items-center gap-3 py-3">
            <div className="topbar-start">
              <button type="button" className="btn sidebar-toggle d-lg-none" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><i className="bi bi-list" /></button>
              <button type="button" className="btn sidebar-toggle d-none d-lg-inline-flex" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} aria-label="Toggle sidebar"><i className="bi bi-list" /></button>
              <form className="global-search" onSubmit={submitGlobalSearch}><i className="bi bi-search"/><input type="search" placeholder="Search customers, orders..." value={globalSearch} onChange={(event) => setGlobalSearch(event.target.value)} aria-label="Search customers or orders"/><button type="submit" aria-label="Submit search"><i className="bi bi-arrow-right"/></button></form>
            </div>
            <div className="topbar-actions">
              <button type="button" className="btn notification-button" onClick={() => navigate("/orders")} title="View orders" aria-label="View notifications and deliveries"><i className="bi bi-bell" /></button>
              <span className="user-chip"><span className="user-avatar">{(username || "A").slice(0, 1).toUpperCase()}</span><span className="user-copy"><strong>{username || "Admin"}</strong><small>Administrator</small></span><i className="bi bi-chevron-down user-caret"/></span>
            </div>
          </div>
        </header>

        <div className="admin-layout">
          <aside className={`admin-sidebar card section-card ${sidebarOpen ? "open" : ""} ${sidebarCollapsed ? "collapsed" : ""}`}>
            <div className="card-body p-0">
              <div className="sidebar-brand-row">
                <NavLink to="/dashboard" className="brand-lockup sidebar-brand"><img className="brand-logo" src={`${process.env.PUBLIC_URL}/assets/kt-logo.jpg`} alt="Karanjkar Tailors" /><span className="brand-copy"><strong>Karanjkar</strong><small>TAILORS ATELIER</small></span></NavLink>
                <button type="button" className="sidebar-collapse btn btn-sm" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} aria-label="Collapse sidebar"><i className={`bi ${sidebarCollapsed ? "bi-layout-sidebar-inset" : "bi-layout-sidebar"}`} /></button>
              </div>
              <div className="sidebar-section-label">WORKSPACE</div>
              <nav className="nav flex-column sidebar-nav">
                {NAV_ITEMS.map((item) => (
                  <NavLink key={item.to} to={item.to} className={linkClass}>
                    <i className={`bi bi-${item.icon} nav-icon`} aria-hidden="true" /><span className="nav-label">{item.label}</span>
                  </NavLink>
                ))}
              </nav>
              <div className="sidebar-footer"><div className="sidebar-account"><span className="user-avatar">{(username || "A").slice(0, 1).toUpperCase()}</span><span className="account-copy"><strong>{username || "Administrator"}</strong><small>Administrator</small></span><button type="button" className="logout-button" onClick={onLogout} aria-label="Log out" title="Log out"><i className="bi bi-box-arrow-right" /></button></div></div>
            </div>
          </aside>

          <main className="admin-main" key={location.pathname}>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard username={username} />} />
              <Route path="/billing" element={<Billing />} />
              <Route path="/invoices" element={<Billing />} />
              <Route path="/payments" element={<Billing />} />
              <Route path="/settings" element={<Billing settingsOnly />} />
              <Route path="/reports" element={<Dashboard username={username} />} />
              <Route path="/customers" element={<CustomersPage />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/measurements" element={<Measurment />} />
              <Route
                path="*"
                element={
                  <div className="card section-card shadow-sm">
                    <div className="card-body text-center py-5">
                      <h4 className="mb-2">Page Not Found</h4>
                      <p className="text-muted mb-3">The page you are looking for does not exist.</p>
                      <NavLink to="/dashboard" className="btn btn-primary">Go to Dashboard</NavLink>
                    </div>
                  </div>
                }
              />
            </Routes>
          </main>
        </div>
        <footer className="app-footer"><span>© {new Date().getFullYear()} Karanjkar Tailors. All rights reserved.</span><span className="footer-thread"><i className="bi bi-scissors"/></span><span>Stitching your style, one detail at a time.</span></footer>
      </div>
    </div>
  );
}

function App() {
  const [auth, setAuth] = useState(() => {
    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      const rawUser = localStorage.getItem(AUTH_USER_KEY);
      const user = rawUser ? JSON.parse(rawUser) : null;
      return token ? { token, user } : null;
    } catch (_err) {
      return null;
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", "light");
  }, []);

  useEffect(() => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      api.defaults.headers.common.Authorization = `Bearer ${token}`;
    } else {
      delete api.defaults.headers.common.Authorization;
    }
  }, []);

  const setAuthState = (payload) => {
    setAuth(payload);
    if (payload) {
      localStorage.setItem(AUTH_TOKEN_KEY, payload.token);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(payload.user || null));
      api.defaults.headers.common.Authorization = `Bearer ${payload.token}`;
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
      delete api.defaults.headers.common.Authorization;
    }
  };

  const onLogout = () => {
    setAuthState(null);
    alert("Logout successful");
  };
  return (
    <Routes>
      <Route
        path="/login"
        element={
          auth ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <LoginPage onLogin={setAuthState} />
          )
        }
      />
      <Route
        path="/*"
        element={
          auth ? (
            <AppLayout
              onLogout={onLogout}
              username={auth?.user?.username}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
    </Routes>
  );
}

export default App;
