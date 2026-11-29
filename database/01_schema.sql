\c postgres
DROP DATABASE IF EXISTS nyilih;
CREATE DATABASE nyilih;
\c nyilih

-- 1. Users Table (Members & Admins)
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    nim VARCHAR(15) UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    phone VARCHAR(20) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'member'
        CHECK (role IN ('admin', 'member')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Categories Table
CREATE TABLE categories (
    category_id SERIAL PRIMARY KEY,
    category_name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT
);

-- 3. Items Table
CREATE TABLE items (
    item_id SERIAL PRIMARY KEY,
    category_id INT NOT NULL REFERENCES categories(category_id) ON DELETE RESTRICT,
    item_code VARCHAR(20) UNIQUE NOT NULL,
    item_name VARCHAR(100) NOT NULL,
    total_stock INT NOT NULL CHECK (total_stock >= 0),
    available_stock INT NOT NULL CHECK (available_stock >= 0 AND available_stock <= total_stock),
    condition VARCHAR(20) NOT NULL DEFAULT 'Baik'
        CHECK (condition IN ('Baik', 'Rusak Ringan', 'Perbaikan')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Loans Table
CREATE TABLE loans (
    loan_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    approved_by INT REFERENCES users(user_id) ON DELETE SET NULL,
    event_name VARCHAR(100) NOT NULL,
    loan_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL CHECK (due_date >= loan_date),
    return_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'Menunggu'
        CHECK (status IN ('Menunggu', 'Dipinjam', 'Dikembalikan', 'Terlambat', 'Ditolak')),
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 5. Loan Details Table
CREATE TABLE loan_details (
    detail_id SERIAL PRIMARY KEY,
    loan_id INT NOT NULL REFERENCES loans(loan_id) ON DELETE CASCADE,   -- Delete details automatically if the parent loan is deleted
    item_id INT NOT NULL REFERENCES items(item_id) ON DELETE RESTRICT,  -- Block deleting an item if it has borrowing history
    quantity INT NOT NULL CHECK (quantity > 0),
    return_condition VARCHAR(50) DEFAULT 'Baik',
    UNIQUE (loan_id, item_id)                                           -- Prevent listing the same item twice in one loan
);

-- 6. Inventory Logs Table
CREATE TABLE inventory_logs (
    log_id SERIAL PRIMARY KEY,                                         
    item_id INT NOT NULL REFERENCES items(item_id) ON DELETE CASCADE,   -- Item whose stock changed (logs removed if item is deleted)
    loan_id INT REFERENCES loans(loan_id) ON DELETE SET NULL,           -- Related loan (kept as NULL for audit if loan is deleted)
    change_type VARCHAR(20) NOT NULL CHECK (change_type IN ('KELUAR', 'MASUK')), 
    qty_changed INT NOT NULL CHECK (qty_changed > 0),                   
    logged_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP              
);
