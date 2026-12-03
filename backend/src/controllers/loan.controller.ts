import { NextFunction, Request, Response } from 'express';
import pool from '../config/db';

interface LoanItemInput {
  item_id: number;
  quantity: number;
}

interface ReturnConditionInput {
  detail_id: number;
  return_condition: string;
}

export async function getLoans(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const isAdmin = req.user?.role === 'admin';
    const params: unknown[] = [];
    let whereClause = '';

    if (!isAdmin) {
      params.push(req.user?.user_id);
      whereClause = `WHERE l.user_id = $1`;
    }

    const result = await pool.query(
      `SELECT l.loan_id,
              l.user_id,
              borrower.full_name AS borrower_name,
              borrower.nim AS borrower_nim,
              borrower.phone AS borrower_phone,
              l.approved_by,
              approver.full_name AS approved_by_name,
              l.event_name,
              l.loan_date,
              l.due_date,
              l.return_date,
              l.status,
              l.notes,
              l.created_at,
              COALESCE(
                JSON_AGG(
                  JSON_BUILD_OBJECT(
                    'detail_id', ld.detail_id,
                    'item_id', i.item_id,
                    'item_code', i.item_code,
                    'item_name', i.item_name,
                    'category_name', c.category_name,
                    'quantity', ld.quantity,
                    'return_condition', ld.return_condition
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
       ${whereClause}
       GROUP BY l.loan_id, borrower.full_name, borrower.nim, borrower.phone, approver.full_name
       ORDER BY l.created_at DESC`,
      params
    );

    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

export async function createLoan(req: Request, res: Response, next: NextFunction): Promise<void> {
  const { event_name, due_date, notes, items } = req.body as {
    event_name?: string;
    due_date?: string;
    notes?: string;
    items?: LoanItemInput[];
  };

  if (!event_name || !due_date || !Array.isArray(items) || items.length === 0) {
    res.status(400).json({
      error: 'Nama kegiatan, tanggal kembali, dan minimal 1 barang wajib diisi.',
    });
    return;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const loanResult = await client.query(
      `INSERT INTO loans (user_id, event_name, due_date, notes, status)
       VALUES ($1, $2, $3, $4, 'Menunggu')
       RETURNING *`,
      [req.user?.user_id, event_name.trim(), due_date, notes ? notes.trim() : null]
    );

    const loan = loanResult.rows[0];

    for (const item of items) {
      await client.query(
        `INSERT INTO loan_details (loan_id, item_id, quantity)
         VALUES ($1, $2, $3)`,
        [loan.loan_id, Number(item.item_id), Number(item.quantity)]
      );
    }

    await client.query('COMMIT');
    res.status(201).json(loan);
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

export async function updateLoanStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  const loanId = Number(req.params.id);
  const { status, return_date, return_condition, return_conditions } = req.body as {
    status?: string;
    return_date?: string;
    return_condition?: string;
    return_conditions?: ReturnConditionInput[];
  };

  const allowedStatuses = ['Dipinjam', 'Ditolak', 'Dikembalikan', 'Terlambat'];
  if (!status || !allowedStatuses.includes(status)) {
    res.status(400).json({ error: 'Status peminjaman tidak valid.' });
    return;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (status === 'Dikembalikan') {
      if (Array.isArray(return_conditions) && return_conditions.length > 0) {
        for (const entry of return_conditions) {
          await client.query(
            `UPDATE loan_details
             SET return_condition = $1
             WHERE detail_id = $2 AND loan_id = $3`,
            [entry.return_condition || 'Baik', Number(entry.detail_id), loanId]
          );
        }
      } else if (return_condition) {
        await client.query(
          `UPDATE loan_details
           SET return_condition = $1
           WHERE loan_id = $2`,
          [return_condition, loanId]
        );
      }
    }

    const resolvedReturnDate =
      status === 'Dikembalikan' ? return_date || new Date().toISOString().slice(0, 10) : null;

    const result = await client.query(
      `UPDATE loans
       SET status = $1,
           approved_by = COALESCE(approved_by, $2),
           return_date = COALESCE($3, return_date)
       WHERE loan_id = $4
       RETURNING *`,
      [status, req.user?.user_id, resolvedReturnDate, loanId]
    );

    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      res.status(404).json({ error: 'Data peminjaman tidak ditemukan.' });
      return;
    }

    await client.query('COMMIT');
    res.json(result.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}
