-- DSEARCH PostgreSQL Schema (Production Reference)
-- Supports Handshake TLD/SLD websites, on-chain profiles, preferences, and anonymous search logs.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS websites (
  id                TEXT PRIMARY KEY,
  domain            TEXT NOT NULL,
  base_domain       TEXT NOT NULL,
  domain_type       TEXT NOT NULL CHECK (domain_type IN ('TLD', 'SLD')),
  url               TEXT NOT NULL UNIQUE,
  protocol          TEXT NOT NULL CHECK (protocol IN ('https', 'http')),
  title             TEXT NOT NULL,
  description       TEXT NOT NULL DEFAULT '',
  favicon_url       TEXT,
  language          CHAR(2) NOT NULL DEFAULT 'EN',
  technology        TEXT,
  schema_type       TEXT,
  dnssec_status     TEXT NOT NULL CHECK (dnssec_status IN ('valid', 'missing_ds', 'expired_signature', 'bogus', 'na')),
  tls_status        TEXT NOT NULL CHECK (tls_status IN ('valid_dane', 'valid_ca', 'expired_cert', 'unavailable', 'na')),
  tls_type          TEXT,
  content_category  TEXT NOT NULL,
  indexed_at        DATE NOT NULL,
  last_crawled_at   DATE NOT NULL,
  relevance_score   NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
  is_parked         BOOLEAN NOT NULL DEFAULT FALSE,
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  search_vector     TSVECTOR GENERATED ALWAYS AS (
    setweight(to_tsvector('simple', coalesce(domain, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(description, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(content_category, '')), 'C')
  ) STORED
);

CREATE TABLE IF NOT EXISTS profiles (
  id                TEXT PRIMARY KEY,
  hns_domain        TEXT NOT NULL UNIQUE,
  base_domain       TEXT NOT NULL,
  domain_type       TEXT NOT NULL CHECK (domain_type IN ('TLD', 'SLD')),
  display_name      TEXT NOT NULL,
  description       TEXT NOT NULL DEFAULT '',
  avatar_url        TEXT,
  language          CHAR(2) NOT NULL DEFAULT 'EN',
  nostr_pubkey      TEXT,
  x_username        TEXT,
  pkdns             TEXT,
  website_url       TEXT,
  metadata_json     JSONB NOT NULL DEFAULT '{}'::jsonb,
  verified_onchain  BOOLEAN NOT NULL DEFAULT FALSE,
  dnssec_status     TEXT NOT NULL CHECK (dnssec_status IN ('valid', 'missing_ds', 'expired_signature', 'bogus', 'na')),
  tls_status        TEXT NOT NULL CHECK (tls_status IN ('valid_dane', 'valid_ca', 'expired_cert', 'unavailable', 'na')),
  indexed_at        DATE NOT NULL,
  updated_at        DATE NOT NULL,
  relevance_score   NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
  search_vector     TSVECTOR GENERATED ALWAYS AS (
    setweight(to_tsvector('simple', coalesce(hns_domain, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(display_name, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(description, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(pkdns, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(x_username, '')), 'C')
  ) STORED
);

CREATE TABLE IF NOT EXISTS search_preferences (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_scope      TEXT NOT NULL DEFAULT 'tld' CHECK (domain_scope IN ('tld', 'sld', 'both')),
  content_type      TEXT NOT NULL DEFAULT 'all' CHECK (content_type IN ('all', 'websites', 'profiles')),
  connection_type   TEXT NOT NULL DEFAULT 'all' CHECK (connection_type IN ('all', 'dnssec')),
  language          CHAR(2) NOT NULL DEFAULT 'EN',
  theme             TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark', 'system')),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS search_logs (
  id                BIGSERIAL PRIMARY KEY,
  query             TEXT NOT NULL,
  result_count      INTEGER NOT NULL,
  selected_result   TEXT,
  timestamp         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast lookup, full-text search, filtering, and autocomplete
CREATE INDEX IF NOT EXISTS idx_websites_search ON websites USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS idx_websites_domain_trgm ON websites USING GIN (domain gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_websites_title_trgm ON websites USING GIN (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_websites_filters ON websites (domain_type, dnssec_status, language, is_active);
CREATE INDEX IF NOT EXISTS idx_websites_score ON websites (relevance_score DESC);

CREATE INDEX IF NOT EXISTS idx_profiles_search ON profiles USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS idx_profiles_domain_trgm ON profiles USING GIN (hns_domain gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_profiles_name_trgm ON profiles USING GIN (display_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_profiles_score ON profiles (relevance_score DESC);
