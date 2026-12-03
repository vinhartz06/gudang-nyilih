import { NextFunction, Request, Response } from 'express';
import pool from '../config/db';

export async function getItems(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { search, category_id, available_only } = req.query;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (search && String(search).trim() !== '') {
      params.push(`%${String(search).trim()}%`);
      conditions.push(`(i.item_name ILIKE $${params.length} OR i.item_code ILIKE $${params.length})`);
    }

    if (category_id && String(category_id).trim() !== '') {
      params.push(Number(category_id));
      conditions.push(`i.category_id = $${params.length}`);
    }

    if (available_only === 'true') {
      conditions.push(`i.available_stock > 0 AND i.condition = 'Baik'`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT i.item_id, i.category_id, c.category_name, i.item_code, i.item_name,
              i.total_stock, i.available_stock, i.condition, i.created_at
       FROM items i
       JOIN categories c ON i.category_id = c.category_id
       ${whereClause}
       ORDER BY i.item_name ASC`,
      params
    );

    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

export async function getCategories(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await pool.query(
      `SELECT category_id, category_name, description
       FROM categories
       ORDER BY category_name ASC`
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

export async function createItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { category_id, item_code, item_name, total_stock, condition } = req.body;

    if (!category_id || !item_code || !item_name || total_stock === undefined) {
      res.status(400).json({
        error: 'Kategori, kode barang, nama barang, dan total stok wajib diisi.',
      });
      return;
    }

    const stock = Number(total_stock);
    const result = await pool.query(
      `INSERT INTO items (category_id, item_code, item_name, total_stock, available_stock, condition)
       VALUES ($1, $2, $3, $4, $4, $5)
       RETURNING *`,
      [
        Number(category_id),
        String(item_code).trim().toUpperCase(),
        String(item_name).trim(),
        stock,
        condition ? String(condition) : 'Baik',
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
}

export async function updateItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const itemId = Number(req.params.id);
    const { category_id, item_name, total_stock, available_stock, condition } = req.body;

    const result = await pool.query(
      `UPDATE items
       SET category_id = COALESCE($1, category_id),
           item_name = COALESCE($2, item_name),
           total_stock = COALESCE($3, total_stock),
           available_stock = COALESCE($4, available_stock),
           condition = COALESCE($5, condition)
       WHERE item_id = $6
       RETURNING *`,
      [
        category_id !== undefined ? Number(category_id) : null,
        item_name !== undefined ? String(item_name).trim() : null,
        total_stock !== undefined ? Number(total_stock) : null,
        available_stock !== undefined ? Number(available_stock) : null,
        condition !== undefined ? String(condition) : null,
        itemId,
      ]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Barang tidak ditemukan.' });
      return;
    }

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
}
