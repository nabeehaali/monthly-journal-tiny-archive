-- Drop the old encrypted journal entries table
DROP TABLE IF EXISTS journal_entries;

-- Create a simple table that associates user emails with their calendar data
CREATE TABLE IF NOT EXISTS user_calendars (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL,
  day INTEGER NOT NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('image', 'drawing', 'text')),
  image_url TEXT,
  drawing_data TEXT,
  text_content TEXT,
  text_font TEXT,
  image_filter TEXT,
  filter_intensity NUMERIC,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, year, month, day)
);

-- Enable RLS
ALTER TABLE user_calendars ENABLE ROW LEVEL SECURITY;

-- Users can only access their own calendar entries
CREATE POLICY "Users can view their own calendar entries"
  ON user_calendars
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own calendar entries"
  ON user_calendars
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own calendar entries"
  ON user_calendars
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own calendar entries"
  ON user_calendars
  FOR DELETE
  USING (auth.uid() = user_id);

-- Create index for faster queries
CREATE INDEX idx_user_calendars_user_date ON user_calendars(user_id, year, month);
