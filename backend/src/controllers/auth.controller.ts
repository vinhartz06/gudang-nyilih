import { NextFunction, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db';

function signToken(payload: {
  user_id: number;
  role: 'admin' | 'member';
  nim: string | null;
  full_name: string;
}): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw Object.assign(new Error('Konfigurasi JWT_SECRET belum diatur di server.'), {
      statusCode: 500,
    });
  }
  return jwt.sign(payload, secret, { expiresIn: '7d' });
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { nim, full_name, email, phone, password } = req.body;

    if (!nim || !full_name || !email || !phone || !password) {
      res.status(400).json({ error: 'NIM, nama lengkap, email, nomor HP, dan password wajib diisi.' });
      return;
    }

    if (String(password).length < 6) {
      res.status(400).json({ error: 'Password minimal 6 karakter.' });
      return;
    }

    const passwordHash = await bcrypt.hash(String(password), 10);

    const result = await pool.query(
      `INSERT INTO users (nim, full_name, email, password_hash, phone, role)
       VALUES ($1, $2, $3, $4, $5, 'member')
       RETURNING user_id, nim, full_name, email, phone, role, created_at`,
      [String(nim).trim(), String(full_name).trim(), String(email).trim().toLowerCase(), passwordHash, String(phone).trim()]
    );

    const user = result.rows[0];
    const token = signToken({
      user_id: user.user_id,
      role: user.role,
      nim: user.nim,
      full_name: user.full_name,
    });

    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email dan password wajib diisi.' });
      return;
    }

    const result = await pool.query(
      `SELECT user_id, nim, full_name, email, password_hash, phone, role
       FROM users
       WHERE LOWER(email) = LOWER($1)`,
      [String(email).trim()]
    );

    const user = result.rows[0];
    if (!user) {
      res.status(401).json({ error: 'Email atau password salah.' });
      return;
    }

    const isMatch = await bcrypt.compare(String(password), user.password_hash);
    if (!isMatch) {
      res.status(401).json({ error: 'Email atau password salah.' });
      return;
    }

    const token = signToken({
      user_id: user.user_id,
      role: user.role,
      nim: user.nim,
      full_name: user.full_name,
    });

    res.json({
      token,
      user: {
        user_id: user.user_id,
        nim: user.nim,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
}
