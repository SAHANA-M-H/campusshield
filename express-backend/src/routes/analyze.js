/**
 * analyze.js — POST /analyze
 *
 * Accepts { text } and returns a risk analysis result.
 * Uses a rule-based scorer so the dashboard works without the Python ML service.
 * When FASTAPI_URL is set the request is proxied there instead.
 */

const express = require("express");
const { protect } = require("../middleware/auth");

const router = express.Router();

// ── Enhanced aggressive risk scorer ────────────────────────────
const HIGH_RISK_PATTERNS = [
  // Payment and fee related
  /pay.*fee|fee.*pay|registration fee|processing fee|training fee|security deposit|application fee/i,
  /send.*money|wire transfer|western union|bitcoin|crypto|gift card|paytm|phonepe|gpay/i,
  /pay.*before|pay.*advance|pay.*upfront|advance.*payment|upfront.*payment/i,
  /money.*transfer|transfer.*money|send.*cash|cash.*deposit/i,
  
  // Unrealistic income claims
  /work from home.*earn|earn.*\$\d{3,}|\$\d{3,}.*daily|\$\d{3,}.*weekly/i,
  /earn.*per.*day|daily.*earning|weekly.*earning|monthly.*earning.*\$\d{3,}/i,
  /no experience.*required.*\$\d{3,}|immediate.*hiring.*\$\d{3,}|high.*salary.*no.*experience/i,
  /earn.*from.*home|work.*from.*home.*high.*pay|remote.*high.*salary/i,
  
  // Urgency and pressure tactics
  /urgent.*hiring|immediate.*joining|limited.*seats|limited.*openings|limited.*spots/i,
  /act.*fast|limited.*time|don't.*miss|opportunity.*knocking|last.*date|closing.*soon/i,
  /immediate.*start|join.*immediately|start.*immediately|today.*joining/i,
  /hurry.*up|only.*few.*left|spots.*filling.*fast|first.*come.*first.*serve/i,
  
  // Suspicious communication methods
  /personal.*gmail|yahoo\.com.*recruiter|hr.*@gmail\.com|recruiter.*@gmail\.com/i,
  /whatsapp.*interview|telegram.*job|signal.*interview|telegram.*recruiter/i,
  /interview.*whatsapp|interview.*telegram|chat.*interview|messaging.*interview/i,
  /gmail\.com.*hr|gmail\.com.*recruitment|yahoo\.com.*careers/i,
  
  // Personal and financial information requests
  /ssn|social security|bank account.*number|credit card|pan card|aadhaar card/i,
  /document.*verification|identity.*verification|background.*check.*fee/i,
  /share.*bank|bank.*details|account.*details|ifsc.*code|account.*number/i,
  /upload.*id|id.*proof|identity.*proof|kyc.*verification/i,
  
  // Fake offer and certificate related
  /offer.*letter.*fee|onboarding.*fee|training.*cost|internship.*fee/i,
  /certificate.*fee|degree.*fee|diploma.*fee|certification.*fee/i,
  /offer.*letter.*without.*interview|offer.*without.*interview|instant.*offer/i,
  /guaranteed.*offer|guaranteed.*job|guaranteed.*placement|guaranteed.*internship/i,
  /fake.*certificate|fake.*offer|fake.*experience|experience.*certificate/i,
  /buy.*certificate|purchase.*certificate|get.*certificate.*without.*work/i,
  
  // Technical and suspicious patterns
  /click.*link|download.*app|install.*software|download.*software/i,
  /congratulations.*selected|you.*have.*been.*selected|final.*round/i,
  /you.*are.*selected|selected.*candidate|congrats.*selected/i,
  / internship.*certificate|experience.*letter|relieving.*letter.*without.*working/i,
  
  // Specific scam patterns
  /data.*entry.*job|typing.*job|copy.*paste.*job|ad.*posting.*job/i,
  /earn.*by.*watching|earn.*by.*clicking|earn.*by.*sharing|earn.*by.*liking/i,
  /investment.*required|invest.*and.*earn|investment.*opportunity/i,
  /mlm|multi.*level|network.*marketing|pyramid.*scheme|referral.*earning/i,
  
  // Red flag phrases
  /too.*good.*to.*be.*true|easy.*money|quick.*money|fast.*money/i,
  /no.*interview.*required|no.*background.*check|no.*verification/i,
  /work.*from.*phone|work.*from.*mobile|mobile.*job/i,
  /part.*time.*high.*salary|part.*time.*\$\d{3,}|hourly.*\$\d{2,}/i,
];

