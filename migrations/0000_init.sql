-- InvoicePro D1 Database Schema
-- Version: 1
-- Notes: This file initializes the entire database schema and seeds it with default data.

-- Drop existing tables to ensure a clean slate on re-runs
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS invoices;
DROP TABLE IF EXISTS rsa_plans;
DROP TABLE IF EXISTS coupons;
DROP TABLE IF EXISTS users;

-- Users Table: Manages application users and their roles.
CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    role TEXT CHECK(role IN ('Admin', 'User')) NOT NULL DEFAULT 'User',
    created_at INTEGER DEFAULT (unixepoch()),
    updated_at INTEGER,
    deleted_at INTEGER -- Soft delete timestamp
);

-- Coupons Table: Stores discount coupons managed by Admins.
CREATE TABLE coupons (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    percent REAL NOT NULL,
    cap REAL, -- Optional cap on the discount amount
    applies_to TEXT CHECK(applies_to IN ('ALL', 'TYRE', 'BATTERY')) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT 1,
    created_at INTEGER DEFAULT (unixepoch()),
    updated_at INTEGER
);

-- RSA Plans Table: Stores Roadside Assistance plans managed by Admins.
CREATE TABLE rsa_plans (
    id TEXT PRIMARY KEY,
    sku TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    special_price REAL NOT NULL,
    active BOOLEAN NOT NULL DEFAULT 1,
    created_at INTEGER DEFAULT (unixepoch()),
    updated_at INTEGER
);

-- Invoices Table: Stores immutable snapshots of all generated invoices.
CREATE TABLE invoices (
    id TEXT PRIMARY KEY,
    invoice_type TEXT NOT NULL, -- 'tyre', 'battery', or 'outsourced'
    order_id TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    net_invoice REAL NOT NULL,
    inputs_json TEXT NOT NULL, -- JSON blob of the input form data
    result_json TEXT NOT NULL, -- JSON blob of the entire calculation result
    created_by TEXT NOT NULL, -- Email of the user who created it
    created_at INTEGER DEFAULT (unixepoch()),
    deleted_at INTEGER, -- Soft delete timestamp
    deleted_by TEXT -- Email of the admin who deleted it
);

-- Audit Logs Table: Tracks important administrative actions.
CREATE TABLE audit_logs (
    id TEXT PRIMARY KEY,
    admin_user_email TEXT NOT NULL,
    action TEXT NOT NULL, -- e.g., 'DELETE_INVOICE', 'DELETE_USER'
    target_id TEXT NOT NULL, -- The ID of the item that was actioned upon
    details TEXT, -- Optional JSON blob for more context
    created_at INTEGER DEFAULT (unixepoch())
);


-- SEED DATA --
-- Note: It's crucial to change the admin user's email to your own.

-- Create a default Admin user.
-- IMPORTANT: Replace 'admin@example.com' with the email you will use to log in via Cloudflare Access.
INSERT INTO users (id, email, role) VALUES
('b46a11a7-4723-4e89-8b63-987771d466c2', 'admin@example.com', 'Admin');

-- Seed with some sample coupons.
INSERT INTO coupons (id, code, percent, cap, applies_to, active) VALUES
('c7a7f411-1a3b-4c2f-8b9a-7e1d5e3c8b4a', 'SAVE10', 10, 1000, 'ALL', 1),
('f2b5e1c9-8d6a-4b3c-9a1d-5e3c8b4a7f1e', 'TYRE500', 0, 500, 'TYRE', 1),
('a1b2c3d4-5e6f-7a8b-9c0d-1e2f3a4b5c6d', 'BATTERY5', 5, NULL, 'BATTERY', 0);

-- Seed with some sample RSA plans.
INSERT INTO rsa_plans (id, sku, name, special_price, active) VALUES
('r1a2b3c4-d5e6-f7a8-b9c0-d1e2f3a4b5c6', 'RSA-STD-1Y', 'Standard RSA 1-Year', 499, 1),
('s9a8b7c6-d5e4-f3a2-b1c0-d9e8f7a6b5c4', 'RSA-PREM-1Y', 'Premium RSA 1-Year', 899, 1);