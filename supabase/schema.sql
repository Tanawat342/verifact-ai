-- VeriFact AI - Supabase Schema
-- Run this in Supabase SQL Editor

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: verifications (cache for analyzed claims)
CREATE TABLE IF NOT EXISTS verifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  claim_hash TEXT NOT NULL UNIQUE,
  claim_text TEXT NOT NULL,
  trust_score INTEGER NOT NULL CHECK (trust_score >= 0 AND trust_score <= 100),
  risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'medium', 'high')),
  explanation TEXT NOT NULL,
  sources JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast cache lookups
CREATE INDEX IF NOT EXISTS idx_verifications_claim_hash ON verifications(claim_hash);
CREATE INDEX IF NOT EXISTS idx_verifications_created_at ON verifications(created_at);

-- Table: rate_limits (IP-based rate limiting)
CREATE TABLE IF NOT EXISTS rate_limits (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  ip_address TEXT NOT NULL UNIQUE,
  request_count INTEGER DEFAULT 1,
  window_start TIMESTAMPTZ DEFAULT NOW()
);

-- Index for rate limit lookups
CREATE INDEX IF NOT EXISTS idx_rate_limits_ip ON rate_limits(ip_address);

-- Enable Row Level Security (RLS)
ALTER TABLE verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;

-- Policies: allow anon key to read/write (since this is a public tool)
CREATE POLICY "Allow public read verifications" ON verifications
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert verifications" ON verifications
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update verifications" ON verifications
  FOR UPDATE USING (true);

CREATE POLICY "Allow public read rate_limits" ON rate_limits
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert rate_limits" ON rate_limits
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update rate_limits" ON rate_limits
  FOR UPDATE USING (true);
