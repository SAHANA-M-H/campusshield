/**
 * history.js — GET /api/history
 *
 * Returns scan history for the authenticated user.
 * History is stored in MongoDB via the Scan model.
 */

const express = require("express");
const { protect } = require("../middleware/auth");
const Scan = require("../models/Scan");

const router = express.Router();

// GET /api/history?limit=50
router.get("/history", protect, async (req, res) => {
  try {
    const limit = Math.max(1, Math.min(500, parseInt(req.query.limit || "100", 10)));
    const scans = await Scan.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.json({ scans });
  } catch (err) {
    console.error("[history]", err);
    return res.status(500).json({ message: "Failed to fetch history" });
  }
});

// POST /api/history — save a scan result
router.post("/history", protect, async (req, res) => {
  try {
    const {
      inputType,
      riskScore,
      riskLevel,
      processedText,
      originalText,
      extractedText,
      companyName,
      roleOrTitle,
      summary,
      reasons,
      urlsFound,
      behaviorWarnings,
      domainWarnings,
      emailWarnings,
      whoisWarnings,
      modelVersion,
      mlIsScam,
      mlProbability,
      companyInferred,
      companyVerificationStatus,
      securityRiskScore,
      phishing,
      metrics,
      finalRiskLevel,
    } = req.body;

    const scan = await Scan.create({
      userId: req.user._id,
      inputType: inputType || "text",
      riskScore: Number(riskScore) || 0,
      riskLevel: riskLevel || "LOW",
      processedText: String(processedText || "").slice(0, 2000),
      originalText: String(originalText || "").slice(0, 5000),
      extractedText: String(extractedText || "").slice(0, 5000),
      companyName: companyName || "CampusShield Scan",
      roleOrTitle: String(roleOrTitle || "").slice(0, 200),
      summary: String(summary || "").slice(0, 500),
      reasons: Array.isArray(reasons) ? reasons : [],
      urlsFound: Array.isArray(urlsFound) ? urlsFound : [],
      behaviorWarnings: Array.isArray(behaviorWarnings) ? behaviorWarnings : [],
      domainWarnings: Array.isArray(domainWarnings) ? domainWarnings : [],
      emailWarnings: Array.isArray(emailWarnings) ? emailWarnings : [],
      whoisWarnings: Array.isArray(whoisWarnings) ? whoisWarnings : [],
      modelVersion: modelVersion || "n/a",
      mlIsScam: Boolean(mlIsScam),
      mlProbability: Number(mlProbability) || 0,
      companyInferred: companyInferred || "Unknown",
      companyVerificationStatus: companyVerificationStatus || "UNKNOWN",
      securityRiskScore: Number(securityRiskScore) || 0,
      phishing: Boolean(phishing),
      metrics: Array.isArray(metrics) ? metrics : [],
      finalRiskLevel: finalRiskLevel || calculateRiskLevel(Number(riskScore) || 0),
    });
    return res.status(201).json({ scan });
  } catch (err) {
    console.error("[history save]", err);
    return res.status(500).json({ message: "Failed to save scan" });
  }
});

module.exports = router;
