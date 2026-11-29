-- SEARCH & FILTERING

-- Query 1: Find all items currently available to borrow and in 'Baik' condition
SELECT i.item_code, i.item_name, c.category_name, i.available_stock, i.total_stock
FROM items i
JOIN categories c ON i.category_id = c.category_id
WHERE i.available_stock > 0 AND i.condition = 'Baik'
ORDER BY i.item_name ASC;

-- Query 2: Search items by keyword (case-insensitive)
SELECT item_id, item_code, item_name, available_stock, condition
FROM items
WHERE item_name ILIKE '%proyektor%' OR item_code ILIKE '%PRJ%';

-- Query 3: Filter active and overdue loans
SELECT loan_id, event_name, loan_date, due_date, status
FROM loans
WHERE status IN ('Dipinjam', 'Terlambat')
ORDER BY due_date ASC;

-- SORTING & AGGREGATION

-- Query 4: Total item types and physical units per category
SELECT c.category_name,
       COUNT(i.item_id) AS total_jenis_barang,
       COALESCE(SUM(i.total_stock), 0) AS total_unit_fisik,
       COALESCE(SUM(i.available_stock), 0) AS unit_tersedia
FROM categories c
LEFT JOIN items i ON c.category_id = i.category_id
GROUP BY c.category_id, c.category_name
ORDER BY total_unit_fisik DESC;

-- Query 5: Most frequently borrowed items ranked by total quantity borrowed
SELECT i.item_code, i.item_name,
       COUNT(ld.detail_id) AS frekuensi_dipinjam,
       SUM(ld.quantity) AS total_unit_dipinjam
FROM items i
JOIN loan_details ld ON i.item_id = ld.item_id
GROUP BY i.item_id, i.item_code, i.item_name
ORDER BY total_unit_dipinjam DESC;

-- Query 6: Member borrowing activity count (members with >= 1 loan)
SELECT u.nim, u.full_name, COUNT(l.loan_id) AS jumlah_peminjaman
FROM users u
JOIN loans l ON u.user_id = l.user_id
WHERE u.role = 'member'
GROUP BY u.user_id, u.nim, u.full_name
HAVING COUNT(l.loan_id) >= 1
ORDER BY jumlah_peminjaman DESC;

-- MULTI-TABLE JOINS

-- Query 7: Full loan list showing borrower name and approving admin name
SELECT l.loan_id,
       borrower.full_name AS nama_peminjam,
       borrower.nim,
       approver.full_name AS disetujui_oleh,
       l.event_name,
       l.loan_date,
       l.due_date,
       l.status
FROM loans l
JOIN users borrower ON l.user_id = borrower.user_id
LEFT JOIN users approver ON l.approved_by = approver.user_id
ORDER BY l.loan_date DESC;

-- Query 8: Detailed item breakdown per loan transaction
SELECT l.loan_id,
       u.full_name AS peminjam,
       l.event_name,
       c.category_name,
       i.item_code,
       i.item_name,
       ld.quantity,
       l.status
FROM loans l
JOIN users u ON l.user_id = u.user_id
JOIN loan_details ld ON l.loan_id = ld.loan_id
JOIN items i ON ld.item_id = i.item_id
JOIN categories c ON i.category_id = c.category_id
ORDER BY l.loan_id ASC, i.item_name ASC;

-- USER-FACING REPORTS

-- Query 9: Overdue Loans Report
SELECT l.loan_id,
       u.full_name AS nama_peminjam,
       u.phone AS nomor_hp,
       l.event_name,
       l.due_date AS tenggat_kembali,
       (CURRENT_DATE - l.due_date) AS hari_terlambat,
       STRING_AGG(i.item_name || ' (' || ld.quantity || 'x)', ', ') AS daftar_barang
FROM loans l
JOIN users u ON l.user_id = u.user_id
JOIN loan_details ld ON l.loan_id = ld.loan_id
JOIN items i ON ld.item_id = i.item_id
WHERE l.status IN ('Dipinjam', 'Terlambat')
  AND l.due_date < CURRENT_DATE
GROUP BY l.loan_id, u.full_name, u.phone, l.event_name, l.due_date
ORDER BY hari_terlambat DESC;

-- Query 10: Stock Utilization & Audit Summary Report
SELECT i.item_code,
       i.item_name,
       c.category_name,
       i.total_stock,
       i.available_stock,
       (i.total_stock - i.available_stock) AS sedang_dipinjam,
       (SELECT COUNT(*) FROM inventory_logs il WHERE il.item_id = i.item_id) AS total_mutasi_log
FROM items i
JOIN categories c ON i.category_id = c.category_id
ORDER BY sedang_dipinjam DESC, i.item_name ASC;