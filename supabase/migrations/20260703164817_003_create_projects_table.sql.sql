/*
# Create projects table for TeamFlow

1. Purpose
- Stores project data for the TeamFlow project management app
- Supports owner and member relationships

2. New Tables
- `projects`
  - `id` (uuid, primary key)
  - `name` (text, not null)
  - `description` (text, not null)
  - `owner_id` (uuid, not null, references profiles)
  - `status` (text, default 'active', one of: active, archived, completed)
  - `start_date` (date, default today)
  - `end_date` (date, nullable)
  - `created_at` (timestamptz, default now())
  - `updated_at` (timestamptz, default now())

- `project_members`
  - `project_id` (uuid, references projects)
  - `user_id` (uuid, references profiles)
  - `joined_at` (timestamptz, default now())
  - Primary key: (project_id, user_id)

3. Security
- Enable RLS on both tables
- Owners can CRUD their own projects
- Members can read projects they're part of
- Unique constraint on project name per owner

4. Notes
- Prevents duplicate project names for the same owner
- Cascade delete members when project is deleted
*/

CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL,
  owner_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived', 'completed')),
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  end_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(owner_id, name)
);

CREATE TABLE IF NOT EXISTS project_members (
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, user_id)
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_projects_owner ON projects(owner_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_project_members_user ON project_members(user_id);

-- Enable RLS
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;

-- Projects policies
-- Users can view projects they own or are members of
DROP POLICY IF EXISTS "view_projects" ON projects;
CREATE POLICY "view_projects" ON projects FOR SELECT
  TO authenticated USING (
    owner_id = auth.uid() 
    OR EXISTS (
      SELECT 1 FROM project_members 
      WHERE project_members.project_id = projects.id 
      AND project_members.user_id = auth.uid()
    )
  );

-- Users can create projects (owner_id defaults to auth.uid())
DROP POLICY IF EXISTS "create_projects" ON projects;
CREATE POLICY "create_projects" ON projects FOR INSERT
  TO authenticated WITH CHECK (owner_id = auth.uid());

-- Owners can update their projects
DROP POLICY IF EXISTS "update_projects" ON projects;
CREATE POLICY "update_projects" ON projects FOR UPDATE
  TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

-- Owners can delete their projects
DROP POLICY IF EXISTS "delete_projects" ON projects;
CREATE POLICY "delete_projects" ON projects FOR DELETE
  TO authenticated USING (owner_id = auth.uid());

-- Project members policies
-- Users can view memberships for projects they can see
DROP POLICY IF EXISTS "view_project_members" ON project_members;
CREATE POLICY "view_project_members" ON project_members FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM projects 
      WHERE projects.id = project_members.project_id 
      AND (projects.owner_id = auth.uid() 
           OR EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = projects.id AND pm.user_id = auth.uid()))
    )
  );

-- Project owners can add members
DROP POLICY IF EXISTS "add_project_members" ON project_members;
CREATE POLICY "add_project_members" ON project_members FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM projects WHERE projects.id = project_members.project_id AND projects.owner_id = auth.uid())
  );

-- Project owners can remove members
DROP POLICY IF EXISTS "remove_project_members" ON project_members;
CREATE POLICY "remove_project_members" ON project_members FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM projects WHERE projects.id = project_members.project_id AND projects.owner_id = auth.uid())
  );

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_projects_updated_at ON projects;
CREATE TRIGGER update_projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Automatically add owner as a member on project creation
CREATE OR REPLACE FUNCTION add_owner_as_member()
RETURNS trigger AS $$
BEGIN
  INSERT INTO project_members (project_id, user_id)
  VALUES (NEW.id, NEW.owner_id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS add_project_owner_member ON projects;
CREATE TRIGGER add_project_owner_member
  AFTER INSERT ON projects
  FOR EACH ROW EXECUTE FUNCTION add_owner_as_member();
