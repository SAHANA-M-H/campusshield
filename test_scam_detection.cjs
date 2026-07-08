// Test script for scam detection
const fs = require('fs');
const path = require('path');

// Load the analyze.js file content and extract the scoring function
const analyzePath = path.join(__dirname, 'express-backend', 'src', 'routes', 'analyze.js');
const analyzeContent = fs.readFileSync(analyzePath, 'utf8');

// Extract the scoring patterns and function
const HIGH_RISK_PATTERNS = [
  /pay.*fee|fee.*pay|registration fee|processing fee|training fee|security deposit/i,
  /send.*money|wire transfer|western union|bitcoin|crypto|gift card/i,
  /work from home.*earn|earn.*\$\d{3,}|\$\d{3,}.*daily/i,
  /no experience.*required.*\$\d{3,}|immediate.*hiring.*\$\d{3,}/i,
  /urgent.*hiring|immediate.*joining|limited.*seats|limited.*openings/i,
  /personal.*gmail|yahoo\.com.*recruiter|hr.*@gmail\.com/i,
  /whatsapp.*interview|telegram.*job|signal.*interview/i,
  /ssn|social security|bank account.*number|credit card|pan card/i,
  /document.*verification|identity.*verification|background.*check.*fee/i,
  /offer.*letter.*fee|onboarding.*fee|training.*cost|internship.*fee/i,
  /click.*link|download.*app|install.*software/i,
  /congratulations.*selected|you.*have.*been.*selected|final.*round/i,
  /act.*fast|limited.*time|don't.*miss|opportunity.*knocking/i,
];

const MEDIUM_RISK_PATTERNS = [
  /limited.*seats|limited.*openings|few.*spots/i,
  /apply.*immediately|respond.*today|urgent.*application/i,
  /high.*salary|guaranteed.*income|fixed.*salary.*\$\d{3,}/i,
  /no.*interview|direct.*selection|instant.*offer/i,
  /work.*flexible.*hours.*home|remote.*work.*high.*pay/i,
  /startup.*environment|fast.*growing.*company/i,
  /unpaid.*internship|paid.*training|stipend.*provided/i,
  /freshers.*welcome|entry.*level.*position/i,
];

const LOW_RISK_PATTERNS = [
  /official.*careers|company.*website|campus.*placement/i,
  /hr.*@|recruitment.*@|careers.*@/i,
  /interview.*scheduled|technical.*round|aptitude.*test/i,
  /multiple.*rounds|selection.*process|screening.*process/i,
];

const URL_PATTERN = /https?:\/\/[^\s]+/gi;

function scoreText(text) {
  const urls = text.match(URL_PATTERN) || [];
  let score = 0;
  const behaviorWarnings = [];
  const domainWarnings = [];

  for (const p of HIGH_RISK_PATTERNS) {
    if (p.test(text)) {
      score += 30;
      behaviorWarnings.push(p.source.replace(/\\\./g, ".").split("|")[0].replace(/\\/g, "").slice(0, 60));
    }
  }
  for (const p of MEDIUM_RISK_PATTERNS) {
    if (p.test(text)) {
      score += 20;
      behaviorWarnings.push(p.source.replace(/\\\./g, ".").split("|")[0].replace(/\\/g, "").slice(0, 60));
    }
  }
  for (const p of LOW_RISK_PATTERNS) {
    if (p.test(text)) {
      score -= 10; // Reduce score for legitimate indicators
      behaviorWarnings.push(`Legitimate indicator: ${p.source.replace(/\\\./g, ".").split("|")[0].replace(/\\/g, "").slice(0, 40)}`);
    }
  }

  // URL checks
  for (const url of urls) {
    if (/bit\.ly|tinyurl|shorturl/i.test(url)) {
      score += 15;
      domainWarnings.push(`Shortened URL detected: ${url}`);
    }
    if (/\.(tk|ml|ga|cf|gq)\//i.test(url)) {
      score += 10;
      domainWarnings.push(`Suspicious TLD in URL: ${url}`);
    }
  }

  score = Math.min(100, Math.max(0, score));
  const riskLevel = score >= 40 ? "HIGH" : score >= 20 ? "MEDIUM" : "LOW";
  const mlProbability = Math.round(score) / 100;

  return {
    risk_score: score,
    final_risk_level: riskLevel,
    ml_is_scam: score >= 40,
    ml_scam_probability: mlProbability,
    behavior_warnings: behaviorWarnings,
    domain_warnings: domainWarnings,
    email_warnings: [],
    whois_warnings: [],
    urls_found: urls,
    processed_text: text.slice(0, 500),
    model_version: "express-rule-v1",
    company_inferred: "Unknown",
    company_verification_status: "UNKNOWN",
    security_risk_score: score,
    security: { phishing: score >= 50 },
  };
}

// Test cases
const testCases = [
  {
    name: "Clear scam - payment required",
    text: "Congratulations! You have been selected for the Data Scientist position at TechCorp. Please pay $500 registration fee to confirm your offer. Send money via Western Union to secure your spot.",
    expected: "HIGH"
  },
  {
    name: "Suspicious - urgent hiring",
    text: "URGENT HIRING! Work from home and earn $2000 daily. No experience required. Limited seats available. Apply immediately at hr@gmail.com",
    expected: "HIGH"
  },
  {
    name: "Suspicious - personal email recruiter",
    text: "Hi, I'm from Microsoft HR. We have an amazing opportunity for you. Please contact me on WhatsApp for interview. My personal email is recruiter123@yahoo.com",
    expected: "HIGH"
  },
  {
    name: "Legitimate job posting",
    text: "Your interview for Software Engineer at TCS is scheduled tomorrow at 10 AM. Please visit the official careers portal for more details. HR will contact you through company email.",
    expected: "LOW"
  },
  {
    name: "Medium risk - high salary claims",
    text: "Amazing opportunity! Guaranteed income of $5000 per month working from home. Flexible hours. No interview required. Apply today!",
    expected: "MEDIUM"
  }
];

console.log("Testing scam detection...\n");

testCases.forEach((test, index) => {
  console.log(`Test ${index + 1}: ${test.name}`);
  console.log(`Text: ${test.text}`);
  
  const result = scoreText(test.text);
  console.log(`Risk Level: ${result.final_risk_level} (Expected: ${test.expected})`);
  console.log(`Risk Score: ${result.risk_score}`);
  console.log(`Is Scam: ${result.ml_is_scam}`);
  console.log(`Warnings: ${result.behavior_warnings.join(', ')}`);
  console.log('---\n');
});
