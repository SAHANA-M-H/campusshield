/**
 * ocr.js — POST /ocr/extract
 *
 * Accepts a file upload and returns extracted text.
 * Proxies to FastAPI when FASTAPI_URL is configured.
 * Falls back to a stub response so the dashboard doesn't crash.
 */

const express = require("express");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.post("/ocr/extract", protect, async (req, res) => {
  // Proxy to FastAPI OCR service if available
  if (process.env.FASTAPI_URL) {
    try {
      // Re-stream the multipart body to FastAPI
      const upstream = await fetch(`${process.env.FASTAPI_URL}/ocr/extract`, {
        method: "POST",
        headers: {
          Authorization: req.headers.authorization || "",
          // Don't set Content-Type — let fetch set it with the boundary for multipart
        },
        body: req, // pipe the raw request
        duplex: "half",
        signal: AbortSignal.timeout(30000),
      });
      const data = await upstream.json();
      return res.status(upstream.status).json(data);
    } catch {
      // Fall through
    }
  }

  // Stub response when no FastAPI is available
  return res.json({
    status: "ok",
    data: {
      extracted_text: "[OCR not available — connect FastAPI service or set FASTAPI_URL]",
      risk_score: 0,
      final_risk_level: "LOW",
      ml_is_scam: false,
      ml_scam_probability: 0,
      behavior_warnings: [],
      domain_warnings: [],
      email_warnings: [],
      whois_warnings: [],
      urls_found: [],
      model_version: "stub",
      company_inferred: "Unknown",
      company_verification_status: "UNKNOWN",
      security_risk_score: 0,
      security: { phishing: false },
    },
  });
});

module.exports = router;
