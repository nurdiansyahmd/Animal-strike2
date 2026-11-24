-- =====================================================================
-- ANIMAL STRIKE v5.8 — Cloud Save tables
-- Run once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run
-- =====================================================================

CREATE TABLE IF NOT EXISTS players (
  id          UUID PRIMARY KEY,
  token_hash  TEXT        NOT NULL,          -- SHA-256 of the secret token (the token itself is never stored)
  name        TEXT        NOT NULL DEFAULT 'Player',
  xp          INT         NOT NULL DEFAULT 0,
  matches     INT         NOT NULL DEFAULT 0,
  wins        INT         NOT NULL DEFAULT 0,
  losses      INT         NOT NULL DEFAULT 0,
  draws       INT         NOT NULL DEFAULT 0,
  kills       INT         NOT NULL DEFAULT 0,
  deaths      INT         NOT NULL DEFAULT 0,
  assists     INT         NOT NULL DEFAULT 0,
  hs          INT         NOT NULL DEFAULT 0,
  dmg         BIGINT      NOT NULL DEFAULT 0,
  mvps        INT         NOT NULL DEFAULT 0,
  play_secs   INT         NOT NULL DEFAULT 0,
  best        INT         NOT NULL DEFAULT 0,
  off_day     DATE,                          -- BOT / offline XP limit per day
  off_xp      INT         NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS matches (
  id        BIGSERIAL   PRIMARY KEY,
  mode      TEXT        NOT NULL,
  map       TEXT,
  online    BOOLEAN     NOT NULL,            -- true = online room (counts for leaderboards later)
  duration  INT         NOT NULL DEFAULT 0,  -- seconds, measured by the server for online matches
  ended_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS match_players (
  match_id   BIGINT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_id  UUID   NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  result     TEXT   NOT NULL CHECK (result IN ('win', 'loss', 'draw')),
  kills      INT    NOT NULL DEFAULT 0,
  deaths     INT    NOT NULL DEFAULT 0,
  assists    INT    NOT NULL DEFAULT 0,
  hs         INT    NOT NULL DEFAULT 0,
  dmg        INT    NOT NULL DEFAULT 0,
  mvp        INT    NOT NULL DEFAULT 0,
  xp         INT    NOT NULL DEFAULT 0,
  PRIMARY KEY (match_id, player_id)
);

CREATE INDEX IF NOT EXISTS match_players_player_idx ON match_players (player_id);
CREATE INDEX IF NOT EXISTS matches_ended_idx        ON matches (ended_at);
CREATE INDEX IF NOT EXISTS players_xp_idx           ON players (xp DESC);

-- Block the public Supabase REST API (anon / authenticated keys) from these tables.
-- server.js connects as the database owner, so it is not affected by RLS.
ALTER TABLE players       ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches       ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_players ENABLE ROW LEVEL SECURITY;
