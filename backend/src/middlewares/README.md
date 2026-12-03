# Middlewares — Keamanan JWT & Pemetaan Error PostgreSQL (`backend/src/middlewares`)

Folder ini berisi dua middleware utama yang menjaga **kontrol akses** dan menerjemahkan **error constraint/trigger PostgreSQL** menjadi respon HTTP JSON yang mudah dipahami pengguna.

---

## 1. `auth.middleware.ts` (Autentikasi & Otorisasi)

Middleware ini tidak menjalankan query SQL karena data identitas (`user_id`, `role`, `nim`, `full_name`) sudah disimpan di dalam payload token JWT saat `login` / `register`.

### a. `authenticateToken`
Memeriksa header `Authorization: Bearer <token>`:
```ts
const authHeader = req.headers.authorization;
const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
```
- Jika token tidak ada → `401 Unauthorized` (`"Token autentikasi tidak ditemukan..."`).
- Memverifikasi signature token dengan `jwt.verify(token, secret)`.
- Jika valid → mengisi `req.user` (bertipe `JwtUserPayload` dari `src/types/express.d.ts`) dan lanjut ke `next()`.
- Jika token palsu/kedaluwarsa → `401 Unauthorized`.

### b. `requireAdmin`
Dipasang setelah `authenticateToken` pada endpoint khusus pengurus gudang:
```ts
if (req.user.role !== 'admin') {
  res.status(403).json({ error: 'Akses ditolak. Fitur ini hanya untuk admin (Pengurus Gudang).' });
  return;
}
```
- Melindungi endpoint sensitif seperti `POST /api/items`, `PATCH /api/items/:id`, `PATCH /api/loans/:id`, dan seluruh `/api/reports/*` (yang menampilkan nomor HP peminjam).

---

## 2. `error.middleware.ts` (Penerjemah Error PostgreSQL)

Dalam arsitektur *database-first*, validasi krusial (stok tidak boleh minus, kode barang unik, tanggal kembali valid) dijaga langsung oleh **constraint & trigger PostgreSQL**. Saat query gagal, PostgreSQL melempar kode error standar (`err.code` & `err.constraint`) yang ditangkap oleh middleware ini.

```ts
if (err.code === '23505') { ... } // Unique Violation
if (err.code === '23514') { ... } // Check Constraint Violation
if (err.code === '23503') { ... } // Foreign Key Violation
if (err.code === '22P02') { ... } // Invalid Text Representation
```

### Tabel Pemetaan Error SQL → HTTP JSON

| Kode PG | Constraint / Penyebab | HTTP | Pesan JSON ke User |
| :--- | :--- | :--- | :--- |
| `23505` | `users_email_key` / `users_nim_key` | `409` | `"NIM atau email sudah terdaftar."` |
| `23505` | `items_item_code_key` | `409` | `"Kode barang sudah digunakan."` |
| `23505` | `categories_category_name_key` | `409` | `"Nama kategori sudah ada."` |
| `23505` | `loan_details_loan_id_item_id_key` | `400` | `"Barang yang sama tidak boleh duplikat dalam satu peminjaman."` |
| `23514` | `items_available_stock_check` (dipicu `trg_reduce_stock` saat stok kurang) | `400` | `"Stok barang tidak mencukupi untuk jumlah yang diminta."` |
| `23514` | `items_total_stock_check` | `400` | `"Total stok barang tidak boleh bernilai negatif."` |
| `23514` | `loans_check` (`due_date >= loan_date`) | `400` | `"Tanggal kembali harus sama dengan atau setelah tanggal pinjam."` |
| `23514` | `loan_details_quantity_check` (`quantity > 0`) | `400` | `"Jumlah barang yang dipinjam minimal 1."` |
| `23503` | Referensi FK tidak ditemukan / masih dipakai (`ON DELETE RESTRICT`) | `400` | `"Data referensi tidak ditemukan atau masih digunakan."` |
| `22P02` | Format ID/angka/tanggal tidak valid | `400` | `"Format input atau parameter tidak valid."` |
| Lainnya | Error tak terduga | `500` | `"Terjadi kesalahan pada server. Silakan coba lagi."` |
