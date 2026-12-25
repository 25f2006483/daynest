-- daynest database setup. run once in the supabase sql editor on a new project.
begin;

CREATE TABLE public.user_settings (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  display_name text CHECK (char_length(display_name) <= 80),
  week_starts_on smallint NOT NULL DEFAULT 1 CHECK (week_starts_on IN (0,1)),
  water_goal smallint NOT NULL DEFAULT 8 CHECK (water_goal BETWEEN 1 AND 30),
  sleep_goal numeric(3,1) NOT NULL DEFAULT 8 CHECK (sleep_goal BETWEEN 1 AND 16),
  study_goal_minutes integer NOT NULL DEFAULT 60 CHECK (study_goal_minutes BETWEEN 0 AND 1440)
);

CREATE TABLE public.journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  entry_date date NOT NULL,
  title text NOT NULL DEFAULT '' CHECK (char_length(title) <= 160),
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 50000),
  mood smallint CHECK (mood BETWEEN 1 AND 5),
  image_path text CHECK (image_path IS NULL OR image_path LIKE user_id::text || '/%'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX journal_entries_user_date_idx ON public.journal_entries (user_id, entry_date DESC);

CREATE TABLE public.memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  caption text NOT NULL DEFAULT '' CHECK (char_length(caption) <= 2000),
  memory_date date NOT NULL,
  image_path text CHECK (image_path IS NULL OR image_path LIKE user_id::text || '/%'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX memories_user_date_idx ON public.memories (user_id, memory_date DESC);

CREATE TABLE public.habits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  tone text NOT NULL DEFAULT 'blush',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);
CREATE INDEX habits_user_idx ON public.habits (user_id, created_at);

CREATE TABLE public.habit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  habit_id uuid NOT NULL,
  log_date date NOT NULL,
  UNIQUE (habit_id, log_date),
  FOREIGN KEY (habit_id, user_id) REFERENCES public.habits (id, user_id) ON DELETE CASCADE
);
CREATE INDEX habit_logs_user_date_idx ON public.habit_logs (user_id, log_date);
CREATE INDEX habit_logs_habit_idx ON public.habit_logs (habit_id, user_id);

CREATE TABLE public.routines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  time_of_day text NOT NULL DEFAULT 'morning' CHECK (time_of_day IN ('morning','afternoon','evening')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);
CREATE INDEX routines_user_idx ON public.routines (user_id, created_at);

CREATE TABLE public.routine_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  routine_id uuid NOT NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id),
  FOREIGN KEY (routine_id, user_id) REFERENCES public.routines (id, user_id) ON DELETE CASCADE
);
CREATE INDEX routine_steps_user_idx ON public.routine_steps (user_id, created_at);
CREATE INDEX routine_steps_routine_idx ON public.routine_steps (routine_id, user_id);

CREATE TABLE public.routine_step_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  step_id uuid NOT NULL,
  log_date date NOT NULL,
  UNIQUE (step_id, log_date),
  FOREIGN KEY (step_id, user_id) REFERENCES public.routine_steps (id, user_id) ON DELETE CASCADE
);
CREATE INDEX routine_step_logs_user_date_idx ON public.routine_step_logs (user_id, log_date);
CREATE INDEX routine_step_logs_step_idx ON public.routine_step_logs (step_id, user_id);

CREATE TABLE public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  tone text NOT NULL DEFAULT 'sage',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);
CREATE INDEX subjects_user_idx ON public.subjects (user_id, created_at);

CREATE TABLE public.study_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  subject_id uuid,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  due_date date,
  completed_on date,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (subject_id, user_id) REFERENCES public.subjects (id, user_id) ON DELETE SET NULL (subject_id)
);
CREATE INDEX study_tasks_user_due_idx ON public.study_tasks (user_id, due_date);
CREATE INDEX study_tasks_subject_idx ON public.study_tasks (subject_id, user_id);

CREATE TABLE public.study_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  subject_id uuid,
  session_date date NOT NULL,
  minutes integer NOT NULL CHECK (minutes BETWEEN 1 AND 1440),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (subject_id, user_id) REFERENCES public.subjects (id, user_id) ON DELETE SET NULL (subject_id)
);
CREATE INDEX study_sessions_user_date_idx ON public.study_sessions (user_id, session_date);
CREATE INDEX study_sessions_subject_idx ON public.study_sessions (subject_id, user_id);

