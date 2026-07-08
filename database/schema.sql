-- CampusShield Database Schema
-- Run these SQL commands in Supabase SQL Editor

-- 1. SUBMISSIONS TABLE
-- Stores all user submissions (text or file uploads)
CREATE TABLE IF NOT EXISTS analysis_submissions (
  submission_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content_type VARCHAR(50) NOT NULL CHECK (content_type IN ('text', 'pdf', 'image')),
  content TEXT,
  file_name VARCHAR(255),
  file_url VARCHAR(500),
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  campus_id VARCHAR(100),
  tags TEXT[] DEFAULT '{}'
);

-- 2. ANALYSIS RESULTS TABLE
-- Stores the analysis output for each submission
CREATE TABLE IF NOT EXISTS analysis_results (
  result_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL UNIQUE REFERENCES analysis_submissions(submission_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  safety_score FLOAT CHECK (safety_score >= 0 AND safety_score <= 1),
  risk_level VARCHAR(50) CHECK (risk_level IN ('safe', 'low', 'medium', 'high', 'critical')),
  classification VARCHAR(255),
  flags TEXT[] DEFAULT '{}',
  alerts JSONB,
  extracted_text TEXT,
  analyzed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  model_version VARCHAR(50),
  processing_time_ms INT,
  confidence_score FLOAT,
  details JSONB
);

-- 3. AUDIT LOGS TABLE
-- Tracks all user actions for compliance & security
CREATE TABLE IF NOT EXISTS audit_logs (
  log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(100),
  resource_id UUID,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ip_address VARCHAR(50),
  user_agent TEXT,
  status VARCHAR(50) DEFAULT 'success' CHECK (status IN ('success', 'failure', 'error')),
  error_message TEXT,
  details JSONB
);

-- 4. USER PROFILES TABLE
-- Extended user information
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name VARCHAR(255),
  email VARCHAR(255),
  role VARCHAR(50) DEFAULT 'user' CHECK (role IN ('user', 'reviewer', 'admin')),
  campus VARCHAR(100),
  department VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_active BOOLEAN DEFAULT TRUE
);

-- 5. FLAGGED CONTENT TABLE
-- Stores reviewed/flagged submissions
CREATE TABLE IF NOT EXISTS flagged_content (
  flag_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES analysis_submissions(submission_id) ON DELETE CASCADE,
  result_id UUID REFERENCES analysis_results(result_id) ON DELETE CASCADE,
  flagged_by UUID REFERENCES auth.users(id),
  flag_reason VARCHAR(255),
  action_taken VARCHAR(100) CHECK (action_taken IN ('none', 'reviewed', 'reported', 'resolved')),
  severity VARCHAR(50) CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  notes TEXT,
  flagged_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  resolved_at TIMESTAMP WITH TIME ZONE
);

-- 6. ANALYTICS TABLE
-- For tracking system usage & metrics
CREATE TABLE IF NOT EXISTS analytics (
  analytics_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  total_submissions INT DEFAULT 0,
  total_flagged INT DEFAULT 0,
  average_risk_score FLOAT,
  last_submission_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================
CREATE INDEX idx_submissions_user_id ON analysis_submissions(user_id);
CREATE INDEX idx_submissions_created_at ON analysis_submissions(created_at);
CREATE INDEX idx_submissions_status ON analysis_submissions(status);
CREATE INDEX idx_results_user_id ON analysis_results(user_id);
CREATE INDEX idx_results_risk_level ON analysis_results(risk_level);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);
CREATE INDEX idx_flagged_content_submission_id ON flagged_content(submission_id);
CREATE INDEX idx_flagged_content_flagged_by ON flagged_content(flagged_by);

-- ============================================
-- ROW LEVEL SECURITY (RLS) - ENABLE LATER
-- ============================================
-- ALTER TABLE analysis_submissions ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE analysis_results ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- ============================================
-- SAMPLE POLICIES (Uncomment to enable)
-- ============================================
/*
CREATE POLICY "Users can view their own submissions"
  ON analysis_submissions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own submissions"
  ON analysis_submissions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own results"
  ON analysis_results FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all audit logs"
  ON audit_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_profiles.user_id = auth.uid() 
      AND user_profiles.role = 'admin'
    )
  );
*/
