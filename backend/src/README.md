# Backend API — Gudang Nyilih

REST API untuk sistem peminjaman inventaris **Gudang Nyilih** (*"Ambil, pakai, balikin"*), dibangun dengan **Node.js + Express + TypeScript + `pg` (PostgreSQL)** tanpa ORM agar seluruh query SQL, `JOIN`, agregasi, dan transaksi `BEGIN ... COMMIT` terlihat jelas untuk mata kuliah **Data Management**.

---

## 1. Tools & Library Utama

| Package | Fungsi |
| :--- | :--- |
| `express` | Framework HTTP server & routing REST API |
| `pg` (`node-postgres`) | Driver PostgreSQL dengan *connection pool* & *parameterized query* (`$1, $2, ...`) |
| `bcryptjs` | Hashing password (`register`) dan verifikasi hash (`login`) |
| `jsonwebtoken` | Membuat dan memverifikasi token JWT untuk autentikasi & role (`admin` / `member`) |
| `cors` | Mengizinkan request lintas origin dari frontend (`React + Vite`) |
| `dotenv` | Memuat variabel environment dari `.env` (`PORT`, `DB_*`, `JWT_SECRET`) |

---

## 2. Penjelasan `src/server.ts` (Baris per Baris)

```ts
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.routes';
import itemRoutes from './routes/item.routes';
import loanRoutes from './routes/loan.routes';
import reportRoutes from './routes/report.routes';
import { errorMiddleware } from './middlewares/error.middleware';
```
- **Baris 1–9:** Mengimpor Express, CORS, `dotenv`, 4 grup router (`/api/auth`, `/api/items`, `/api/loans`, `/api/reports`), dan `errorMiddleware` sebagai penangkap error terpusat.

```ts
dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;
```
- **Baris 11–14:** Memuat isi file `.env` ke `process.env`, membuat instance `app` Express, dan menentukan port server (`5000` jika `PORT` tidak diset).

```ts
app.use(cors());
app.use(express.json());
```
- **Baris 16–17:**
  - `cors()` membuka akses agar frontend di port berbeda (mis. `localhost:5173`) bisa memanggil API.
  - `express.json()` mem-parsing body request berformat JSON menjadi `req.body`.

```ts
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'gudang-nyilih-api' });
});
```
- **Baris 19–21:** Endpoint *health check* sederhana untuk memastikan server API hidup.

```ts
app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/reports', reportRoutes);
```
- **Baris 23–26:** Mendaftarkan 4 grup endpoint utama sesuai domainnya.

```ts
app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
});

app.use(errorMiddleware);

app.listen(PORT, () => {
  console.log(`Gudang Nyilih API running on http://localhost:${PORT}`);
});
```
- **Baris 28–36:**
  - Middleware `404` menangani URL yang tidak cocok dengan route mana pun.
  - `errorMiddleware` dipasang **paling akhir** agar semua `next(err)` dari controller (termasuk error constraint/trigger PostgreSQL) diproses menjadi JSON yang rapi.
  - `app.listen(...)` menjalankan server HTTP di `PORT`.

---

## 3. Ringkasan Endpoint API

| Prefix | Akses | Deskripsi |
| :--- | :--- | :--- |
| `GET /api/health` | Publik | Cek status server API |
| `/api/auth/*` | Publik | Registrasi `member` & login (`JWT`) |
| `/api/items/*` | Login (`member`/`admin`) + tulis khusus `admin` | Katalog barang, filter, kategori, tambah/ubah barang |
| `/api/loans/*` | Login (`member`/`admin`) + ubah status khusus `admin` | Daftar pinjaman, checkout transaksi `BEGIN...COMMIT`, approve/tolak/kembali |
| `/api/reports/*` | Khusus `admin` | Laporan keterlambatan, utilisasi stok, barang terpopuler, log mutasi |

---

## 4. Menjalankan Backend

```bash
cp .env.example .env   # sesuaikan DB_PASSWORD & JWT_SECRET
npm install
npm run dev            # mode development (ts-node-dev)
npm run typecheck      # cek tipe TypeScript
npm run build          # compile ke folder dist/
```
