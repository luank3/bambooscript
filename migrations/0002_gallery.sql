CREATE TABLE IF NOT EXISTS gallery_items (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  author_name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  code TEXT NOT NULL,
  thumbnail_data TEXT NOT NULL DEFAULT '',
  likes INTEGER NOT NULL DEFAULT 0,
  remixes INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_gallery_created_at
  ON gallery_items (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_gallery_likes
  ON gallery_items (likes DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_gallery_category_created
  ON gallery_items (category, created_at DESC);
