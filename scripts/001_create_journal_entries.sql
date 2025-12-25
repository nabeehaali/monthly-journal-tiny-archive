-- Create journal_entries table to store user's daily journal data
create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  year int not null,
  month int not null,
  day int not null,
  entry_type text not null check (entry_type in ('image', 'drawing', 'text')),
  text_content text,
  image_url text,
  drawing_data jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, year, month, day)
);

-- Enable Row Level Security
alter table public.journal_entries enable row level security;

-- RLS Policies: Users can only access their own journal entries
create policy "Users can view their own journal entries"
  on public.journal_entries for select
  using (auth.uid() = user_id);

create policy "Users can insert their own journal entries"
  on public.journal_entries for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own journal entries"
  on public.journal_entries for update
  using (auth.uid() = user_id);

create policy "Users can delete their own journal entries"
  on public.journal_entries for delete
  using (auth.uid() = user_id);

-- Create index for faster queries
create index if not exists idx_journal_entries_user_date 
  on public.journal_entries(user_id, year, month);
