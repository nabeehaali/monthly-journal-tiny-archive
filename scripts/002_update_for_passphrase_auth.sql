-- Update the journal_entries table to use passphrase hash as user identifier
-- and add encrypted data field

-- Drop existing RLS policies
DROP POLICY IF EXISTS "Users can view their own journal entries" ON journal_entries;
DROP POLICY IF EXISTS "Users can insert their own journal entries" ON journal_entries;
DROP POLICY IF EXISTS "Users can update their own journal entries" ON journal_entries;
DROP POLICY IF EXISTS "Users can delete their own journal entries" ON journal_entries;

-- Rename user_id to passphrase_hash for clarity
ALTER TABLE journal_entries 
  RENAME COLUMN user_id TO passphrase_hash;

-- Add encrypted_data column to store encrypted journal content
ALTER TABLE journal_entries
  ADD COLUMN IF NOT EXISTS encrypted_data TEXT;

-- Create new RLS policies using passphrase_hash
CREATE POLICY "Users can view entries with their passphrase"
  ON journal_entries FOR SELECT
  USING (passphrase_hash = current_setting('app.passphrase_hash', true)::uuid);

CREATE POLICY "Users can insert entries with their passphrase"
  ON journal_entries FOR INSERT
  WITH CHECK (passphrase_hash = current_setting('app.passphrase_hash', true)::uuid);

CREATE POLICY "Users can update entries with their passphrase"
  ON journal_entries FOR UPDATE
  USING (passphrase_hash = current_setting('app.passphrase_hash', true)::uuid);

CREATE POLICY "Users can delete entries with their passphrase"
  ON journal_entries FOR DELETE
  USING (passphrase_hash = current_setting('app.passphrase_hash', true)::uuid);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_journal_entries_passphrase_hash 
  ON journal_entries(passphrase_hash);