const MEDIUM_RISK_PATTERNS = [
  /limited.*seats|limited.*openings|few.*spots|only.*\d+.*spots/i,
  /apply.*immediately|respond.*today|urgent.*application|apply.*now/i,
  /high.*salary|guaranteed.*income|fixed.*salary.*\$\d{3,}/i,
  /no.*interview|direct.*selection|instant.*offer|instant.*joining/i,
  /work.*flexible.*hours.*home|remote.*work.*high.*pay|work.*from.*home/i,
  /startup.*environment|fast.*growing.*company|growing.*startup/i,
  /unpaid.*internship|paid.*training|stipend.*provided|unpaid.*training/i,
  /freshers.*welcome|entry.*level.*position|fresher.*job|no.*experience/i,
  /new.*opening|new.*vacancy|immediate.*vacancy|urgent.*vacancy/i,
  /remote.*internship|online.*internship|virtual.*internship|work.*from.*home.*internship/i,
  /certificate.*provided|experience.*letter|internship.*certificate/i,
  /free.*training|free.*course|free.*certification|free.*internship/i,
];

const LOW_RISK_PATTERNS = [
  /official.*careers|company.*website|campus.*placement|official.*website/i,
  /hr.*@|recruitment.*@|careers.*@|jobs.*@/i,
  /interview.*scheduled|technical.*round|aptitude.*test|hr.*round/i,
  /multiple.*rounds|selection.*process|screening.*process|interview.*process/i,
  /company.*email|corporate.*email|official.*email|professional.*email/i,
  /campus.*recruitment|college.*placement|university.*placement/i,
  /linkedin|official.*linkedin|company.*linkedin/i,
];
const URL_PATTERN = /https?:\/\/[^\s]+/gi;

