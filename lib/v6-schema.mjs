// =====================================================================
// Telangana Echo 6.0 — Non-destructive Schema Extensions
// Adds tables & columns for Multi-AI stats, 3-language translations,
// audio caching, media metadata & cleanup history.
// =====================================================================

function safeAddColumn(db, table, col, def) {
  try {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def};`)
  } catch {
    // Column already exists — safe to ignore
  }
}

export function initV6Schema(db) {
  // Non-destructive article metadata extensions
  safeAddColumn(db, 'articles', 'source_revision', 'INTEGER DEFAULT 1')
  safeAddColumn(db, 'articles', 'tags', "TEXT DEFAULT ''")
  safeAddColumn(db, 'articles', 'subcategory', "TEXT DEFAULT ''")
  safeAddColumn(db, 'articles', 'img_alt', "TEXT DEFAULT ''")
  safeAddColumn(db, 'articles', 'source_info', "TEXT DEFAULT ''")
  safeAddColumn(db, 'articles', 'language_primary', "TEXT DEFAULT 'en'")
  safeAddColumn(db, 'articles', 'audio_status', "TEXT DEFAULT 'none'")
  safeAddColumn(db, 'articles', 'audio_revision', 'INTEGER DEFAULT 0')

  // Non-destructive media metadata extensions
  safeAddColumn(db, 'media', 'asset_id', "TEXT DEFAULT ''")
  safeAddColumn(db, 'media', 'folder', "TEXT DEFAULT 'telangana-echo/articles'")
  safeAddColumn(db, 'media', 'width', 'INTEGER DEFAULT 0')
  safeAddColumn(db, 'media', 'height', 'INTEGER DEFAULT 0')
  safeAddColumn(db, 'media', 'format', "TEXT DEFAULT ''")
  safeAddColumn(db, 'media', 'caption', "TEXT DEFAULT ''")
  safeAddColumn(db, 'media', 'credit', "TEXT DEFAULT ''")
  safeAddColumn(db, 'media', 'upload_status', "TEXT DEFAULT 'ready'")
  safeAddColumn(db, 'media', 'article_id', "TEXT DEFAULT ''")

  db.exec(`
    CREATE TABLE IF NOT EXISTS ai_provider_stats (
      provider TEXT PRIMARY KEY,
      model TEXT DEFAULT '',
      last_ok_at INTEGER DEFAULT 0,
      last_err_at INTEGER DEFAULT 0,
      last_latency_ms INTEGER DEFAULT 0,
      total_requests INTEGER DEFAULT 0,
      total_errors INTEGER DEFAULT 0,
      last_error TEXT DEFAULT '',
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS article_translations (
      id TEXT PRIMARY KEY,
      article_id TEXT NOT NULL,
      lang TEXT NOT NULL,
      headline TEXT DEFAULT '',
      subheadline TEXT DEFAULT '',
      summary TEXT DEFAULT '',
      body TEXT DEFAULT '',
      img_caption TEXT DEFAULT '',
      seo_title TEXT DEFAULT '',
      seo_desc TEXT DEFAULT '',
      social_caption TEXT DEFAULT '',
      breaking_text TEXT DEFAULT '',
      provider TEXT DEFAULT '',
      model TEXT DEFAULT '',
      source_revision INTEGER DEFAULT 1,
      status TEXT DEFAULT 'draft',
      manual_edit INTEGER DEFAULT 0,
      approved_by TEXT DEFAULT '',
      updated_at INTEGER NOT NULL,
      UNIQUE(article_id, lang)
    );
    CREATE INDEX IF NOT EXISTS idx_art_trans_article ON article_translations(article_id);

    CREATE TABLE IF NOT EXISTS audio_cache (
      id TEXT PRIMARY KEY,
      article_id TEXT DEFAULT '',
      lang TEXT NOT NULL,
      voice TEXT DEFAULT 'default',
      revision INTEGER DEFAULT 1,
      provider TEXT DEFAULT 'google-tts',
      text_hash TEXT NOT NULL,
      status TEXT DEFAULT 'ready',
      created_at INTEGER NOT NULL,
      UNIQUE(text_hash, lang, voice)
    );
    CREATE INDEX IF NOT EXISTS idx_audio_cache_art ON audio_cache(article_id, lang);
  `)
}
