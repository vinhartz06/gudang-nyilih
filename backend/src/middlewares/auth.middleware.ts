import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { JwtUserPayload } from '../types/express';

export function authenticateToken(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    res.status(401).json({ error: 'Token autentikasi tidak ditemukan. Silakan login terlebih dahulu.' });
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    res.status(500).json({ error: 'Konfigurasi JWT_SECRET belum diatur di server.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, secret) as JwtUserPayload;
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Sesi login tidak valid atau sudah kedaluwarsa. Silakan login ulang.' });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Autentikasi diperlukan.' });
    return;
  }

  if (req.user.role !== 'admin') {
    res.status(403).json({ error: 'Akses ditolak. Fitur ini hanya untuk admin (Pengurus Gudang).' });
    return;
  }

  next();
}
