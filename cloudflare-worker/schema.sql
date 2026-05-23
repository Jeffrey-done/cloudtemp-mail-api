-- schema.sql
-- Run: npx wrangler d1 execute temp_email_db --remote --file=schema.sql

CREATE TABLE IF NOT EXISTS raw_mails (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message_id TEXT,
    source TEXT,
    address TEXT,
    subject TEXT,
    message TEXT,
    html TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_raw_mails_address ON raw_mails(address);
CREATE INDEX IF NOT EXISTS idx_raw_mails_created_at ON raw_mails(created_at);

CREATE TABLE IF NOT EXISTS address (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_address_name ON address(name);
