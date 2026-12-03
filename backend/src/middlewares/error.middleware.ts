import { NextFunction, Request, Response } from 'express';

interface PgError extends Error {
  code?: string;
  constraint?: string;
  statusCode?: number;
}

const UNIQUE_CONSTRAINT_MESSAGES: Record<string, { status: number; message: string }> = {
  users_email_key: { status: 409, message: 'NIM atau email sudah terdaftar.' },
  users_nim_key: { status: 409, message: 'NIM atau email sudah terdaftar.' },
  items_item_code_key: { status: 409, message: 'Kode barang sudah digunakan.' },
  categories_category_name_key: { status: 409, message: 'Nama kategori sudah ada.' },
  loan_details_loan_id_item_id_key: {
    status: 400,
    message: 'Barang yang sama tidak boleh duplikat dalam satu peminjaman.',
  },
};

const CHECK_CONSTRAINT_MESSAGES: Record<string, string> = {
  items_available_stock_check: 'Stok barang tidak mencukupi untuk jumlah yang diminta.',
  items_total_stock_check: 'Total stok barang tidak boleh bernilai negatif.',
  loans_check: 'Tanggal kembali harus sama dengan atau setelah tanggal pinjam.',
  loan_details_quantity_check: 'Jumlah barang yang dipinjam minimal 1.',
};

export function errorMiddleware(
  err: PgError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err.statusCode) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (err.code === '23505') {
    const mapped = (err.constraint && UNIQUE_CONSTRAINT_MESSAGES[err.constraint]) || {
      status: 409,
      message: 'Data sudah terdaftar dan tidak boleh duplikat.',
    };
    res.status(mapped.status).json({ error: mapped.message, code: err.code });
    return;
  }

  if (err.code === '23514') {
    const message =
      (err.constraint && CHECK_CONSTRAINT_MESSAGES[err.constraint]) ||
      'Data tidak memenuhi aturan validasi database.';
    res.status(400).json({ error: message, code: err.code });
    return;
  }

  if (err.code === '23503') {
    res.status(400).json({
      error: 'Data referensi tidak ditemukan atau masih digunakan.',
      code: err.code,
    });
    return;
  }

  if (err.code === '22P02') {
    res.status(400).json({
      error: 'Format input atau parameter tidak valid.',
      code: err.code,
    });
    return;
  }

  console.error('Unhandled backend error:', err);
  res.status(500).json({ error: 'Terjadi kesalahan pada server. Silakan coba lagi.' });
}