CREATE TABLE public.wellness_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  log_date date NOT NULL,
  mood smallint CHECK (mood BETWEEN 1 AND 5),
  energy smallint CHECK (energy BETWEEN 1 AND 5),
  sleep_hours numeric(3,1) CHECK (sleep_hours BETWEEN 0 AND 24),
  water_glasses smallint NOT NULL DEFAULT 0 CHECK (water_glasses BETWEEN 0 AND 40),
  movement_minutes integer CHECK (movement_minutes BETWEEN 0 AND 1440),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 1000),
  UNIQUE (user_id, log_date)
);

CREATE TABLE public.goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  area text NOT NULL DEFAULT 'personal',
  why text NOT NULL DEFAULT '' CHECK (char_length(why) <= 2000),
  target_date date,
  completed_on date,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);
CREATE INDEX goals_user_idx ON public.goals (user_id, created_at DESC);

CREATE TABLE public.goal_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  goal_id uuid NOT NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  completed_on date,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (goal_id, user_id) REFERENCES public.goals (id, user_id) ON DELETE CASCADE
);
CREATE INDEX goal_steps_user_idx ON public.goal_steps (user_id, created_at);
CREATE INDEX goal_steps_goal_idx ON public.goal_steps (goal_id, user_id);

CREATE TABLE public.vision_boards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  goal_id uuid,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  intention text NOT NULL DEFAULT '' CHECK (char_length(intention) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id),
  FOREIGN KEY (goal_id, user_id) REFERENCES public.goals (id, user_id) ON DELETE SET NULL (goal_id)
);
CREATE INDEX vision_boards_user_idx ON public.vision_boards (user_id, created_at DESC);
CREATE INDEX vision_boards_goal_idx ON public.vision_boards (goal_id, user_id);

CREATE TABLE public.vision_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  board_id uuid NOT NULL,
  image_path text CHECK (image_path IS NULL OR image_path LIKE user_id::text || '/%'),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 300),
  tone text NOT NULL DEFAULT 'butter',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (image_path IS NOT NULL OR note <> ''),
  FOREIGN KEY (board_id, user_id) REFERENCES public.vision_boards (id, user_id) ON DELETE CASCADE
);
CREATE INDEX vision_items_user_idx ON public.vision_items (user_id, created_at);
CREATE INDEX vision_items_board_idx ON public.vision_items (board_id, user_id);

CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  event_date date NOT NULL,
  start_time time,
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX events_user_date_idx ON public.events (user_id, event_date);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['user_settings','journal_entries','memories','habits','habit_logs','routines','routine_steps','routine_step_logs','subjects','study_tasks','study_sessions','wellness_logs','goals','goal_steps','vision_boards','vision_items','events']
  LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "Owner only" ON public.%I FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id)', t);
  END LOOP;
END $$;

CREATE POLICY "Owner reads own photos" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'nest-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Owner uploads own photos" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'nest-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Owner updates own photos" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'nest-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text)
  WITH CHECK (bucket_id = 'nest-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Owner deletes own photos" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'nest-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);

ALTER TABLE public.journal_entries
  ADD COLUMN gratitude text NOT NULL DEFAULT '' CHECK (char_length(gratitude) <= 5000),
  ADD COLUMN prompt text NOT NULL DEFAULT '' CHECK (char_length(prompt) <= 300),
  ADD COLUMN category text NOT NULL DEFAULT '' CHECK (char_length(category) <= 40),
  ADD COLUMN tags text[] NOT NULL DEFAULT '{}' CHECK (cardinality(tags) <= 20),
  ADD COLUMN is_favorite boolean NOT NULL DEFAULT false;

ALTER TABLE public.habits
  ADD COLUMN frequency text NOT NULL DEFAULT 'daily' CHECK (frequency IN ('daily','weekly','custom')),
  ADD COLUMN days smallint[] NOT NULL DEFAULT '{0,1,2,3,4,5,6}' CHECK (days <@ '{0,1,2,3,4,5,6}'::smallint[] AND cardinality(days) >= 1),
  ADD COLUMN weekly_target smallint NOT NULL DEFAULT 3 CHECK (weekly_target BETWEEN 1 AND 7);

ALTER TABLE public.subjects
  ADD COLUMN weekly_target_minutes integer NOT NULL DEFAULT 0 CHECK (weekly_target_minutes BETWEEN 0 AND 10080);

CREATE TABLE public.topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  subject_id uuid NOT NULL,
  chapter text NOT NULL DEFAULT '' CHECK (char_length(chapter) <= 120),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  completed_on date,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (subject_id, user_id) REFERENCES public.subjects (id, user_id) ON DELETE CASCADE
);
CREATE INDEX topics_user_idx ON public.topics (user_id, created_at);
CREATE INDEX topics_subject_idx ON public.topics (subject_id, user_id);

