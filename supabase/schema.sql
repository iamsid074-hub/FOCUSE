-- FOCUS OS — Complete PostgreSQL & Row-Level Security Schema for Supabase
-- Run this script in the Supabase SQL Editor before enabling authentication.

create extension if not exists "pgcrypto";

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default 'Focused Learner',
  study_field text not null default '',
  bio text not null default '',
  xp integer not null default 0 check (xp >= 0),
  level integer not null default 1 check (level >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. TASKS
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  subject text not null default 'General',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'completed')),
  deadline timestamptz,
  estimated_minutes integer not null default 25 check (estimated_minutes >= 0),
  actual_minutes integer not null default 0 check (actual_minutes >= 0),
  is_recurring boolean not null default false,
  recurrence_rule text check (recurrence_rule in ('daily', 'weekdays', 'weekly', 'monthly') or recurrence_rule is null),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tasks_user_status on public.tasks(user_id, status);
create index if not exists idx_tasks_user_deadline on public.tasks(user_id, deadline);

-- 3. FOCUS SESSIONS
create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  subject text not null default 'General',
  session_type text not null default 'focus' check (session_type in ('focus', 'short_break', 'long_break')),
  mode text not null default 'pomodoro' check (mode in ('pomodoro', 'short_focus', 'long_focus', 'countdown', 'stopwatch', 'custom')),
  start_time timestamptz not null,
  end_time timestamptz not null,
  planned_duration_sec integer not null check (planned_duration_sec >= 0),
  actual_duration_sec integer not null check (actual_duration_sec >= 0),
  completion_status text not null default 'completed' check (completion_status in ('completed', 'ended_early', 'skipped')),
  productivity_rating smallint check (productivity_rating between 1 and 5),
  distraction_count integer not null default 0 check (distraction_count >= 0),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_focus_sessions_user_start on public.focus_sessions(user_id, start_time desc);
create index if not exists idx_focus_sessions_task on public.focus_sessions(task_id);

-- 4. NOTES
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  title text not null default 'Untitled Note',
  content text not null default '',
  tags text[] not null default '{}',
  is_pinned boolean not null default false,
  is_quick_capture boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notes_user_updated on public.notes(user_id, updated_at desc);

-- 5. DAILY GOALS
create table if not exists public.daily_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_date date not null,
  target_minutes integer not null default 120 check (target_minutes > 0),
  achieved_minutes integer not null default 0 check (achieved_minutes >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, goal_date)
);

-- 6. ACHIEVEMENTS CATALOG & USER ACHIEVEMENTS
create table if not exists public.achievements (
  id text primary key,
  title text not null,
  description text not null,
  category text not null default 'consistency',
  xp_reward integer not null default 50
);

insert into public.achievements (id, title, description, category, xp_reward)
values
  ('first_session', 'First Focus Session', 'Complete your first genuine focus session.', 'milestone', 50),
  ('one_hour_total', 'One Hour Focused', 'Accumulate 60 minutes of completed focus time.', 'volume', 75),
  ('five_hour_day', 'Five Hour Study Day', 'Complete 5 hours of focused study in a single day.', 'intensity', 200),
  ('seven_day_streak', 'Seven Day Streak', 'Maintain a daily focus streak for 7 consecutive days.', 'consistency', 250),
  ('fifty_sessions', '50 Completed Sessions', 'Finish 50 dedicated focus sessions.', 'milestone', 300),
  ('hundred_hours', '100 Hours Focused', 'Reach 100 cumulative hours of completed deep work.', 'volume', 1000)
on conflict (id) do nothing;

create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id text not null references public.achievements(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  unique(user_id, achievement_id)
);

-- 7. USER SETTINGS
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'dark' check (theme in ('dark', 'light', 'system')),
  time_format text not null default '24h' check (time_format in ('12h', '24h')),
  date_format text not null default 'MMM d, yyyy',
  language text not null default 'en',
  default_pomodoro_min integer not null default 25,
  short_break_min integer not null default 5,
  long_break_min integer not null default 15,
  sessions_before_long_break integer not null default 4,
  auto_start_breaks boolean not null default false,
  auto_start_sessions boolean not null default false,
  sound_notifications boolean not null default true,
  browser_notifications boolean not null default false,
  deep_focus_hide_ui boolean not null default true,
  daily_goal_minutes integer not null default 120,
  weekly_goal_minutes integer not null default 840,
  streak_weekend_pause boolean not null default false,
  default_environment text not null default 'minimal-black',
  distraction_domains text[] not null default '{}',
  focus_reminders_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 8. SOUND PRESETS
create table if not exists public.sound_presets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  volumes jsonb not null default '{}'::jsonb,
  master_volume numeric(3,2) not null default 0.70,
  created_at timestamptz not null default now()
);

-- 9. DISTRACTION LOGS
create table if not exists public.distraction_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references public.focus_sessions(id) on delete set null,
  reason text not null check (reason in ('phone', 'social_media', 'random_thoughts', 'tiredness', 'interruption', 'other')),
  notes text not null default '',
  logged_at timestamptz not null default now()
);

create index if not exists idx_distraction_logs_user on public.distraction_logs(user_id, logged_at desc);

-- ROW LEVEL SECURITY
alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.notes enable row level security;
alter table public.daily_goals enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.user_settings enable row level security;
alter table public.sound_presets enable row level security;
alter table public.distraction_logs enable row level security;

-- Policies
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);
create policy "profiles_delete_own" on public.profiles for delete using (auth.uid() = id);

create policy "tasks_all_own" on public.tasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "focus_sessions_all_own" on public.focus_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notes_all_own" on public.notes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "daily_goals_all_own" on public.daily_goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "achievements_read_all" on public.achievements for select using (true);
create policy "user_achievements_all_own" on public.user_achievements for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "user_settings_all_own" on public.user_settings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "sound_presets_all_own" on public.sound_presets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "distraction_logs_all_own" on public.distraction_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Auto-create profile and settings on user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', 'Focused Learner')
  )
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
