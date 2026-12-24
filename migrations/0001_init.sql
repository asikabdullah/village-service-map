-- Village Service Map: full schema. Plain SQLite, no virtual tables, so `wrangler d1 export` always works.
CREATE TABLE areas (
  id INTEGER PRIMARY KEY,
  parent_id INTEGER,
  level INTEGER NOT NULL,              -- 1 division, 2 district, 3 upazila, 4 union/pourashava, 5 village
  kind TEXT NOT NULL,                  -- division | district | upazila | union | pourashava | village
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  slug TEXT NOT NULL,
  path TEXT NOT NULL UNIQUE,           -- feni/feni-sadar/sarishadi/village
  lat REAL, lon REAL,
  url TEXT NOT NULL DEFAULT '',
  code TEXT NOT NULL DEFAULT '',       -- BBS geocode
  source TEXT NOT NULL DEFAULT ''
);
CREATE INDEX areas_parent ON areas(parent_id, name_en);
CREATE INDEX areas_level_lat ON areas(level, lat);

CREATE TABLE places (
  id INTEGER PRIMARY KEY,
  category TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  address_bn TEXT NOT NULL DEFAULT '',
  hours TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  area_id INTEGER NOT NULL,
  area_path TEXT NOT NULL,
  lat REAL, lon REAL,
  approx INTEGER NOT NULL DEFAULT 0,   -- 1 = position is only the area centre
  verified_at TEXT NOT NULL DEFAULT '',-- date the owner checked it, empty = not checked
  featured_until TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'live', -- live | hidden
  source TEXT NOT NULL DEFAULT 'user', -- user | admin | osm | overture | geonames | gov
  source_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX places_area ON places(area_path, status, category);
CREATE UNIQUE INDEX places_source ON places(source, source_id) WHERE source_id <> '';

-- Prefix search index. kind 1 = area, 2 = place.
CREATE TABLE terms (
  kind INTEGER NOT NULL,
  term TEXT NOT NULL,
  ref INTEGER NOT NULL,
  PRIMARY KEY (kind, term, ref)
) WITHOUT ROWID;

CREATE TABLE notices (
  id INTEGER PRIMARY KEY,
  area_id INTEGER NOT NULL, area_path TEXT NOT NULL,
  title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '',
  contact TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL, expires_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'live',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX notices_area ON notices(area_path, status, expires_at);

CREATE TABLE prices (
  id INTEGER PRIMARY KEY,
  area_id INTEGER NOT NULL, area_path TEXT NOT NULL,
  market TEXT NOT NULL, item TEXT NOT NULL, unit TEXT NOT NULL,
  price REAL NOT NULL, price_max REAL,
  date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'live',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX prices_area ON prices(area_path, status, date);

CREATE TABLE donors (
  id INTEGER PRIMARY KEY,
  area_id INTEGER NOT NULL, area_path TEXT NOT NULL,
  name TEXT NOT NULL, blood_group TEXT NOT NULL, phone TEXT NOT NULL,
  last_donated TEXT NOT NULL DEFAULT '',
  consent INTEGER NOT NULL DEFAULT 0,  -- never shown unless 1
  status TEXT NOT NULL DEFAULT 'live',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX donors_area ON donors(area_path, status, blood_group);

CREATE TABLE sponsors (
  id INTEGER PRIMARY KEY,
  area_id INTEGER NOT NULL, area_path TEXT NOT NULL,
  title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '', link TEXT NOT NULL DEFAULT '',
  starts_at TEXT NOT NULL, ends_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'live',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX sponsors_area ON sponsors(area_path, status, ends_at);

CREATE TABLE payments (
  id INTEGER PRIMARY KEY,
  payer_name TEXT NOT NULL, payer_phone TEXT NOT NULL DEFAULT '',
  method TEXT NOT NULL, trxid TEXT NOT NULL DEFAULT '',
  amount REAL NOT NULL, purpose TEXT NOT NULL,
  place_id INTEGER, sponsor_id INTEGER,
  paid_at TEXT NOT NULL, valid_until TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX payments_trx ON payments(method, trxid) WHERE trxid <> '';
CREATE INDEX payments_date ON payments(paid_at);

-- Everything the public sends waits here. Nothing is shown before approval.
CREATE TABLE submissions (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,                  -- place | business | village | price | notice | donor | correction | takedown
  area_id INTEGER,
  payload TEXT NOT NULL,
  sender TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new',  -- new | approved | rejected
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  decided_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX submissions_status ON submissions(status, id);

CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE rate (key TEXT PRIMARY KEY, day TEXT NOT NULL, n INTEGER NOT NULL);
