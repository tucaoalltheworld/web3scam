-- ============================================
-- Web3Scam Database Schema
-- Run in Supabase SQL Editor
-- ============================================

-- User profiles (extends auth.users)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username TEXT,
  email TEXT,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  submissions_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Project submissions (raw user-submitted project reports)
CREATE TABLE submissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  project_name TEXT NOT NULL,
  website_url TEXT NOT NULL,
  chain TEXT NOT NULL,
  contract_address TEXT,
  twitter_url TEXT,
  telegram_url TEXT,
  discord_url TEXT,
  whitepaper_url TEXT,
  description TEXT,
  user_notes TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'analyzing', 'published', 'rejected')),
  duplicate_of UUID REFERENCES submissions(id),
  report_id UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- AI-generated analysis reports (the published articles)
CREATE TABLE reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  project_name TEXT NOT NULL,
  website_url TEXT,
  contract_address TEXT,
  chain TEXT,
  risk_score INTEGER NOT NULL CHECK (risk_score BETWEEN 0 AND 100),
  risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  verdict TEXT NOT NULL CHECK (verdict IN ('avoid', 'caution', 'safe', 'uncertain')),
  red_flags JSONB DEFAULT '[]',
  team_analysis JSONB DEFAULT '{}',
  contract_analysis JSONB DEFAULT '{}',
  revenue_model TEXT,
  how_to_participate_safely TEXT,
  summary TEXT NOT NULL,
  raw_data JSONB DEFAULT '{}',
  submission_count INTEGER DEFAULT 1,
  victim_count INTEGER DEFAULT 0,
  views INTEGER DEFAULT 0,
  upvotes INTEGER DEFAULT 0,
  published BOOLEAN DEFAULT false,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_reports_published ON reports(published, risk_score DESC);
CREATE INDEX idx_reports_slug ON reports(slug);
CREATE INDEX idx_reports_contract ON reports(contract_address);

-- Community "I was scammed" votes
CREATE TABLE victim_votes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  report_id UUID REFERENCES reports(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id),
  story TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(report_id, user_id)
);

-- ============================================
-- Row Level Security
-- ============================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE victim_votes ENABLE ROW LEVEL SECURITY;

-- Profiles: public read, self-update
CREATE POLICY "Profiles are viewable by all" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Submissions: own-read + admin-read, own-insert
CREATE POLICY "Users view own submissions" ON submissions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users create submissions" ON submissions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own submissions" ON submissions FOR UPDATE USING (auth.uid() = user_id);

-- Reports: PUBLIC read (anyone can see published ones), admin-write
CREATE POLICY "Published reports public" ON reports FOR SELECT USING (published = true OR auth.uid() IS NOT NULL);

-- Votes: view all, insert own
CREATE POLICY "Votes viewable by all" ON victim_votes FOR SELECT USING (true);
CREATE POLICY "Users vote" ON victim_votes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own vote" ON victim_votes FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- Auto-create profile on signup
-- ============================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, username)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================
-- Auto-update victim_count on vote changes
-- ============================================
CREATE OR REPLACE FUNCTION update_victim_count()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    UPDATE reports SET victim_count = victim_count + 1 WHERE id = NEW.report_id;
  ELSIF (TG_OP = 'DELETE') THEN
    UPDATE reports SET victim_count = GREATEST(0, victim_count - 1) WHERE id = OLD.report_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER victim_count_trigger
  AFTER INSERT OR DELETE ON victim_votes
  FOR EACH ROW EXECUTE FUNCTION update_victim_count();
