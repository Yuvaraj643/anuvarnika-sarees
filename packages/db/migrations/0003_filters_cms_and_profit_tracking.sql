-- Add Dynamic Filter Values & Profit Tracking columns to products
ALTER TABLE products ADD COLUMN filter_values_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE products ADD COLUMN cost_price_paise INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN delivery_cost_paise INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN other_charges_paise INTEGER NOT NULL DEFAULT 0;

-- Snapshot Cost & Profit columns on order_items at time of purchase
ALTER TABLE order_items ADD COLUMN cost_price_paise INTEGER NOT NULL DEFAULT 0;
ALTER TABLE order_items ADD COLUMN delivery_cost_paise INTEGER NOT NULL DEFAULT 0;
ALTER TABLE order_items ADD COLUMN other_charges_paise INTEGER NOT NULL DEFAULT 0;

-- Dynamic Admin Filters CMS tables
CREATE TABLE IF NOT EXISTS filter_groups (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS filter_groups_slug_idx ON filter_groups (slug);
CREATE INDEX IF NOT EXISTS filter_groups_order_idx ON filter_groups (display_order);

CREATE TABLE IF NOT EXISTS filter_options (
  id TEXT PRIMARY KEY NOT NULL,
  group_id TEXT NOT NULL REFERENCES filter_groups(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  slug TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS filter_options_group_idx ON filter_options (group_id);