function scoreText(text) {
  const urls = text.match(URL_PATTERN) || [];
  let score = 0;
  const behaviorWarnings = [];
  const domainWarnings = [];
  const emailWarnings = [];

  // Enhanced scoring with higher sensitivity
  for (const p of HIGH_RISK_PATTERNS) {
    if (p.test(text)) {
      score += 25; // Increased from 30 to 25 but patterns are more comprehensive
      const warning = p.source.replace(/\\./g, ".").split("|")[0].replace(/\\/g, "").slice(0, 60);
      behaviorWarnings.push(warning);
    }
  }
  
  for (const p of MEDIUM_RISK_PATTERNS) {
    if (p.test(text)) {
      score += 15; // Increased from 20 to 15 for more balanced scoring
      const warning = p.source.replace(/\\./g, ".").split("|")[0].replace(/\\/g, "").slice(0, 60);
      behaviorWarnings.push(warning);
    }
  }
  
  for (const p of LOW_RISK_PATTERNS) {
    if (p.test(text)) {
      score -= 5; // Reduced penalty from 10 to 5 to avoid false negatives
      behaviorWarnings.push(`Legitimate indicator: ${p.source.replace(/\\./g, ".").split("|")[0].replace(/\\/g, "").slice(0, 40)}`);
    }
  }

  // Enhanced URL checks
  for (const url of urls) {
    if (/bit\.ly|tinyurl|shorturl|goo\.gl|t\.co/i.test(url)) {
      score += 20; // Increased from 15
      domainWarnings.push(`Shortened URL detected: ${url}`);
    }
    if (/\.(tk|ml|ga|cf|gq|cc|xyz|top|loan|win|click|download)\//i.test(url)) {
      score += 15; // Increased from 10
      domainWarnings.push(`Suspicious TLD in URL: ${url}`);
    }
    if (/free|bonus|cheap|discount|prize|winner|lottery/i.test(url)) {
      score += 10;
      domainWarnings.push(`Suspicious keywords in URL: ${url}`);
    }
  }

  // Email pattern detection
  const emailPattern = /[\w\.-]+@[\w\.-]+\.\w+/g;
  const emails = text.match(emailPattern) || [];
  for (const email of emails) {
    if (/@(gmail|yahoo|hotmail|outlook|rediffmail)\.com/i.test(email) && 
        /(hr|recruiter|job|career|offer|internship|placement|company|corporate)/i.test(text)) {
      score += 15;
      emailWarnings.push(`Personal email for professional communication: ${email}`);
    }
  }

  // Fake certificate detection patterns
  if (/certificate|offer.*letter|experience.*letter|internship.*certificate/i.test(text)) {
    // Check for certificate-related red flags
    if (/without.*interview|without.*work|no.*interview|no.*experience|immediate|instant/i.test(text)) {
      score += 30;
      behaviorWarnings.push("Certificate/offer without proper interview or work process");
    }
    if (/fee|payment|pay|charge|cost|price|buy|purchase/i.test(text)) {
      score += 25;
      behaviorWarnings.push("Monetary transaction requested for certificate/offer");
    }
    if (/guaranteed|sure|certain|definite|assured/i.test(text)) {
      score += 20;
      behaviorWarnings.push("Guaranteed certificate/offer claims");
    }
  }

  // Additional aggressive checks
  const textLower = text.toLowerCase();
  
  // Check for multiple urgency indicators
  const urgencyCount = (textLower.match(/urgent|immediate|hurry|fast|quick|limited|soon|today|now/g) || []).length;
  if (urgencyCount >= 3) {
    score += 15;
    behaviorWarnings.push("Multiple urgency indicators detected");
  }

  // Check for money/financial mentions
  const moneyCount = (textLower.match(/pay|fee|money|cash|payment|deposit|transfer|invest|salary|income|earn|₹|\$|€|£/g) || []).length;
  if (moneyCount >= 4) {
    score += 20;
    behaviorWarnings.push("Multiple financial terms detected");
  }

  // Check for suspicious document mentions
  if (/fake|copy|duplicate|edit|modify|change|alter|create|generate|make.*certificate/i.test(text)) {
    score += 25;
    behaviorWarnings.push("Suspicious document creation/modification language");
  }

  // Ensure minimum baseline risk for unsolicited offers
  if (/offer|congratulations|selected|hired|appointed|placed/i.test(text) && 
      !/(interview|screening|selection.*process|campus.*recruitment|official.*company)/i.test(text)) {
    score += 20;
    behaviorWarnings.push("Unsolicited offer without proper recruitment process");
  }

  score = Math.min(100, Math.max(0, score));
  
  // Lowered thresholds for more sensitive detection
  const riskLevel = score >= 30 ? "HIGH" : score >= 15 ? "MEDIUM" : "LOW";
  const mlProbability = Math.round(score) / 100;

  return {
    risk_score: score,
    final_risk_level: riskLevel,
    ml_is_scam: score >= 30, // Lowered from 40
    ml_scam_probability: mlProbability,
    behavior_warnings: behaviorWarnings,
    domain_warnings: domainWarnings,
    email_warnings: emailWarnings,
    whois_warnings: [],
    urls_found: urls,
    processed_text: text.slice(0, 500),
    model_version: "express-rule-v2-enhanced",
    company_inferred: "Unknown",
    company_verification_status: "UNKNOWN",
    security_risk_score: score,
    security: { phishing: riskLevel === "HIGH" },
  };
}

// ── POST /analyze ─────────────────────────────────────────────
router.post("/analyze", protect, async (req, res) => {
  try {
    const text = String(req.body?.text || "").trim();
    if (!text) {
      return res.status(422).json({ message: "text field is required" });
    }

    // Proxy to FastAPI if available
    if (process.env.FASTAPI_URL) {
      try {
        const upstream = await fetch(`${process.env.FASTAPI_URL}/analyze`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: req.headers.authorization || "",
          },
          body: JSON.stringify({ text }),
          signal: AbortSignal.timeout(15000),
        });
        const data = await upstream.json();
        return res.status(upstream.status).json(data);
      } catch {
        // FastAPI unavailable — fall through to local scorer
      }
    }

    const result = scoreText(text);
    return res.json({ status: "ok", data: result });
  } catch (err) {
    console.error("[analyze]", err);
    return res.status(500).json({ message: "Analysis failed" });
  }
});

module.exports = router;
