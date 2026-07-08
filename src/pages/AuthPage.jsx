import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { cacheAuthenticatedUser } from "../lib/supabaseClient";

const API_URL = (import.meta.env.VITE_BACKEND_URL || "http://localhost:5000").replace(/\/+$/, "");

const panelStyle = {
  background: "linear-gradient(160deg, rgba(255,255,255,0.98), rgba(248,249,253,0.96))",
  border: "1px solid rgba(207,214,230,0.95)",
  boxShadow: "0 14px 30px rgba(69, 83, 109, 0.12)",
};
const inputStyle = {
  background: "#ffffff",
  color: "#21293c",
  border: "1px solid rgba(166,177,200,0.85)",
};

export default function AuthPage() {
  const [mode, setMode]     = useState("login");
  const [loading, setLoading] = useState(false);
  const [form, setForm]     = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError]   = useState("");
  const [info, setInfo]     = useState("");
  const navigate  = useNavigate();
  const location  = useLocation();

  useEffect(() => {
    setMode(location.pathname === "/register" ? "register" : "login");
  }, [location.pathname]);

  // If already logged in, skip to dashboard
  useEffect(() => {
    if (localStorage.getItem("campusshield-token")) {
      navigate("/dashboard", { replace: true });
    }
  }, [navigate]);

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    // ── Validation ──────────────────────────────────────────
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
    if (!form.email.trim() || !form.password) {
      setError("Email and password are required.");
      return;
    }
    if (!emailValid) {
      setError("Please enter a valid email address.");
      return;
    }
    if (mode === "register") {
      if (!form.name.trim()) { setError("Name is required."); return; }
      if (form.password.length < 6) { setError("Password must be at least 6 characters."); return; }
      if (form.password !== form.confirm) { setError("Passwords do not match."); return; }
    }

    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body = mode === "login"
        ? { email: form.email.trim(), password: form.password }
        : { name: form.name.trim(), email: form.email.trim(), password: form.password };

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data?.message || data?.error || `${mode === "login" ? "Login" : "Registration"} failed.`);
        return;
      }

      // ── Success ────────────────────────────────────────────
      if (data.token) {
        localStorage.setItem("campusshield-token", data.token);
      }
      if (data.user) {
        cacheAuthenticatedUser(data.user);
      }

      if (mode === "register") {
        setInfo("Account created! Redirecting…");
      }

      setTimeout(() => navigate("/dashboard", { replace: true }), 300);
    } catch (err) {
      setError(
        err.message?.includes("fetch")
          ? `Cannot connect to backend at ${API_URL}. Make sure the server is running.`
          : err.message || "An unexpected error occurred.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-vh-100 app-page-bg">
      <Navbar />
      <div className="container-xl" style={{ paddingTop: "88px", paddingBottom: "34px" }}>
        <Link
          to="/"
          className="btn btn-outline-light rounded-3 px-3 py-2 mb-4"
          style={{ borderColor: "#5c4fbe", color: "#5c4fbe" }}
        >
          ← Back to Home
        </Link>

        <div className="row g-4">
          {/* Left panel */}
          <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="col-lg-6">
            <div className="card h-100 rounded-3" style={panelStyle}>
              <div className="card-body p-4 p-md-5">
                <p className="text-uppercase mb-3" style={{ color: "#5c4fbe", letterSpacing: "0.08em" }}>
                  Welcome to CampusShield
                </p>
                <h1 className="display-5 fw-bold mb-3" style={{ color: "#21293c" }}>
                  Protect your career search
                </h1>
                {mode === "login" ? (
                  <p className="fs-5 mb-4" style={{ color: "#5b6883", lineHeight: 1.5 }}>
                    Sign in to analyze suspicious job offers, store your reports, and track scam patterns over time.
                  </p>
                ) : (
                  <>
                    <p className="fs-5 mb-4" style={{ color: "#5b6883", lineHeight: 1.5 }}>
                      Create your account to start scanning suspicious offers with one secure dashboard.
                    </p>
                    <div className="alert py-3 rounded-3 border-0 mb-2" style={{ background: "#eefffd", color: "#2a3039" }}>
                      ✅ Scan history in one place
                    </div>
                    <div className="alert py-3 rounded-3 border-0 mb-2" style={{ background: "#fff6ee", color: "#2a3039" }}>
                      ⚡ Actionable risk insights
                    </div>
                  </>
                )}

                <div className="mt-4 p-3 rounded-3" style={{ background: "#f0f4ff", border: "1px solid #d0d8f0" }}>
                  <p className="mb-1 small fw-bold" style={{ color: "#21293c" }}>Demo credentials</p>
                  <p className="mb-0 small" style={{ color: "#5b6883" }}>
                    Admin: <code>admin@example.com</code> / <code>Admin@123</code>
                  </p>
                  <p className="mb-0 small" style={{ color: "#5b6883" }}>
                    User: <code>user@example.com</code> / <code>User@123</code>
                  </p>
                </div>
              </div>
            </div>
          </motion.section>

          {/* Right panel — form */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="col-lg-6"
          >
            <div className="card rounded-3" style={panelStyle}>
              <div className="card-body p-4 p-md-5">
                {/* Tab switcher */}
                <div className="btn-group w-100 mb-4" role="group">
                  {["login", "register"].map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => { setMode(tab); setError(""); setInfo(""); }}
                      className={`btn py-2 ${tab === "login" ? "rounded-start-3" : "rounded-end-3"}`}
                      style={{
                        background: mode === tab ? "linear-gradient(135deg,#5c4fbe,#7366d8)" : "#fff",
                        color: mode === tab ? "#fff" : "#5c4fbe",
                        border: "1px solid #5c4fbe",
                        fontWeight: 600,
                        textTransform: "capitalize",
                      }}
                    >
                      {tab === "login" ? "Login" : "Register"}
                    </button>
                  ))}
                </div>

                <form onSubmit={onSubmit} className="d-grid gap-3">
                  {mode === "register" && (
                    <div>
                      <label className="form-label mb-1" style={{ color: "#21293c" }}>Name</label>
                      <input
                        type="text"
                        value={form.name}
                        onChange={update("name")}
                        placeholder="Your full name"
                        required
                        className="form-control rounded-3 py-3"
                        style={inputStyle}
                      />
                    </div>
                  )}

                  <div>
                    <label className="form-label mb-1" style={{ color: "#21293c" }}>Email</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={update("email")}
                      placeholder="Enter email"
                      required
                      className="form-control rounded-3 py-3"
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label className="form-label mb-1" style={{ color: "#21293c" }}>
                      {mode === "register" ? "Create Password" : "Password"}
                    </label>
                    <input
                      type="password"
                      value={form.password}
                      onChange={update("password")}
                      placeholder={mode === "register" ? "Min. 6 characters" : "Enter password"}
                      required
                      className="form-control rounded-3 py-3"
                      style={inputStyle}
                    />
                  </div>

                  {mode === "register" && (
                    <div>
                      <label className="form-label mb-1" style={{ color: "#21293c" }}>Confirm Password</label>
                      <input
                        type="password"
                        value={form.confirm}
                        onChange={update("confirm")}
                        placeholder="Re-enter password"
                        required
                        className="form-control rounded-3 py-3"
                        style={inputStyle}
                      />
                    </div>
                  )}

                  {error && (
                    <div className="alert alert-danger py-2 mb-0 rounded-3 small">{error}</div>
                  )}
                  {info && (
                    <div className="alert alert-success py-2 mb-0 rounded-3 small">{info}</div>
                  )}

                  <button
                    type="submit"
                    className="btn rounded-3 py-3"
                    style={{
                      background: "linear-gradient(135deg,#5c4fbe,#7366d8)",
                      color: "#fff",
                      fontWeight: 700,
                    }}
                    disabled={loading}
                  >
                    {loading
                      ? "Processing…"
                      : mode === "login"
                      ? "Sign In"
                      : "Create Account"}
                  </button>
                </form>
              </div>
            </div>
          </motion.section>
        </div>
      </div>
      <Footer />
    </div>
  );
}
