BEGIN;
CREATE TABLE IF NOT EXISTS import_batches (
  id serial PRIMARY KEY, file_name text NOT NULL, source text NOT NULL DEFAULT 'paste',
  layout text NOT NULL DEFAULT 'records', sheet_name text, row_count integer NOT NULL,
  column_count integer NOT NULL, headers jsonb NOT NULL, mapping jsonb NOT NULL,
  rows jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS column_aliases (
  id serial PRIMARY KEY, alias_key text NOT NULL UNIQUE, header text NOT NULL,
  field text NOT NULL, hits integer NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE SCHEMA IF NOT EXISTS waypoint;
CREATE TABLE IF NOT EXISTS waypoint.shares (
  id uuid PRIMARY KEY, truck text UNIQUE NOT NULL, invite_hash text UNIQUE,
  driver_hash text UNIQUE, message_id bigint, last_update bigint NOT NULL DEFAULT -1,
  created_at timestamptz NOT NULL DEFAULT now(), bound_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '15 minutes',
  observed_at timestamptz, latitude double precision CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision CHECK (longitude BETWEEN -180 AND 180),
  CHECK ((driver_hash IS NULL) <> (invite_hash IS NULL))
);
CREATE INDEX IF NOT EXISTS shares_expiry ON waypoint.shares(expires_at);
COMMIT;
