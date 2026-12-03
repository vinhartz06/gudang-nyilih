# Routes — Pemetaan Endpoint API (`backend/src/routes`)

Folder ini menghubungkan URL HTTP dan method REST ke fungsi controller serta memasang *middleware guard* (`authenticateToken` dan `requireAdmin`).

---

## 1. `auth.routes.ts` (Prefix: `/api/auth`)

```ts
router.post('/register', register);
router.post('/login', login);
```

| Method & Path | Middleware | Controller & Query Utama |
| :--- | :--- | :--- |
| `POST /api/auth/register` | Publik | `register` → `INSERT INTO users ... VALUES (..., 'member') RETURNING ...` |
| `POST /api/auth/login` | Publik | `login` → `SELECT ... FROM users WHERE LOWER(email) = LOWER($1)` |

---

## 2. `item.routes.ts` (Prefix: `/api/items`)

```ts
router.get('/', authenticateToken, getItems);
router.get('/categories', authenticateToken, getCategories);
router.post('/', authenticateToken, requireAdmin, createItem);
router.patch('/:id', authenticateToken, requireAdmin, updateItem);
```

| Method & Path | Middleware | Controller & Query Utama |
| :--- | :--- | :--- |
| `GET /api/items` | `authenticateToken` | `getItems` → `SELECT ... FROM items i JOIN categories c ...` (mendukung `?search=`, `?category_id=`, `?available_only=true`) |
| `GET /api/items/categories` | `authenticateToken` | `getCategories` → `SELECT ... FROM categories ORDER BY category_name ASC` |
| `POST /api/items` | `authenticateToken`, `requireAdmin` | `createItem` → `INSERT INTO items (...) VALUES (...) RETURNING *` |
| `PATCH /api/items/:id` | `authenticateToken`, `requireAdmin` | `updateItem` → `UPDATE items SET ... COALESCE(...) WHERE item_id = $6 RETURNING *` |

---

## 3. `loan.routes.ts` (Prefix: `/api/loans`)

```ts
router.get('/', authenticateToken, getLoans);
router.post('/', authenticateToken, createLoan);
router.patch('/:id', authenticateToken, requireAdmin, updateLoanStatus);
```

| Method & Path | Middleware | Controller & Query Utama |
| :--- | :--- | :--- |
| `GET /api/loans` | `authenticateToken` | `getLoans` → `SELECT ... JSON_AGG(...) FROM loans l JOIN users ...` (member hanya melihat miliknya, admin melihat semua) |
| `POST /api/loans` | `authenticateToken` | `createLoan` → Transaksi `BEGIN` → `INSERT INTO loans` → loop `INSERT INTO loan_details` (memicu `trg_reduce_stock`) → `COMMIT` / `ROLLBACK` |
| `PATCH /api/loans/:id` | `authenticateToken`, `requireAdmin` | `updateLoanStatus` → Transaksi `BEGIN` → `UPDATE loan_details` (opsional) → `UPDATE loans SET status = $1 ...` (memicu `trg_restore_stock` jika `'Dikembalikan'`/`'Ditolak'`) → `COMMIT` |

---

## 4. `report.routes.ts` (Prefix: `/api/reports`)

Seluruh route laporan diproteksi `authenticateToken` + `requireAdmin` karena berisi data agregasi operasional dan kontak peminjam (`phone`).

```ts
router.get('/overdue', authenticateToken, requireAdmin, getOverdueReport);
router.get('/utilization', authenticateToken, requireAdmin, getUtilizationReport);
router.get('/popular', authenticateToken, requireAdmin, getPopularItems);
router.get('/logs', authenticateToken, requireAdmin, getInventoryLogs);
```

| Method & Path | Query Sumber (`04_queries.sql`) | Kegunaan |
| :--- | :--- | :--- |
| `GET /api/reports/overdue` | Query 9 | Daftar pinjaman terlambat + nomor HP + `hari_terlambat` + `STRING_AGG` barang |
| `GET /api/reports/utilization` | Query 10 & Query 4 | Utilisasi stok per barang (`sedang_dipinjam`, `total_mutasi_log`) & ringkasan per kategori |
| `GET /api/reports/popular` | Query 5 | Peringkat barang paling sering dipinjam (`COUNT`, `SUM`) |
| `GET /api/reports/logs` | Audit `inventory_logs` | 100 riwayat mutasi stok terbaru (`KELUAR` / `MASUK`) |
