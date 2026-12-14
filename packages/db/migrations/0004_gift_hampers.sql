-- Gift Hampers Catalog, Order Hamper Items & Custom Hamper Requests
CREATE TABLE IF NOT EXISTS hampers (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  collection TEXT NOT NULL DEFAULT 'classic',
  subtitle TEXT,
  description TEXT NOT NULL,
  contents_json TEXT NOT NULL DEFAULT '[]',
  occasions_json TEXT NOT NULL DEFAULT '[]',
  bangle_sizes_json TEXT NOT NULL DEFAULT '["2.2","2.4","2.6","2.8"]',
  packaging_details TEXT,
  dispatch_days TEXT NOT NULL DEFAULT '3–5 business days',
  base_price_paise INTEGER NOT NULL,
  mrp_paise INTEGER NOT NULL,
  cost_price_paise INTEGER NOT NULL DEFAULT 0,
  delivery_cost_paise INTEGER NOT NULL DEFAULT 0,
  other_charges_paise INTEGER NOT NULL DEFAULT 0,
  stock_qty INTEGER NOT NULL DEFAULT 5,
  reserved_stock INTEGER NOT NULL DEFAULT 0,
  variants_json TEXT NOT NULL DEFAULT '[]',
  images_json TEXT NOT NULL DEFAULT '[]',
  is_featured INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS hampers_slug_idx ON hampers (slug);
CREATE INDEX IF NOT EXISTS hampers_collection_idx ON hampers (collection);

CREATE TABLE IF NOT EXISTS order_hamper_items (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  hamper_id TEXT NOT NULL REFERENCES hampers(id),
  title TEXT NOT NULL,
  collection TEXT NOT NULL,
  variant_id TEXT NOT NULL,
  variant_name TEXT NOT NULL,
  bangle_size TEXT,
  gift_message TEXT,
  sku TEXT NOT NULL,
  price_paise INTEGER NOT NULL,
  cost_price_paise INTEGER NOT NULL DEFAULT 0,
  delivery_cost_paise INTEGER NOT NULL DEFAULT 0,
  other_charges_paise INTEGER NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL,
  total_paise INTEGER NOT NULL,
  image_url TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS order_hamper_items_order_idx ON order_hamper_items (order_id);

CREATE TABLE IF NOT EXISTS custom_hamper_requests (
  id TEXT PRIMARY KEY NOT NULL,
  request_number TEXT NOT NULL UNIQUE,
  user_id TEXT,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  saree_type TEXT NOT NULL,
  saree_color TEXT NOT NULL,
  saree_design TEXT,
  bangles_selection TEXT NOT NULL,
  bangle_size TEXT NOT NULL,
  earrings_selection TEXT NOT NULL,
  accessories_json TEXT NOT NULL DEFAULT '[]',
  occasion TEXT NOT NULL,
  packaging TEXT NOT NULL,
  gift_message TEXT,
  preferred_delivery_date TEXT,
  quoted_price_paise INTEGER,
  admin_notes TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS custom_hamper_req_num_idx ON custom_hamper_requests (request_number);
CREATE INDEX IF NOT EXISTS custom_hamper_status_idx ON custom_hamper_requests (status);

-- Seed Starter Classic & Royal Gift Hampers (Admin can edit/delete anytime)
INSERT OR IGNORE INTO hampers (
  id, title, slug, collection, subtitle, description,
  contents_json, occasions_json, bangle_sizes_json,
  packaging_details, dispatch_days, base_price_paise, mrp_paise,
  cost_price_paise, delivery_cost_paise, other_charges_paise,
  stock_qty, reserved_stock, variants_json, images_json,
  is_featured, is_active, display_order, created_at, updated_at
) VALUES
(
  'hmp_classic_01',
  'AnuVarnika Classic Hamper',
  'anuvarnika-classic-hamper',
  'classic',
  'Saree, bangles, earrings, standard gift box & thank-you card',
  'A thoughtfully curated traditional gifting box featuring a graceful AnuVarnika saree paired with matching festive bangles, coordinated earrings, a standard rigid gift box, and a handwritten thank-you card.',
  '["Handpicked Festive Saree (with matching blouse piece)","Coordinated Traditional Bangles Set","Matching Festive Earrings","Standard Signature Gift Box","Personalised Thank-You Card"]',
  '["Birthday","Festival","Just Because","Anniversary"]',
  '["2.2","2.4","2.6","2.8"]',
  'Ivory & antique-gold rigid signature gift box with satin ribbon wrap',
  '3–5 business days',
  200000,
  249900,
  125000,
  12000,
  8000,
  8,
  0,
  '[{"id":"hvar_cl_rose","colorName":"Dusty Rose","colorHex":"#C48B8E","sku":"HMP-CL-ROSE","pricePaise":200000,"stockQty":4},{"id":"hvar_cl_plum","colorName":"Deep Plum","colorHex":"#5A2838","sku":"HMP-CL-PLUM","pricePaise":219900,"stockQty":4}]',
  '[{"id":"himg_cl_1","imageUrl":"https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=85","label":"Full Hamper","displayOrder":0},{"id":"himg_cl_2","imageUrl":"https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=900&q=85","label":"Close-up of Saree","displayOrder":1},{"id":"himg_cl_3","imageUrl":"https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=85","label":"Accessories","displayOrder":2},{"id":"himg_cl_4","imageUrl":"https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=900&q=85","label":"Gift Packaging","displayOrder":3}]',
  1,
  1,
  1,
  1740000000000,
  1740000000000
),
(
  'hmp_royal_01',
  'AnuVarnika Royal Hamper',
  'anuvarnika-royal-hamper',
  'royal',
  'Premium saree, designer earrings, bangles, extra accessories & luxury box',
  'Our elevated heirloom gifting experience: a premium AnuVarnika silk saree accompanied by designer jhumka earrings, stone-studded bangles, extra styling accessories (potli & bindi set), greeting card, and a velvet-lined luxury keepsake box.',
  '["Premium Zari Silk Saree (with blouse piece)","Designer Kundan / Jhumka Earrings","Stone-Studded Festive Bangles","Extra Accessories (Embroidered Potli & Bindi Set)","Gold-Foiled Greeting Card","Luxury Velvet Keepsake Gift Box"]',
  '["Wedding","Anniversary","Festival","Birthday"]',
  '["2.2","2.4","2.6","2.8"]',
  'Velvet-lined deep plum & antique gold luxury keepsake trunk with wax seal',
  '3–5 business days',
  299900,
  379900,
  185000,
  15000,
  12000,
  6,
  0,
  '[{"id":"hvar_ry_gold","colorName":"Royal Gold & Maroon","colorHex":"#7A231E","sku":"HMP-RY-GOLD","pricePaise":299900,"stockQty":3},{"id":"hvar_ry_ivory","colorName":"Ivory & Rose Gold","colorHex":"#D4AF37","sku":"HMP-RY-IVRY","pricePaise":329900,"stockQty":3}]',
  '[{"id":"himg_ry_1","imageUrl":"https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=900&q=85","label":"Full Hamper","displayOrder":0},{"id":"himg_ry_2","imageUrl":"https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=85","label":"Close-up of Saree","displayOrder":1},{"id":"himg_ry_3","imageUrl":"https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=85","label":"Designer Accessories","displayOrder":2},{"id":"himg_ry_4","imageUrl":"https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=900&q=85","label":"Luxury Box","displayOrder":3}]',
  1,
  1,
  2,
  1740000000000,
  1740000000000
);
