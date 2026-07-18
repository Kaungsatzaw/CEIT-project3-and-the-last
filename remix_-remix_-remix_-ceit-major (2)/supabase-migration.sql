-- CEIT Student Portal: Database Migration Script
-- Copy and run this script in your Supabase SQL Editor (https://supabase.com)

-- 1. Enable pgcrypto for UUID generation (if not already enabled)
-- CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Create the custom users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  student_id TEXT UNIQUE,
  batch TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Drop NOT NULL constraint on student_id if users table already exists with it
ALTER TABLE users ALTER COLUMN student_id DROP NOT NULL;

-- 2.1 Create members table for student directory cards
CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  year TEXT NOT NULL,
  email TEXT NOT NULL,
  bio TEXT,
  skills TEXT[] DEFAULT '{}',
  avatar_color TEXT,
  image_url TEXT,
  category TEXT DEFAULT 'member',
  label TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2.2 Create profile connections table linking registered usernames with member IDs
CREATE TABLE IF NOT EXISTS profile_connections (
  username TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2.3 Create labs table for laboratory workspace logs
CREATE TABLE IF NOT EXISTS labs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT,
  subject TEXT NOT NULL,
  category TEXT NOT NULL,
  creator_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2.4 Create project notes table for bold typography roadmap logs
CREATE TABLE IF NOT EXISTS project_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2.5 Create trips table for industrial/study excursions
CREATE TABLE IF NOT EXISTS trips (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  location TEXT NOT NULL,
  date TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create automatic updated_at timestamp trigger
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_users_modtime ON users;
CREATE TRIGGER update_users_modtime
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_column();

-- 4. Set up Row Level Security (RLS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- 5. Create RLS Policies
-- To support custom backend API operations that can connect via Anon key (if Service Role is not used),
-- we define policies that allow selective access.
-- If the backend server uses the service_role key, these policies are automatically bypassed.

-- Allow public read access (necessary for checking credentials during custom API login/register queries)
CREATE POLICY "Allow public read access for backend operations"
ON users FOR SELECT
USING (true);

-- Allow public insert (necessary for student self-registration)
CREATE POLICY "Allow public insert for self-registration"
ON users FOR INSERT
WITH CHECK (true);

-- Allow public update (necessary for students to edit profile and admins to manage students via custom API)
CREATE POLICY "Allow public update for profile editing"
ON users FOR UPDATE
USING (true)
WITH CHECK (true);

-- Allow public delete (necessary for admins to remove students via custom API)
CREATE POLICY "Allow public delete for administration"
ON users FOR DELETE
USING (true);

-- 6. Seed an Initial Administrator (Username: admin, Student ID: CEIT-001, Batch: Batch-12, PW: password123)
-- The password hash here is hashed using bcrypt ($2a$10$Wb3rBskS5f7C6b59KqT5Eum72K2k6qGv7g1YjP.m6/uP3l2Z4KPeC)
INSERT INTO users (username, student_id, batch, password_hash, role)
VALUES (
  'admin',
  'CEIT-001',
  'Batch-12',
  '$2a$10$Wb3rBskS5f7C6b59KqT5Eum72K2k6qGv7g1YjP.m6/uP3l2Z4KPeC', -- bcrypt hash of 'password123'
  'admin'
)
ON CONFLICT (username) DO NOTHING;

-- 7. Create home_config table for saving home page text and settings
CREATE TABLE IF NOT EXISTS home_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE home_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access for home_config"
ON home_config FOR SELECT
USING (true);

CREATE POLICY "Allow public update for home_config"
ON home_config FOR ALL
USING (true)
WITH CHECK (true);
