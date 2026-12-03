# Controllers — Penjelasan Fungsi & Query SQL (`backend/src/controllers`)

Seluruh controller menggunakan **raw parameterized SQL** (`$1, $2, ...`) melalui `pg` tanpa ORM. Tujuannya agar mekanisme **SQL Injection prevention**, **`JOIN`**, **agregasi**, **transaksi eksplisit (`BEGIN ... COMMIT / ROLLBACK`)**, dan **trigger database** terlihat jelas.

---

## 1. `auth.controller.ts` (Autentikasi)

### a. `register` (`POST /api/auth/register`)
Mendaftarkan akun `member` baru dengan password yang di-hash menggunakan `bcryptjs` (salt rounds `10`).

```sql
INSERT INTO users (nim, full_name, email, password_hash, phone, role)
VALUES ($1, $2, $3, $4, $5, 'member')
RETURNING user_id, nim, full_name, email, phone, role, created_at
```
- **Penjelasan Query:**
  - Role selalu dikunci `'member'` di sisi SQL agar user tidak bisa mendaftar sebagai `'admin'`.
  - `RETURNING ...` langsung mengembalikan data user baru (tanpa `password_hash`) untuk dibuatkan token JWT dalam 1 kali query.
  - Jika `nim` atau `email` sudah ada, constraint `UNIQUE` PostgreSQL melempar kode `23505` yang diterjemahkan `errorMiddleware` menjadi `409 Conflict`.

### b. `login` (`POST /api/auth/login`)
Memverifikasi email dan password user lalu mengeluarkan JWT (`7d`).

```sql
SELECT user_id, nim, full_name, email, password_hash, phone, role
FROM users
WHERE LOWER(email) = LOWER($1)
```
- **Penjelasan Query:**
  - `LOWER(email) = LOWER($1)` memastikan pencarian email tidak sensitif huruf besar/kecil.
  - Password plaintext dari request dibandingkan dengan `user.password_hash` di Node.js menggunakan `bcrypt.compare()`.

---

## 2. `item.controller.ts` (Katalog & Master Barang)

### a. `getItems` (`GET /api/items`)
Mengambil daftar barang beserta nama kategorinya, mendukung filter dinamis (`search`, `category_id`, `available_only`).

```sql
SELECT i.item_id, i.category_id, c.category_name, i.item_code, i.item_name,
       i.total_stock, i.available_stock, i.condition, i.created_at
FROM items i
JOIN categories c ON i.category_id = c.category_id
-- Contoh WHERE dinamis:
WHERE (i.item_name ILIKE $1 OR i.item_code ILIKE $1)
  AND i.category_id = $2
  AND i.available_stock > 0 AND i.condition = 'Baik'
ORDER BY i.item_name ASC
```
- **Penjelasan Query:**
  - `JOIN categories` menggabungkan tabel `items` (3NF) dengan `categories` untuk menampilkan `category_name`.
  - `ILIKE $1` melakukan pencarian kata kunci *case-insensitive* pada nama maupun kode barang (memanfaatkan indeks `idx_items_name`).
  - Semua kondisi filter dibangun dengan array `params` (`$1, $2, ...`) sehingga tetap aman dari SQL Injection.

### b. `getCategories` (`GET /api/items/categories`)
```sql
SELECT category_id, category_name, description
FROM categories
ORDER BY category_name ASC
```

### c. `createItem` (`POST /api/items` — Khusus Admin)
```sql
INSERT INTO items (category_id, item_code, item_name, total_stock, available_stock, condition)
VALUES ($1, $2, $3, $4, $4, $5)
RETURNING *
```
- **Penjelasan Query:**
  - Parameter `$4` dipakai untuk `total_stock` sekaligus `available_stock` awal.
  - Jika `total_stock < 0`, constraint `CHECK (total_stock >= 0)` menolak query (`23514`). Jika `item_code` duplikat, `UNIQUE` menolak (`23505`).

