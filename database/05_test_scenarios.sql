-- SCENARIO 1: Valid Multi-Item Loan Transactions (Expected: COMMIT succeeds)
-- 1A. Multi-item loan (later returned in Scenario 3)
BEGIN;
INSERT INTO loans (user_id, approved_by, event_name, loan_date, due_date, status, notes)
VALUES (4, 1, 'Pelatihan Jurnalistik', CURRENT_DATE, CURRENT_DATE + INTERVAL '2 days', 'Dipinjam', 'Liputan kegiatan kampus');

INSERT INTO loan_details (loan_id, item_id, quantity)
VALUES (currval('loans_loan_id_seq'), 3, 2), -- Borrow 2 Handy Talkies
       (currval('loans_loan_id_seq'), 5, 1); -- Borrow 1 Kabel Roll
COMMIT;

-- 1B. Active multi-item loan (remains 'Dipinjam' for 04_queries.sql reports)
BEGIN;
INSERT INTO loans (user_id, approved_by, event_name, loan_date, due_date, status, notes)
VALUES (3, 1, 'Seminar Nasional Teknologi', CURRENT_DATE, CURRENT_DATE + INTERVAL '3 days', 'Dipinjam', 'Digunakan di Aula Utama');

INSERT INTO loan_details (loan_id, item_id, quantity)
VALUES (currval('loans_loan_id_seq'), 1, 1), -- Borrow 1 Proyektor Epson
       (currval('loans_loan_id_seq'), 4, 2); -- Borrow 2 Mic Wireless
COMMIT;

-- 1C. Overdue loan (due_date in the past, for Query 9 Overdue Loans Report)
BEGIN;
INSERT INTO loans (user_id, approved_by, event_name, loan_date, due_date, status, notes)
VALUES (4, 2, 'Workshop Desain UI/UX', CURRENT_DATE - INTERVAL '5 days', CURRENT_DATE - INTERVAL '2 days', 'Terlambat', 'Belum dikembalikan melewati tenggat');

INSERT INTO loan_details (loan_id, item_id, quantity)
VALUES (currval('loans_loan_id_seq'), 7, 1); -- Borrow 1 Kamera Sony A6000
COMMIT;

-- 1D. Pending loan request (default status 'Menunggu', stock reserved)
BEGIN;
INSERT INTO loans (user_id, event_name, loan_date, due_date, notes)
VALUES (3, 'Rapat Kerja Himpunan', CURRENT_DATE, CURRENT_DATE + INTERVAL '1 day', 'Menunggu persetujuan admin');

INSERT INTO loan_details (loan_id, item_id, quantity)
VALUES (currval('loans_loan_id_seq'), 2, 1); -- Reserve 1 Layar Proyektor
COMMIT;

-- SCENARIO 2: Constraint Violation Rejection (Expected: ERROR check constraint)
-- Attempting due_date earlier than loan_date -> rejected by CHECK (due_date >= loan_date)
INSERT INTO loans (user_id, event_name, loan_date, due_date, status)
VALUES (3, 'Acara Invalid', '2026-11-30', '2026-11-25', 'Dipinjam');

-- SCENARIO 3: Trigger Verification (Stock Deduction & Restoration + Audit Log)
-- Check stock & logs before/after returning the loan created in Scenario 1
SELECT item_id, item_name, total_stock, available_stock FROM items WHERE item_id = 3;
UPDATE loans SET status = 'Dikembalikan', return_date = CURRENT_DATE
WHERE event_name = 'Pelatihan Jurnalistik';
SELECT item_id, item_name, total_stock, available_stock FROM items WHERE item_id = 3;
SELECT * FROM inventory_logs WHERE item_id = 3 ORDER BY logged_at DESC LIMIT 4;

-- SCENARIO 4: Atomic Transaction Rollback on Insufficient Stock
-- Item 1 succeeds, Item 2 requests 999 units -> fails CHECK (available_stock >= 0) -> full ROLLBACK
BEGIN;
INSERT INTO loans (user_id, approved_by, event_name, loan_date, due_date, status)
VALUES (3, 1, 'Acara Over-Quota', CURRENT_DATE, CURRENT_DATE + INTERVAL '1 day', 'Dipinjam');

INSERT INTO loan_details (loan_id, item_id, quantity)
VALUES (currval('loans_loan_id_seq'), 5, 1); -- Valid: 1 Kabel Roll

INSERT INTO loan_details (loan_id, item_id, quantity)
VALUES (currval('loans_loan_id_seq'), 7, 999); -- Invalid: exceeds stock -> triggers ROLLBACK
COMMIT;
-- Verify no orphan loan 'Acara Over-Quota' exists:
SELECT * FROM loans WHERE event_name = 'Acara Over-Quota';

-- SCENARIO 5: Index Verification via EXPLAIN ANALYZE
EXPLAIN ANALYZE
SELECT * FROM loans WHERE status = 'Dipinjam' AND due_date < CURRENT_DATE;