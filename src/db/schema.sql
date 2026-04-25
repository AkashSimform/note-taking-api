-- Notes Database Schema
-- SQLite with FTS5 for full-text search
-- Based on data-model.md specification

-- Main notes table
CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL CHECK(length(title) >= 1 AND length(title) <= 500),
  content TEXT NOT NULL CHECK(length(content) >= 1 AND length(content) <= 100000),
  tags TEXT CHECK(json_valid(tags) OR tags IS NULL),
  summary TEXT,
  summaryModelVersion TEXT,
  summaryGeneratedAt TEXT,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
  version INTEGER NOT NULL DEFAULT 1
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_notes_updated_at ON notes(updatedAt DESC);
CREATE INDEX IF NOT EXISTS idx_notes_created_at ON notes(createdAt DESC);
CREATE INDEX IF NOT EXISTS idx_notes_tags ON notes(tags);

-- Full-text search virtual table using FTS5
CREATE VIRTUAL TABLE IF NOT EXISTS notes_fts USING fts5(
  title,
  content,
  content='notes',
  content_rowid='rowid'
);

-- Triggers to keep FTS table in sync with notes table
CREATE TRIGGER IF NOT EXISTS notes_fts_insert AFTER INSERT ON notes BEGIN
  INSERT INTO notes_fts(rowid, title, content)
  VALUES (NEW.rowid, NEW.title, NEW.content);
END;

CREATE TRIGGER IF NOT EXISTS notes_fts_update AFTER UPDATE ON notes BEGIN
  UPDATE notes_fts
  SET title = NEW.title, content = NEW.content
  WHERE rowid = OLD.rowid;
END;

CREATE TRIGGER IF NOT EXISTS notes_fts_delete AFTER DELETE ON notes BEGIN
  DELETE FROM notes_fts WHERE rowid = OLD.rowid;
END;

-- Trigger to update updatedAt timestamp on modification
CREATE TRIGGER IF NOT EXISTS notes_updated_at AFTER UPDATE ON notes BEGIN
  UPDATE notes SET updatedAt = datetime('now') WHERE id = NEW.id;
END;

