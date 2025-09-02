-- This schema is for SQLite

-- Users table with secure password hashing and soft deletes
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    passwordHash TEXT NOT NULL,
    role TEXT NOT NULL,
    permissions TEXT NOT NULL, -- Stored as a JSON array string
    forcePasswordChange INTEGER NOT NULL DEFAULT 1, -- Boolean (1 for true, 0 for false)
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT -- For soft deletes
);

-- Invoices table with soft deletes
CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY,
    invoiceType TEXT NOT NULL,
    data TEXT NOT NULL, -- Stored as a JSON string of the calculation result
    orderId TEXT NOT NULL,
    customerName TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,
    deleted_at TEXT -- For soft deletes
);
CREATE INDEX IF NOT EXISTS idx_invoices_orderId ON invoices(orderId);
CREATE INDEX IF NOT EXISTS idx_invoices_customerName ON invoices(customerName);


-- Coupons table
CREATE TABLE IF NOT EXISTS coupons (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    percent REAL NOT NULL,
    cap REAL,
    appliesTo TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1 -- Boolean (1 for true, 0 for false)
);

-- RSA plans table
CREATE TABLE IF NOT EXISTS rsas (
    id TEXT PRIMARY KEY,
    sku TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    specialPrice REAL NOT NULL,
    active INTEGER NOT NULL DEFAULT 1 -- Boolean (1 for true, 0 for false)
);

-- Audit logs table for tracking critical admin actions
CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    admin_user_id TEXT NOT NULL,
    action TEXT NOT NULL,
    target_id TEXT,
    details TEXT, -- Stored as a JSON string for extra context
    created_at TEXT NOT NULL,
    FOREIGN KEY (admin_user_id) REFERENCES users(id)
);