ALTER TABLE public.study_sessions
  ADD COLUMN planned boolean NOT NULL DEFAULT false,
  ADD COLUMN completed boolean NOT NULL DEFAULT false,
  ADD COLUMN start_time time;

ALTER TABLE public.wellness_logs
  ADD COLUMN water_ml integer NOT NULL DEFAULT 0 CHECK (water_ml BETWEEN 0 AND 20000),
  ADD COLUMN bedtime time,
  ADD COLUMN wake_time time,
  ADD COLUMN steps integer CHECK (steps BETWEEN 0 AND 200000);
COMMENT ON COLUMN public.wellness_logs.water_glasses IS 'DEPRECATED: replaced by water_ml';

CREATE TABLE public.activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  log_date date NOT NULL,
  category text NOT NULL CHECK (category IN ('fitness','selfcare')),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  minutes integer CHECK (minutes BETWEEN 0 AND 1440),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activities_user_date_idx ON public.activities (user_id, log_date);

ALTER TABLE public.goals
  ADD COLUMN horizon text NOT NULL DEFAULT 'short' CHECK (horizon IN ('short','monthly','yearly')),
  ADD COLUMN archived boolean NOT NULL DEFAULT false;
ALTER TABLE public.goal_steps ADD COLUMN due_date date;

ALTER TABLE public.vision_boards
  ADD COLUMN category text NOT NULL DEFAULT '' CHECK (char_length(category) <= 40),
  ADD COLUMN layout text NOT NULL DEFAULT 'collage' CHECK (layout IN ('collage','grid','columns'));
ALTER TABLE public.vision_items
  ADD COLUMN kind text NOT NULL DEFAULT 'note' CHECK (kind IN ('image','note','affirmation')),
  ADD COLUMN position bigint NOT NULL DEFAULT 0;

ALTER TABLE public.events
  ADD COLUMN kind text NOT NULL DEFAULT 'event' CHECK (kind IN ('event','reminder')),
  ADD COLUMN done_on date;

CREATE TABLE public.reflections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  month date NOT NULL,
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 5000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, month)
);

ALTER TABLE public.user_settings
  ADD COLUMN theme text NOT NULL DEFAULT 'system' CHECK (theme IN ('light','dark','system')),
  ADD COLUMN timezone text NOT NULL DEFAULT '' CHECK (char_length(timezone) <= 80),
  ADD COLUMN date_format text NOT NULL DEFAULT 'd MMM yyyy' CHECK (date_format IN ('d MMM yyyy','dd/MM/yyyy','MM/dd/yyyy','yyyy-MM-dd')),
  ADD COLUMN water_goal_ml integer NOT NULL DEFAULT 2000 CHECK (water_goal_ml BETWEEN 250 AND 10000),
  ADD COLUMN study_week_goal_minutes integer NOT NULL DEFAULT 420 CHECK (study_week_goal_minutes BETWEEN 0 AND 10080),
  ADD COLUMN dashboard jsonb,
  ADD COLUMN cover_path text CHECK (cover_path IS NULL OR cover_path LIKE user_id::text || '/%'),
  ADD COLUMN notify_browser boolean NOT NULL DEFAULT false,
  ADD COLUMN home_reminders boolean NOT NULL DEFAULT true;
COMMENT ON COLUMN public.user_settings.water_goal IS 'DEPRECATED: replaced by water_goal_ml';

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['topics','activities','reflections']
  LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "Owner only" ON public.%I FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id)', t);
  END LOOP;
END $$;

-- remove a person's rows if their account is deleted
do $$
declare t text;
begin
  foreach t in array array['user_settings','journal_entries','memories','habits','habit_logs','routines','routine_steps','routine_step_logs','subjects','topics','study_tasks','study_sessions','wellness_logs','activities','goals','goal_steps','vision_boards','vision_items','events','reflections']
  loop
    execute format('alter table public.%I add foreign key (user_id) references auth.users (id) on delete cascade', t);
  end loop;
end $$;

-- private photo storage, 10 MB per photo
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('nest-photos', 'nest-photos', false, 10485760, array['image/jpeg','image/png','image/webp','image/gif']);

-- lets a signed-in person delete their own account, and nobody else's
create function public.delete_my_account() returns void
language sql security definer set search_path = ''
as $$ delete from auth.users where id = auth.uid() $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

commit;
