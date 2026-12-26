-- Version 2 uses a new namespace. No assignment of unowned Pilot history.
BEGIN;
CREATE SCHEMA IF NOT EXISTS teams;
CREATE TABLE IF NOT EXISTS teams.companies (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text NOT NULL UNIQUE CHECK(slug ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
 name text NOT NULL, plan text NOT NULL CHECK(plan IN ('Essential','Operations','Enterprise')),
 state text NOT NULL CHECK(state IN ('trial','active','suspended','cancelled')),
 cents integer NOT NULL CHECK(cents>=0), through date NOT NULL,
 version integer NOT NULL DEFAULT 1, created_at timestamptz DEFAULT now() NOT NULL
);
CREATE OR REPLACE FUNCTION teams.current_state(c teams.companies) RETURNS text
LANGUAGE sql STABLE AS $$
 SELECT CASE WHEN c.state IN ('trial','active') AND c.through < timezone('UTC',now())::date THEN 'expired' ELSE c.state END
$$;
CREATE TABLE IF NOT EXISTS teams.people (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES teams.companies,
 email text NOT NULL CHECK(email=lower(email)), role text NOT NULL CHECK(role IN ('Owner','Manager','Dispatcher')),
 password_hash text, enabled boolean DEFAULT true NOT NULL,
 invite_hash text UNIQUE, invite_until timestamptz, created_at timestamptz DEFAULT now() NOT NULL,
 UNIQUE(company_id,email)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_owner ON teams.people(company_id) WHERE role='Owner';
CREATE TABLE IF NOT EXISTS teams.sessions (
 digest text PRIMARY KEY, person_id uuid REFERENCES teams.people ON DELETE CASCADE, admin_fingerprint text,
 expires_at timestamptz NOT NULL, CHECK((admin_fingerprint IS NULL) <> (person_id IS NULL))
);
CREATE INDEX IF NOT EXISTS sessions_by_person ON teams.sessions(person_id);
CREATE TABLE IF NOT EXISTS teams.logins(bucket text PRIMARY KEY, attempts int NOT NULL,until_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS teams.events (
 id bigserial PRIMARY KEY, company_id uuid NOT NULL REFERENCES teams.companies,
 actor text NOT NULL, event text NOT NULL, at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS event_org ON teams.events(company_id,id DESC);
CREATE TABLE IF NOT EXISTS teams.import_batches (
  id serial PRIMARY KEY, company_id uuid NOT NULL REFERENCES teams.companies,
  file_name text NOT NULL, source text NOT NULL DEFAULT 'paste',
  layout text NOT NULL DEFAULT 'records', sheet_name text, row_count integer NOT NULL,
  column_count integer NOT NULL, headers jsonb NOT NULL, mapping jsonb NOT NULL,
  rows jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS import_org ON teams.import_batches(company_id,created_at DESC);
CREATE TABLE IF NOT EXISTS teams.column_aliases (
  id serial PRIMARY KEY, company_id uuid NOT NULL REFERENCES teams.companies,
  alias_key text NOT NULL, header text NOT NULL,
  field text NOT NULL, hits integer NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(company_id,alias_key)
);
CREATE TABLE IF NOT EXISTS teams.shares (
  id uuid PRIMARY KEY, company_id uuid NOT NULL REFERENCES teams.companies,
  truck text NOT NULL, invite_hash text UNIQUE, driver_hash text UNIQUE,
  message_id bigint, last_update bigint NOT NULL DEFAULT -1,
  created_at timestamptz NOT NULL DEFAULT now(), bound_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '15 minutes',
  observed_at timestamptz, latitude double precision CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision CHECK (longitude BETWEEN -180 AND 180),
  CHECK ((driver_hash IS NULL) <> (invite_hash IS NULL)), UNIQUE(company_id,truck)
);
CREATE INDEX IF NOT EXISTS shares_expiry ON teams.shares(expires_at);
-- FORCE covers table owners. The app also filters by company explicitly.
DO $$
DECLARE tab text;
BEGIN
 FOREACH tab IN ARRAY ARRAY['import_batches','column_aliases','shares'] LOOP
   EXECUTE format('ALTER TABLE teams.%I ENABLE ROW LEVEL SECURITY',tab);
   EXECUTE format('ALTER TABLE teams.%I FORCE ROW LEVEL SECURITY',tab);
   EXECUTE format('DROP POLICY IF EXISTS tenant ON teams.%I',tab);
   EXECUTE format('CREATE POLICY tenant ON teams.%I USING (company_id = nullif(current_setting(''waypoint.company'',true),'''')::uuid) WITH CHECK (company_id = nullif(current_setting(''waypoint.company'',true),'''')::uuid)',tab);
 END LOOP;
END $$;
DROP POLICY IF EXISTS bot ON teams.shares;
CREATE POLICY bot ON teams.shares USING (current_setting('waypoint.bot',true)='on') WITH CHECK (current_setting('waypoint.bot',true)='on');
CREATE TABLE IF NOT EXISTS teams.pilot_migration(singleton boolean PRIMARY KEY CHECK(singleton),company_id uuid NOT NULL REFERENCES teams.companies, at timestamptz NOT NULL DEFAULT now());
COMMIT;
