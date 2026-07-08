const mongoose = require("mongoose");

const scanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    inputType: { type: String, enum: ["text", "screenshot", "pdf"], default: "text" },
    riskScore: { type: Number, min: 0, max: 100, default: 0 },
    riskLevel: { type: String, enum: ["LOW", "MEDIUM", "HIGH"], default: "LOW" },
    processedText: { type: String, default: "" },
    // Enhanced fields for complete history storage
    originalText: { type: String, default: "" },
    extractedText: { type: String, default: "" },
    companyName: { type: String, default: "CampusShield Scan" },
    roleOrTitle: { type: String, default: "" },
    summary: { type: String, default: "" },
    reasons: [{ type: String }],
    urlsFound: [{ type: String }],
    behaviorWarnings: [{ type: String }],
    domainWarnings: [{ type: String }],
    emailWarnings: [{ type: String }],
    whoisWarnings: [{ type: String }],
    modelVersion: { type: String, default: "n/a" },
    mlIsScam: { type: Boolean, default: false },
    mlProbability: { type: Number, default: 0 },
    companyInferred: { type: String, default: "Unknown" },
    companyVerificationStatus: { type: String, default: "UNKNOWN" },
    securityRiskScore: { type: Number, default: 0 },
    phishing: { type: Boolean, default: false },
    metrics: [{ type: Number }],
    finalRiskLevel: { type: String, enum: ["LOW", "MEDIUM", "HIGH"], default: "LOW" },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Scan", scanSchema);