### d. `updateItem` (`PATCH /api/items/:id` — Khusus Admin)
```sql
UPDATE items
SET category_id = COALESCE($1, category_id),
    item_name = COALESCE($2, item_name),
    total_stock = COALESCE($3, total_stock),
    available_stock = COALESCE($4, available_stock),
    condition = COALESCE($5, condition)
WHERE item_id = $6
RETURNING *
```
- **Penjelasan Query:**
  - `COALESCE($1, category_id)` mempertahankan nilai lama jika field tersebut tidak dikirim di body `PATCH` (bernilai `null`), sehingga update parsial cukup 1 query.
  - Constraint `CHECK (available_stock >= 0 AND available_stock <= total_stock)` tetap dijaga otomatis oleh PostgreSQL.

---

## 3. `loan.controller.ts` (Peminjaman, Transaksi & Pengembalian)

### a. `getLoans` (`GET /api/loans`)
Menampilkan daftar pinjaman beserta detail item di dalamnya. `member` hanya melihat pinjamannya sendiri (`WHERE l.user_id = $1`), sedangkan `admin` melihat semua.

```sql
SELECT l.loan_id, l.user_id,
       borrower.full_name AS borrower_name, borrower.nim AS borrower_nim, borrower.phone AS borrower_phone,
       l.approved_by, approver.full_name AS approved_by_name,
       l.event_name, l.loan_date, l.due_date, l.return_date, l.status, l.notes, l.created_at,
       COALESCE(
         JSON_AGG(
           JSON_BUILD_OBJECT(
             'detail_id', ld.detail_id, 'item_id', i.item_id, 'item_code', i.item_code,
             'item_name', i.item_name, 'category_name', c.category_name,
             'quantity', ld.quantity, 'return_condition', ld.return_condition
           )
           ORDER BY i.item_name ASC
         ) FILTER (WHERE ld.detail_id IS NOT NULL),
         '[]'
       ) AS items
FROM loans l
JOIN users borrower ON l.user_id = borrower.user_id
LEFT JOIN users approver ON l.approved_by = approver.user_id
LEFT JOIN loan_details ld ON l.loan_id = ld.loan_id
LEFT JOIN items i ON ld.item_id = i.item_id
LEFT JOIN categories c ON i.category_id = c.category_id
-- Jika member: WHERE l.user_id = $1
GROUP BY l.loan_id, borrower.full_name, borrower.nim, borrower.phone, approver.full_name
ORDER BY l.created_at DESC
```
- **Penjelasan Query:**
  - Tabel `users` di-join 2 kali dengan alias berbeda: `borrower` (wajib ada) dan `approver` (`LEFT JOIN` karena saat status `'Menunggu'`, `approved_by` masih `NULL`).
  - `JSON_AGG(JSON_BUILD_OBJECT(...))` menggabungkan banyak baris `loan_details` menjadi satu array JSON `items` per `loan_id` langsung di PostgreSQL (menghindari N+1 query).

### b. `createLoan` (`POST /api/loans` — Transaksi Atomik)
Mengajukan peminjaman multi-barang menggunakan **1 koneksi khusus** (`pool.connect()`).

```sql
BEGIN;

INSERT INTO loans (user_id, event_name, due_date, notes, status)
VALUES ($1, $2, $3, $4, 'Menunggu')
RETURNING *;

-- Diulang untuk setiap barang di keranjang:
INSERT INTO loan_details (loan_id, item_id, quantity)
VALUES ($1, $2, $3);

COMMIT; -- atau ROLLBACK jika ada error
```
- **Penjelasan Query & Trigger:**
  - Status awal `'Menunggu'` langsung memesan stok agar tidak terjadi *race condition* (dua user meminjam barang terakhir bersamaan).
  - Setiap `INSERT INTO loan_details` otomatis memicu trigger **`trg_reduce_stock`**: mengurangi `items.available_stock` dan mencatat `'KELUAR'` di `inventory_logs`.
  - Jika barang ke-2 stoknya kurang (`available_stock < 0` → error `23514`) atau tanggal kembali tidak valid (`due_date < loan_date`), blok `catch` menjalankan `ROLLBACK` sehingga header `loans` dan semua `loan_details` batal tersimpan secara atomik.

### c. `updateLoanStatus` (`PATCH /api/loans/:id` — Khusus Admin)
Mengubah status menjadi `'Dipinjam'`, `'Ditolak'`, `'Terlambat'`, atau `'Dikembalikan'`.

