/**
 * server.js — CampusShield Express Backend
 *
 * Serves all endpoints the Vite frontend calls:
 *   GET  /api/health
 *   POST /api/auth/register
 *   POST /api/auth/login
 *   GET  /api/auth/me
 *   POST /analyze
 *   POST /ocr/extract
 *   GET  /api/history
 *   POST /api/history
 */

require("dotenv").config();

const express = require("express");
const cors    = require("cors");
const mongoose = require("mongoose");

const authRoutes    = require("./routes/auth");
const analyzeRoutes = require("./routes/analyze");
const historyRoutes = require("./routes/history");
const ocrRoutes     = require("./routes/ocr");
const { seedDemoUsers } = require("./config/seed");

const app  = express();
const PORT = process.env.PORT || 5000;

// ── CORS ──────────────────────────────────────────────────────
const allowedOrigins = (
  process.env.CORS_ORIGINS || "http://localhost:3000,http://localhost:5173"
)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);           // curl / Postman
      if (allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error(`CORS: '${origin}' not allowed`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ── Body parsers ──────────────────────────────────────────────
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));

// ── Health ────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  });
});

// Also respond on /health (FastAPI compat)
app.get("/health", (_req, res) => res.json({ status: "ok" }));

// ── Routes ────────────────────────────────────────────────────
app.use("/api/auth",  authRoutes);
app.use("/api",       historyRoutes);   // GET/POST /api/history
app.use("/",          analyzeRoutes);   // POST /analyze
app.use("/",          ocrRoutes);       // POST /ocr/extract

// ── 404 ───────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
});

// ── Error handler ─────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error("[ERROR]", err.message);
  res.status(err.status || 500).json({ message: err.message || "Internal server error" });
});

// ── Startup ───────────────────────────────────────────────────
async function start() {
  const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/campusshield";

  try {
    await mongoose.connect(mongoUri);
    console.log("✅ MongoDB connected");
    await seedDemoUsers();
  } catch (err) {
    console.warn("⚠️  MongoDB unavailable:", err.message);
    console.warn("   Auth & history endpoints need MongoDB. Health + analyze still work.");
  }

  app.listen(PORT, () => {
    console.log(`\n🚀 CampusShield backend → http://localhost:${PORT}`);
    console.log(`   Health:   http://localhost:${PORT}/api/health`);
    console.log(`   Login:    POST http://localhost:${PORT}/api/auth/login`);
    console.log(`   Register: POST http://localhost:${PORT}/api/auth/register`);
    console.log(`   Analyze:  POST http://localhost:${PORT}/analyze`);
    console.log(`   CORS:     ${allowedOrigins.join(", ")}\n`);
  });
}
start();
