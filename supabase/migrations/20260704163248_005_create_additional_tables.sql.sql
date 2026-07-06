/*
# Create additional tables for full feature support

Tables: activity_logs, comments, notifications, attachments
*/

-- Activity Logs
CREATE TABLE IF NOT EXISTS activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  task_id uuid REFERENCES tasks(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  action text NOT NULL,
  description text NOT NULL,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_project ON activity_logs(project_id);
CREATE INDEX IF NOT EXISTS idx_activity_task ON activity_logs(task_id);
CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_logs(user_id);

-- Comments
CREATE TABLE IF NOT EXISTS comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  parent_id uuid REFERENCES comments(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_comments_task ON comments(task_id);

-- Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  read boolean DEFAULT false,
  task_id uuid REFERENCES tasks(id) ON DELETE SET NULL,
  project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, read);

-- Attachments
CREATE TABLE IF NOT EXISTS attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  name text NOT NULL,
  url text NOT NULL,
  type text,
  size integer,
  uploaded_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_attachments_task ON attachments(task_id);

-- Enable RLS
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE attachments ENABLE ROW LEVEL SECURITY;

-- Activity Logs Policies
CREATE POLICY "view_activity_logs" ON activity_logs FOR SELECT
  TO authenticated USING (user_has_project_access(project_id));

CREATE POLICY "create_activity_logs" ON activity_logs FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

-- Comments Policies
CREATE POLICY "view_comments" ON comments FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tasks WHERE tasks.id = comments.task_id AND user_has_project_access(tasks.project_id))
  );

CREATE POLICY "create_comments" ON comments FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = author_id);

CREATE POLICY "update_comments" ON comments FOR UPDATE
  TO authenticated USING (auth.uid() = author_id);

CREATE POLICY "delete_comments" ON comments FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

-- Notifications Policies
CREATE POLICY "view_notifications" ON notifications FOR SELECT
  TO authenticated USING (user_id = auth.uid());

CREATE POLICY "create_notifications" ON notifications FOR INSERT
  TO authenticated WITH CHECK (true);

CREATE POLICY "update_notifications" ON notifications FOR UPDATE
  TO authenticated USING (user_id = auth.uid());

CREATE POLICY "delete_notifications" ON notifications FOR DELETE
  TO authenticated USING (user_id = auth.uid());

-- Attachments Policies
CREATE POLICY "view_attachments" ON attachments FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tasks WHERE tasks.id = attachments.task_id AND user_has_project_access(tasks.project_id))
  );

CREATE POLICY "create_attachments" ON attachments FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = uploaded_by);

CREATE POLICY "delete_attachments" ON attachments FOR DELETE
  TO authenticated USING (auth.uid() = uploaded_by);

-- Updated_at trigger for comments
DROP TRIGGER IF EXISTS update_comments_updated_at ON comments;
CREATE TRIGGER update_comments_updated_at
  BEFORE UPDATE ON comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Trigger to add activity log on task creation
CREATE OR REPLACE FUNCTION log_task_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO activity_logs (project_id, task_id, user_id, action, description)
  VALUES (NEW.project_id, NEW.id, NEW.reporter_id, 'task_created', 'Created task: ' || NEW.title);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_task_created ON tasks;
CREATE TRIGGER trigger_task_created
  AFTER INSERT ON tasks
  FOR EACH ROW EXECUTE FUNCTION log_task_created();

-- Trigger to log task status changes
CREATE OR REPLACE FUNCTION log_task_status_changed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO activity_logs (project_id, task_id, user_id, action, description, metadata)
    VALUES (
      NEW.project_id, 
      NEW.id, 
      auth.uid(), 
      'task_status_changed', 
      'Status changed from ' || OLD.status || ' to ' || NEW.status,
      jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_task_status_changed ON tasks;
CREATE TRIGGER trigger_task_status_changed
  AFTER UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION log_task_status_changed();

-- Trigger to log project creation
CREATE OR REPLACE FUNCTION log_project_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO activity_logs (project_id, user_id, action, description)
  VALUES (NEW.id, NEW.owner_id, 'project_created', 'Created project: ' || NEW.name);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_project_created ON projects;
CREATE TRIGGER trigger_project_created
  AFTER INSERT ON projects
  FOR EACH ROW EXECUTE FUNCTION log_project_created();
