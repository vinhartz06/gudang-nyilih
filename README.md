# 📦 Gudang Nyilih

*Ambil, pakai, balikin.*

**Penulis:** Jonathan Vincent H. (24.K1.0065)

---

## Daftar Isi

- [Overview Proyek &amp; Tech Stack](#overview-proyek--tech-stack)
- [Prasyarat &amp; Cara Menjalankan](#prasyarat--cara-menjalankan)
- [Penjelasan Database (`database/`)](#penjelasan-database-database)
- [Backend &amp; Frontend](#backend--frontend)
- [Struktur Folder](#struktur-folder)
- [Backup &amp; Recovery Database](#backup--recovery-database)

---

## Overview Proyek & Tech Stack

**Gudang Nyilih** (*nyilih* berarti meminjam dalam bahasa Jawa) adalah sistem manajemen peminjaman dan sirkulasi inventaris berbasis web untuk organisasi kampus, himpunan mahasiswa, laboratorium, maupun ruang perlengkapan bersama. Aplikasi ini menggantikan pencatatan buku log manual dengan basis data relasional **PostgreSQL** yang menjaga keakuratan stok, transaksi peminjaman multi-barang secara atomik, dan pencatatan riwayat keluar-masuk barang secara otomatis.

### Tech Stack

- **Database:** PostgreSQL (skema 6 tabel 3NF, constraint integritas, trigger PL/pgSQL, indeks B-Tree, transaksi `BEGIN ... COMMIT`, serta backup & recovery via `pg_dump` / `pg_restore`).
- **Backend:** Node.js, Express, TypeScript, `pg` (`node-postgres`, *raw parameterized SQL* tanpa ORM), `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`.
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, SweetAlert2 (`sweetalert2`), `lucide-react`.

---

## Prasyarat & Cara Menjalankan

### Prasyarat

Pastikan perangkat lunak berikut sudah terpasang di komputer Anda:

- **Git**
- **PostgreSQL** (versi 14+ disarankan, beserta `psql` atau pgAdmin 4)
- **Node.js** (versi 18+ atau 20+) dan **npm**

### 1. Clone Repository

```bash
git clone <url-repository-anda>
cd gudang-nyilih
```

### 2. Siapkan Database PostgreSQL

Buka pgAdmin 4 atau `psql`, lalu jalankan skrip di folder `database/` **secara berurutan**:

1. `database/01_schema.sql` — Membuat database `nyilih` dan 6 tabel beserta constraint.
2. `database/02_triggers_indexes.sql` — Memasang trigger stok/log dan 4 indeks.
3. `database/03_seed.sql` — Mengisi data master awal (4 user, 5 kategori, 7 barang).

### 3. Konfigurasi & Jalankan Backend (`http://localhost:5000`)

Salin file contoh environment lalu sesuaikan dengan kredensial PostgreSQL lokal Anda:

```bash
cd backend
cp .env.example .env
```

Isi `backend/.env`:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=password_postgres_anda
DB_NAME=nyilih
JWT_SECRET=rahasia_jwt_lokal_anda
```

Lalu instal dependensi dan jalankan server:

```bash
npm install
npm run dev
```

### 4. Konfigurasi & Jalankan Frontend (`http://localhost:5173`)

Buka terminal baru dari root proyek:

```bash
cd frontend
cp .env.example .env
```

Pastikan isi `frontend/.env` mengarah ke URL backend:

```env
VITE_API_URL=http://localhost:5000/api
```

Lalu instal dependensi dan jalankan aplikasi web:

```bash
npm install
npm run dev
```

Buka `http://localhost:5173` di browser Anda.

---

## 🗄️ Penjelasan Database (`database/`)

Seluruh rancangan basis data tersimpan sebagai skrip SQL statis di folder `database/`:

### 1. Skema & Integritas (`01_schema.sql`)

Terdiri dari **6 tabel** yang memenuhi normalisasi **3NF**:

- `users`: Menyimpan akun `admin` dan `member` (`nim` unik dan *nullable* untuk admin non-mahasiswa, `email` unik, `password_hash`).
- `categories`: Kategori peralatan (`category_name` unik).
- `items`: Master barang dengan `total_stock >= 0`, `0 <= available_stock <= total_stock`, `condition` (`Baik`, `Rusak Ringan`, `Perbaikan`), dan FK `ON DELETE RESTRICT` ke `categories`.
- `loans`: Header peminjaman dengan `status` default `'Menunggu'`, `due_date >= loan_date`, dan FK ke peminjam (`user_id`) serta penyetuju (`approved_by`).
- `loan_details`: Tabel penghubung *Many-to-Many* antara `loans` dan `items` dengan `UNIQUE (loan_id, item_id)`, `quantity > 0`, `ON DELETE CASCADE` dari `loans`, dan `ON DELETE RESTRICT` ke `items`.
- `inventory_logs`: Catatan mutasi stok (`KELUAR` / `MASUK`) dengan `ON DELETE CASCADE` ke `items` dan `ON DELETE SET NULL` ke `loans`.

### 2. Trigger & Indeks (`02_triggers_indexes.sql`)

- **`trg_reduce_stock`** (`AFTER INSERT ON loan_details`): Otomatis mengurangi `items.available_stock` dan mencatat `'KELUAR'` di `inventory_logs`.
- **`trg_restore_stock`** (`AFTER UPDATE OF status ON loans`): Otomatis mengembalikan `items.available_stock` dan mencatat `'MASUK'` di `inventory_logs` **hanya satu kali** saat status berubah dari `'Menunggu'`/`'Dipinjam'`/`'Terlambat'` menjadi `'Dikembalikan'` atau `'Ditolak'`.
- **4 Indeks B-Tree:** `idx_items_name`, `idx_loans_status_due`, `idx_loans_user_id`, dan `idx_inventory_logs_item_id`.

### 3. Seeder Data Master (`03_seed.sql`)

Berisi data statis awal (4 user dengan hash `bcrypt`, 5 kategori, dan 7 barang). Data transaksi peminjaman tidak dimasukkan di seeder agar dapat diuji secara terpisah melalui skenario uji atau aplikasi web.

**Akun Demo:**

| Role                                  | Email                  | Password     | Akses                                                               |
| :------------------------------------ | :--------------------- | :----------- | :------------------------------------------------------------------ |
| **Admin** (`Pengurus Gudang`) | `admin1@gmail.com`   | `password` | Dashboard Admin (Kelola Peminjaman, Kelola Barang, Laporan & Audit) |
| **Admin** (`Pengurus Gudang`) | `admin2@gmail.com`   | `password` | Dashboard Admin                                                     |
| **Member** (`Peminjam`)       | `vincent@gmail.com`  | `password` | Katalog Barang, Keranjang, Pinjaman Saya                            |
| **Member** (`Peminjam`)       | `jonathan@gmail.com` | `password` | Katalog Barang, Keranjang, Pinjaman Saya                            |

*(Member baru juga bisa mendaftar langsung melalui tab **Daftar Member** di halaman login.)*

### 4. Daftar Query Wajib (`04_queries.sql`)

Berisi 10 query terstruktur yang juga dipakai langsung oleh backend:

- **Pencarian & Filter (Query 1–3):** Barang tersedia berkondisi `'Baik'`, pencarian `ILIKE`, dan filter pinjaman aktif/terlambat.
- **Agregasi & Pengurutan (Query 4–6):** Ringkasan stok per kategori (`LEFT JOIN`, `COALESCE`), barang paling sering dipinjam (`SUM`, `COUNT`), dan jumlah peminjaman per member (`HAVING`).
- **Multi-Table JOIN (Query 7–8):** Daftar peminjaman lengkap dengan nama peminjam & penyetuju (`JOIN` ganda ke `users`) serta rincian barang per transaksi.
- **Laporan Operasional (Query 9–10):** Laporan keterlambatan pengembalian (`CURRENT_DATE - due_date`, nomor HP peminjam, `STRING_AGG` daftar barang) dan laporan utilisasi stok + jumlah mutasi log.

### 5. Skenario Pengujian (`05_test_scenarios.sql`)

Mencakup 5 skenario uji untuk dijalankan di `psql`/pgAdmin: transaksi multi-barang valid (`COMMIT`), penolakan tanggal tidak valid (`CHECK`), verifikasi trigger pengembalian, *rollback* atomik saat stok barang ke-2 tidak mencukupi, dan `EXPLAIN ANALYZE` untuk uji indeks.

---

## ⚙️ Backend & Frontend

### Backend (`backend/`)

REST API menggunakan **Express + TypeScript + `pg`** tanpa ORM:

- `src/config/db.ts`: Konfigurasi `pg.Pool` dari variabel `DB_*` di `.env`.
- `src/middlewares/`: `auth.middleware.ts` (verifikasi JWT & guard `requireAdmin`) dan `error.middleware.ts` (menerjemahkan kode error PostgreSQL `23505`, `23514`, `23503`, `22P02` menjadi JSON yang jelas).
- `src/controllers/` & `src/routes/`: Endpoint `/api/auth`, `/api/items`, `/api/loans` (transaksi `BEGIN ... COMMIT / ROLLBACK` dengan `pool.connect()`), dan `/api/reports` (khusus admin).

### Frontend (`frontend/`)

Antarmuka web menggunakan **React + Vite + TypeScript + Tailwind CSS + SweetAlert2**:

- **Member (`Peminjam`):** Mengakses **Katalog Barang** (pencarian, filter kategori, filter tersedia), **Keranjang Peminjaman** (pengajuan multi-barang dengan konfirmasi SweetAlert2), dan **Pinjaman Saya**.
- **Admin (`Pengurus Gudang`):** Diarahkan khusus ke **Dashboard Admin** untuk mengelola peminjaman (setujui, tolak, tandai dikembalikan), mengelola master barang, serta memantau laporan SQL dan log mutasi.

---

## 📁 Struktur Folder

```text
gudang-nyilih/
├── database/                        # Skrip SQL murni PostgreSQL (dijalankan manual)
│   ├── 01_schema.sql                # DDL 6 tabel, PK, FK, UNIQUE, NOT NULL, & CHECK
│   ├── 02_triggers_indexes.sql      # Trigger stok/log otomatis & 4 indeks B-Tree
│   ├── 03_seed.sql                  # Data master awal (users, categories, items)
│   ├── 04_queries.sql               # 10 query wajib (filter, agregasi, JOIN, laporan)
│   └── 05_test_scenarios.sql        # 5 skenario uji (COMMIT, CHECK, trigger, ROLLBACK, EXPLAIN)
├── backend/                         # REST API (Node.js + Express + TypeScript + pg)
│   ├── src/
│   │   ├── config/db.ts             # Konfigurasi koneksi pool PostgreSQL
│   │   ├── controllers/             # Logika API & raw parameterized SQL query
│   │   ├── middlewares/             # Verifikasi JWT/role & pemetaan error PostgreSQL
│   │   ├── routes/                  # Definisi endpoint (/auth, /items, /loans, /reports)
│   │   ├── types/express.d.ts       # Tipe tambahan req.user untuk payload JWT
│   │   └── server.ts                # Entry point server Express (CORS, routes, error handler)
│   ├── .env.example                 # Contoh variabel environment backend
│   ├── package.json                 # Daftar dependensi & skrip npm backend
│   └── tsconfig.json                # Konfigurasi compiler TypeScript backend
├── frontend/                        # Aplikasi web (React + Vite + TypeScript + Tailwind)
│   ├── src/
│   │   ├── api/client.ts            # Wrapper fetch API + sisipkan token Bearer JWT
│   │   ├── components/              # Komponen UI (Navbar, ItemCard, LoanCartModal)
│   │   ├── pages/                   # Halaman utama (Auth, Catalog, MyLoans, AdminDashboard)
│   │   ├── types/index.ts           # Interface TypeScript untuk data API & UI
│   │   ├── utils/                   # Helper SweetAlert2 (alert.ts) & badge status (status.ts)
│   │   ├── App.tsx                  # Pengatur state login, keranjang, & proteksi role
│   │   └── main.tsx                 # Entry point React DOM
│   ├── .env.example                 # Contoh variabel environment frontend (VITE_API_URL)
│   ├── package.json                 # Daftar dependensi & skrip npm frontend
│   └── tailwind.config.js           # Konfigurasi tema warna & font Tailwind CSS
└── README.md                        # Dokumentasi utama & panduan menjalankan proyek
```

---

## 💾 Backup & Recovery Database

Untuk mencadangkan dan memulihkan database `nyilih` di PostgreSQL menggunakan `pg_dump` dan `pg_restore`:

1. **Backup (Membuat file cadangan terkompresi):**
   ```bash
   pg_dump -U postgres -d nyilih -F c -f backup_nyilih.dump
   ```

2. **Recovery (Memulihkan dari file backup):**
   *(Jika database `nyilih` belum ada di server baru, buat terlebih dahulu via `psql -U postgres -c "CREATE DATABASE nyilih;"`.)*
   ```bash
   pg_restore -U postgres -d nyilih --clean --if-exists backup_nyilih.dump
   ```

3. **Build Ulang dari Nol:**
   Seluruh skema, trigger, indeks, dan data master awal juga dapat dibangun ulang kapan saja dengan menjalankan `database/01_schema.sql` → `database/02_triggers_indexes.sql` → `database/03_seed.sql` secara berurutan.
