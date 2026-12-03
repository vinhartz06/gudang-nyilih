import { NextFunction, Request, Response } from 'express';
import pool from '../config/db';

export async function getOverdueReport(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await pool.query(
      `SELECT l.loan_id,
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
       ORDER BY hari_terlambat DESC`
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

export async function getUtilizationReport(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const [itemsResult, categoriesResult] = await Promise.all([
      pool.query(
        `SELECT i.item_code,
                i.item_name,
                c.category_name,
                i.total_stock,
                i.available_stock,
                (i.total_stock - i.available_stock) AS sedang_dipinjam,
                (SELECT COUNT(*)::int FROM inventory_logs il WHERE il.item_id = i.item_id) AS total_mutasi_log
         FROM items i
         JOIN categories c ON i.category_id = c.category_id
         ORDER BY sedang_dipinjam DESC, i.item_name ASC`
      ),
      pool.query(
        `SELECT c.category_name,
                COUNT(i.item_id)::int AS total_jenis_barang,
                COALESCE(SUM(i.total_stock), 0)::int AS total_unit_fisik,
                COALESCE(SUM(i.available_stock), 0)::int AS unit_tersedia
         FROM categories c
         LEFT JOIN items i ON c.category_id = i.category_id
         GROUP BY c.category_id, c.category_name
         ORDER BY total_unit_fisik DESC`
      ),
    ]);

    res.json({
      items: itemsResult.rows,
      categories: categoriesResult.rows,
    });
  } catch (err) {
    next(err);
  }
}

export async function getPopularItems(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await pool.query(
      `SELECT i.item_code,
              i.item_name,
              COUNT(ld.detail_id)::int AS frekuensi_dipinjam,
              COALESCE(SUM(ld.quantity), 0)::int AS total_unit_dipinjam
       FROM items i
       JOIN loan_details ld ON i.item_id = ld.item_id
       GROUP BY i.item_id, i.item_code, i.item_name
       ORDER BY total_unit_dipinjam DESC`
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

export async function getInventoryLogs(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await pool.query(
      `SELECT il.log_id,
              il.item_id,
              i.item_code,
              i.item_name,
              il.loan_id,
              l.event_name,
              il.change_type,
              il.qty_changed,
              il.logged_at
       FROM inventory_logs il
       JOIN items i ON il.item_id = i.item_id
       LEFT JOIN loans l ON il.loan_id = l.loan_id
       ORDER BY il.logged_at DESC
       LIMIT 100`
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}
