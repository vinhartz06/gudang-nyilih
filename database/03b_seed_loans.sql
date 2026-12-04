-- Seeder data untuk transaksi peminjaman (loans & loan_details).
-- Jalankan setelah 01_schema.sql, 02_triggers_indexes.sql, dan 03_seed.sql.
--
-- Catatan:
-- Untuk peminjaman berstatus akhir 'Dikembalikan' atau 'Ditolak', data dimasukkan
-- terlebih dahulu sebagai 'Dipinjam' / 'Menunggu' lalu di-UPDATE agar trigger
-- trg_reduce_stock ('KELUAR') dan trg_restore_stock ('MASUK') berjalan berpasangan
-- sehingga items.available_stock dan inventory_logs tetap sinkron.

-- 1. Selesai / Dikembalikan tepat waktu (Vincent)
BEGIN;
INSERT INTO loans (user_id, approved_by, event_name, loan_date, due_date, status, notes)
VALUES (
    3, 1,
    'Seminar Kewirausahaan Mahasiswa',
    CURRENT_DATE - INTERVAL '14 days',
    CURRENT_DATE - INTERVAL '11 days',
    'Dipinjam',
    'Digunakan di Ruang Auditorium Lt. 3'
);

INSERT INTO loan_details (loan_id, item_id, quantity)
VALUES (currval('loans_loan_id_seq'), 1, 1), -- 1x Proyektor Epson EB-X500
       (currval('loans_loan_id_seq'), 2, 1), -- 1x Layar Tripod Proyektor 70 Inch
       (currval('loans_loan_id_seq'), 4, 2); -- 2x Mic Wireless Sennheiser Dual

UPDATE loans
SET status = 'Dikembalikan',
    return_date = CURRENT_DATE - INTERVAL '11 days'
WHERE loan_id = currval('loans_loan_id_seq');
COMMIT;

-- 2. Selesai / Dikembalikan terlambat dengan catatan kondisi (Jonathan)
BEGIN;
INSERT INTO loans (user_id, approved_by, event_name, loan_date, due_date, status, notes)
VALUES (
    4, 2,
    'Festival Musik Kampus',
    CURRENT_DATE - INTERVAL '10 days',
    CURRENT_DATE - INTERVAL '8 days',
    'Dipinjam',
    'Koordinasi panggung dan kelistrikan booth'
);

INSERT INTO loan_details (loan_id, item_id, quantity)
VALUES (currval('loans_loan_id_seq'), 3, 4), -- 4x Handy Talky Baofeng UV-5R
       (currval('loans_loan_id_seq'), 5, 2); -- 2x Kabel Roll Uticon 15 Meter

UPDATE loan_details
SET return_condition = 'Rusak Ringan'
WHERE loan_id = currval('loans_loan_id_seq')
  AND item_id = 5;

UPDATE loans
SET status = 'Dikembalikan',
    return_date = CURRENT_DATE - INTERVAL '7 days'
WHERE loan_id = currval('loans_loan_id_seq');
COMMIT;

-- 3. Ditolak (Jonathan)
BEGIN;
INSERT INTO loans (user_id, approved_by, event_name, loan_date, due_date, status, notes)
VALUES (
    4, NULL,
    'Kegiatan Eksternal Non-Kampus',
    CURRENT_DATE - INTERVAL '5 days',
    CURRENT_DATE - INTERVAL '3 days',
    'Menunggu',
    'Pengajuan peminjaman kamera untuk acara luar'
);

INSERT INTO loan_details (loan_id, item_id, quantity)
VALUES (currval('loans_loan_id_seq'), 7, 1); -- 1x Kamera Sony A6000 Kit

UPDATE loans
SET status = 'Ditolak',
    approved_by = 2,
    notes = 'Ditolak: inventaris hanya untuk kegiatan resmi organisasi kampus'
WHERE loan_id = currval('loans_loan_id_seq');
COMMIT;

-- 4. Terlambat / Overdue (Jonathan)
BEGIN;
INSERT INTO loans (user_id, approved_by, event_name, loan_date, due_date, status, notes)
VALUES (
    4, 2,
    'Workshop Desain UI/UX',
    CURRENT_DATE - INTERVAL '6 days',
    CURRENT_DATE - INTERVAL '2 days',
    'Terlambat',
    'Belum dikembalikan melewati tenggat pengembalian'
);

INSERT INTO loan_details (loan_id, item_id, quantity)
VALUES (currval('loans_loan_id_seq'), 7, 1), -- 1x Kamera Sony A6000 Kit
       (currval('loans_loan_id_seq'), 6, 1); -- 1x Kabel HDMI 10 Meter + Splitter
COMMIT;

-- 5. Belum selesai / Dipinjam namun sudah melewati jatuh tempo (Vincent)
BEGIN;
INSERT INTO loans (user_id, approved_by, event_name, loan_date, due_date, status, notes)
VALUES (
    3, 1,
    'Pelatihan Jurnalistik',
    CURRENT_DATE - INTERVAL '4 days',
    CURRENT_DATE - INTERVAL '1 day',
    'Dipinjam',
    'Liputan kegiatan pers mahasiswa'
);

INSERT INTO loan_details (loan_id, item_id, quantity)
VALUES (currval('loans_loan_id_seq'), 3, 3), -- 3x Handy Talky Baofeng UV-5R
       (currval('loans_loan_id_seq'), 5, 1); -- 1x Kabel Roll Uticon 15 Meter
COMMIT;

-- 6. Belum selesai / Sedang dipinjam aktif sesuai jadwal (Vincent)
BEGIN;
INSERT INTO loans (user_id, approved_by, event_name, loan_date, due_date, status, notes)
VALUES (
    3, 1,
    'Seminar Nasional Teknologi',
    CURRENT_DATE,
    CURRENT_DATE + INTERVAL '3 days',
    'Dipinjam',
    'Digunakan di Aula Utama'
);

INSERT INTO loan_details (loan_id, item_id, quantity)
VALUES (currval('loans_loan_id_seq'), 1, 1), -- 1x Proyektor Epson EB-X500
       (currval('loans_loan_id_seq'), 4, 2), -- 2x Mic Wireless Sennheiser Dual
       (currval('loans_loan_id_seq'), 6, 1); -- 1x Kabel HDMI 10 Meter + Splitter
COMMIT;

-- 7. Menunggu persetujuan admin / Belum diproses (Jonathan)
BEGIN;
INSERT INTO loans (user_id, approved_by, event_name, loan_date, due_date, status, notes)
VALUES (
    4, NULL,
    'Rapat Kerja Himpunan',
    CURRENT_DATE,
    CURRENT_DATE + INTERVAL '2 days',
    'Menunggu',
    'Menunggu persetujuan pengurus gudang'
);

INSERT INTO loan_details (loan_id, item_id, quantity)
VALUES (currval('loans_loan_id_seq'), 2, 1), -- 1x Layar Tripod Proyektor 70 Inch
       (currval('loans_loan_id_seq'), 3, 2); -- 2x Handy Talky Baofeng UV-5R
COMMIT;