```sql
BEGIN;

-- (Jika status = 'Dikembalikan' dan ada return_condition)
UPDATE loan_details
SET return_condition = $1
WHERE detail_id = $2 AND loan_id = $3;

UPDATE loans
SET status = $1,
    approved_by = COALESCE(approved_by, $2),
    return_date = COALESCE($3, return_date)
WHERE loan_id = $4
RETURNING *;

COMMIT;
```
- **Penjelasan Query & Trigger:**
  - Aplikasi **tidak** meng-update `items.available_stock` secara manual.
  - Saat `loans.status` berubah dari `'Menunggu'`/`'Dipinjam'`/`'Terlambat'` menjadi `'Dikembalikan'` atau `'Ditolak'`, trigger **`trg_restore_stock`** otomatis mengembalikan stok ke `items.available_stock` dan mencatat `'MASUK'` di `inventory_logs`.

---

## 4. `report.controller.ts` (Laporan Admin — dari `04_queries.sql`)

Semua endpoint di file ini hanya dapat diakses oleh `admin`.

### a. `getOverdueReport` (`GET /api/reports/overdue`)
```sql
SELECT l.loan_id, u.full_name AS nama_peminjam, u.phone AS nomor_hp,
       l.event_name, l.due_date AS tenggat_kembali,
       (CURRENT_DATE - l.due_date) AS hari_terlambat,
       STRING_AGG(i.item_name || ' (' || ld.quantity || 'x)', ', ') AS daftar_barang
FROM loans l
JOIN users u ON l.user_id = u.user_id
JOIN loan_details ld ON l.loan_id = ld.loan_id
JOIN items i ON ld.item_id = i.item_id
WHERE l.status IN ('Dipinjam', 'Terlambat')
  AND l.due_date < CURRENT_DATE
GROUP BY l.loan_id, u.full_name, u.phone, l.event_name, l.due_date
ORDER BY hari_terlambat DESC
```
- **Penjelasan Query:** Menghitung selisih hari keterlambatan `(CURRENT_DATE - l.due_date)` dan menggabungkan seluruh nama barang dalam 1 pinjaman memakai `STRING_AGG(..., ', ')`. Memanfaatkan indeks `idx_loans_status_due`.

### b. `getUtilizationReport` (`GET /api/reports/utilization`)
Menjalankan 2 query paralel (`Promise.all`):
1. **Per Barang:** menghitung `(i.total_stock - i.available_stock) AS sedang_dipinjam` dan subquery `(SELECT COUNT(*)::int FROM inventory_logs il WHERE il.item_id = i.item_id) AS total_mutasi_log`.
2. **Per Kategori:** `LEFT JOIN items` + `COUNT(i.item_id)` + `COALESCE(SUM(...), 0)` agar kategori yang belum punya barang tetap tampil dengan angka `0`.

### c. `getPopularItems` (`GET /api/reports/popular`)
```sql
SELECT i.item_code, i.item_name,
       COUNT(ld.detail_id)::int AS frekuensi_dipinjam,
       COALESCE(SUM(ld.quantity), 0)::int AS total_unit_dipinjam
FROM items i
JOIN loan_details ld ON i.item_id = ld.item_id
GROUP BY i.item_id, i.item_code, i.item_name
ORDER BY total_unit_dipinjam DESC
```
- **Penjelasan Query:** Mengurutkan barang paling sering dipinjam berdasarkan total unit (`SUM(ld.quantity)`) dan jumlah transaksi (`COUNT(ld.detail_id)`).

### d. `getInventoryLogs` (`GET /api/reports/logs`)
```sql
SELECT il.log_id, il.item_id, i.item_code, i.item_name,
       il.loan_id, l.event_name, il.change_type, il.qty_changed, il.logged_at
FROM inventory_logs il
JOIN items i ON il.item_id = i.item_id
LEFT JOIN loans l ON il.loan_id = l.loan_id
ORDER BY il.logged_at DESC
LIMIT 100
```
- **Penjelasan Query:** Menampilkan jejak audit keluar-masuk barang (`KELUAR`/`MASUK`) yang terisi otomatis oleh trigger, dibatasi 100 catatan terbaru (`LEFT JOIN loans` menjaga log tetap tampil meski `loan_id` bernilai `NULL`).
